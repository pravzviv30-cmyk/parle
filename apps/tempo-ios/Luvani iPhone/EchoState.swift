import Foundation
import CoreGraphics
import Observation

// Only authored lines can become prompts. The photo, the draft, and any
// unverified model name never enter the practice or persistence model.
struct EchoExercise: Identifiable, Hashable {
    let id = UUID()
    let request: EchoLine
    let prompt: EchoLine?
    let responses: [EchoLine]

    init(_ request:EchoLine, follow:EchoReply? = nil) {
        self.request = request
        self.prompt = follow?.phrase
        self.responses = follow?.options ?? []
    }

    static func recall(_ line:EchoLine) -> EchoExercise {
        if let action = (EchoIntelligence.guide(line.en) ?? EchoIntelligence.guide(line.fr))?.action, let phrase = action.reply.phrase {
            return EchoExercise(phrase,follow:action.next)
        }
        return EchoExercise(line)
    }
}

struct EchoTurn: Identifiable {
    let id = UUID()
    var photo: CGImage?
    let subject: String
    let query: String
    let explanation: String
    let phrase: EchoLine?
    let follow: EchoReply?
    let options: [EchoLine]
    var action: EchoAction?
    var generated = false
    var online = false
    var nextQuestion = ""
    var dialogue:[EchoLine] = []
}

/// One sheet, one ephemeral thread. No link to Play, tutor submission, points
/// or the learner's history. The view explicitly passes curated phrases to Save.
@MainActor @Observable final class EchoSession {
    var camera = true
    var started = false
    var label = ""
    var question = ""
    var frame: EchoFrame?
    private var whole: EchoFrame?
    private(set) var region: CGRect?
    var displayedPhoto: CGImage? { (whole ?? frame)?.preview }
    private(set) var exercise: EchoExercise?
    var reading = EchoReading()
    var context = ""
    var subjects: [String] = []
    var printed = false
    var checking = false
    var answering = false
    private var proposal: EchoOnDevice.Observation?
    private var croppedSubject = false
    private var coach:EchoCoach
    private var permission = false
    private var topicAllowed = false
    private var useForNewTopic = false
    var online:Bool {
        guard permission, hasRelay, !camera, !preparing else {return false}
        if !editing {return topicAllowed}
        return useForNewTopic && (displayedPhoto == nil || onlineImageAllowed)
    }
    var hasRelay:Bool { coach.online != nil && (coach.pairedUntil.map { $0 > Date() } ?? true) }
    var connectionEnds: Date? { coach.pairedUntil }
    private(set) var thinking = false
    private(set) var askingOnline = false
    private var conversation: [EchoContext] = []
    private var reference:CGImage?
    private var confirmed = false
    private var clarifying = false
    private var onlineImageAllowed:Bool {
        frame != nil && reading.objectsChecked && !reading.containsPeople && !reading.lacksDetail
    }
    init(coach:EchoCoach = .live) { self.coach = coach }

    func configureOnline(receipt: UUID?) {
        setPermission(false)
        coach = .live(receipt:receipt)
        setPermission(receipt != nil)
    }

    // A preference is permission, never a request. Only ask() starts a call.
    // Turning it back on cannot authorise an earlier draft or conversation.
    func setPermission(_ value:Bool) {
        guard permission != value else {return}
        if thinking || rechecking {cancelScan()}
        permission=value
        if !value {
            topicAllowed=false
            useForNewTopic=false
            reference=nil
            conversation.removeAll()
            clarifying=false
            status=""
        }
    }

    private func forgetTopic() {
        conversation.removeAll()
        reference = nil
        confirmed = false
        clarifying = false
        topicAllowed = false
        useForNewTopic = false
    }

    func cancelAnswer() {
        guard thinking else {return}
        cancelScan()
        status = "Stopped. You can edit your question."
    }
    private var activeGuide: EchoLanguageGuide?
    private var labelFromPhoto = false
    var editing = true
    var turns: [EchoTurn] = []
    var status = ""
    var scanning = false
    private var initialScanPending = false
    private(set) var rechecking = false
    var preparing = false
    private var revision = 0
    @ObservationIgnored private var work: Task<Void, Never>?
    @ObservationIgnored private var watchdog: Task<Void, Never>?
    @ObservationIgnored private var backup: Task<Void, Never>?
    @ObservationIgnored private var provisional: Task<Void, Never>?

    deinit {
        provisional?.cancel()
        backup?.cancel()
        work?.cancel()
        watchdog?.cancel()
    }

    private func cancelScan() {
        thinking = false
        askingOnline = false
        revision += 1
        provisional?.cancel()
        provisional = nil
        backup?.cancel()
        backup = nil
        work?.cancel()
        work = nil
        watchdog?.cancel()
        watchdog = nil
        scanning = false
        initialScanPending = false
        rechecking = false
        preparing = false
        checking = false
        answering = false
    }

    func openCamera() {
        cancelScan()
        camera = true
    }

    func clear() {
        forgetTopic()
        resetDraft()
    }

    private func resetDraft() {
        cancelScan()
        label = ""
        status = ""
        frame = nil
        whole = nil
        region = nil
        exercise = nil
        reading = EchoReading()
        context = ""
        activeGuide = nil
        resetProposal()
        editing = true
    }

    private func resetProposal() {
        subjects = []
        proposal = nil
        labelFromPhoto = false
        printed = false
    }

    func preserveSelection() {
        if !preparing && !scanning && !answering && !label.isEmpty { cancelScan() }
    }

    func editLabel(_ value:String, printed:Bool = false) {
        cancelScan()
        label = String(value.prefix(140))
        self.printed = printed
        labelFromPhoto = false
        if proposal?.label != label { proposal = nil }
        status = ""
    }

    func releasePhotos() {
        forgetTopic()
        if frame != nil || scanning || preparing || checking || answering {
            cancelScan()
            frame = nil
            whole = nil
            region = nil
            reading = EchoReading()
            resetProposal()
            status = "The photo was released to free memory. You can still type the words."
        }
        for i in turns.indices { turns[i].photo = nil }
    }

    func end() {
        clear()
        question = ""
        turns = []
    }

    func manual() {
        clear()
        useForNewTopic = permission
        started = true
        camera = false
    }

    func stopReading() {
        let wasRechecking = rechecking
        cancelScan()
        status = !wasRechecking && label.isEmpty ? "Type the name or choose a closer crop." : ""
    }

    var canRetryPhotoCheck: Bool {
        permission && useForNewTopic && hasRelay && editing && ready && !thinking &&
        !checking && !initialScanPending && frame != nil && !reading.objectsChecked &&
        !reading.containsPeople && !reading.lacksDetail
    }

    // A warm Vision retry can finish quickly when the first classification timed out.
    // It grants no consent and cannot submit a draft. Every send still needs a tap.
    func retryPhotoCheck(using verify: @escaping @Sendable (EchoFrame) async throws -> EchoReading = {
        try await EchoImaging.shared.recheck($0)
    }) {
        guard canRetryPhotoCheck, let frame else { return }
        cancelScan()
        let token = revision
        status = ""
        rechecking = true
        scanning = true
        watchdog = Task { [weak self] in
            do { try await Task.sleep(for:.seconds(8)) } catch { return }
            guard let self, self.revision == token else { return }
            self.stopReading()
            self.status = "The check timed out. You can still ask on this device."
        }
        work = Task(priority:.userInitiated) { [weak self] in
            let result = try? await verify(frame)
            guard let self, self.revision == token, !Task.isCancelled else { return }
            self.watchdog?.cancel()
            self.watchdog = nil
            self.work = nil
            self.scanning = false
            self.rechecking = false
            guard let result, !result.failed else {
                self.status = "I couldn’t check this photo. You can still ask on this device."
                return
            }
            self.reading.containsPeople = result.containsPeople
            self.reading.lacksDetail = result.lacksDetail
            self.reading.objectsChecked = result.objectsChecked
            self.reading.failed = !result.objectsChecked
            if result.containsPeople {
                self.status = "This photo may include a person. It stays on this device."
            } else if result.lacksDetail {
                self.status = "I can’t see enough detail. Try a brighter, closer photo."
            } else if !result.objectsChecked {
                self.status = "The check didn’t finish. You can still ask on this device."
            }
        }
    }

    func attach(_ data: Data) {
        guard camera else { return }
        clear()
        useForNewTopic = permission
        started = true
        camera = false
        load { try await EchoImaging.shared.prepare(data) }
    }

    // Points are relative to the displayed, orientation-correct photo.
    // Keep a single source so successive taps don't compound the zoom.
    static func focusRect(at point:CGPoint, width:Int, height:Int) -> CGRect? {
        guard width >= 24, height >= 24, (0...1).contains(point.x), (0...1).contains(point.y) else { return nil }
        let side = max(20, CGFloat(min(width,height))*0.52)
        let w = side / CGFloat(width), h = side / CGFloat(height)
        return CGRect(x:min(1-w,max(0,point.x-w/2)),y:min(1-h,max(0,point.y-h/2)),width:w,height:h)
    }

    func point(at point:CGPoint) {
        guard !camera, let source = whole ?? frame,
              let box = Self.focusRect(at:point,width:source.source.width,height:source.source.height) else { return }
        whole = source
        region = box
        label = ""
        load(cropped:true) { try await EchoImaging.shared.crop(source,to:box) }
    }

    func restorePhoto() {
        guard let whole else { return }
        self.whole = nil
        region = nil
        frame = whole
        label = ""
        load { whole }
    }

    func crop(_ rect: CGRect) {
        guard let frame else { return }
        whole = nil
        region = nil
        load(cropped:true) { try await EchoImaging.shared.crop(frame,to:rect) }
    }

    private func load(cropped:Bool = false, _ makeFrame: @escaping @Sendable () async throws -> EchoFrame) {
        cancelScan()
        croppedSubject = cropped
        let token = revision
        status = ""
        frame = nil
        label = ""
        reading = EchoReading()
        resetProposal()
        preparing = true
        initialScanPending = true
        watchdog = Task { [weak self] in
            do { try await Task.sleep(for:.seconds(8)) } catch { return }
            guard let self, self.revision == token else { return }
            let unready = self.preparing
            self.stopReading()
            if unready { self.status = "That photo took too long to open. Try a smaller photo or type the name." }
        }
        work = Task(priority:.userInitiated) { [weak self] in
            do {
                let picture = try await makeFrame()
                guard self?.revision == token, !Task.isCancelled else { return }
                self?.frame = picture
                self?.reading = EchoReading()
                self?.label = ""
                self?.context = ""
                self?.editing = true
                self?.preparing = false
                self?.scanning = true
                self?.raceSlowScan(picture,token:token)
                let result = try await EchoImaging.shared.read(picture) { [weak self] visual in
                    await self?.publishEarly(visual,token:token)
                }
                guard let self, self.revision == token, !Task.isCancelled else { return }
                self.watchdog?.cancel()
                self.provisional?.cancel()
                self.provisional = nil
                self.backup?.cancel()
                self.backup = nil
                self.scanning = false
                self.initialScanPending = false
                self.status = ""
                self.reading = result
                let selection = EchoSelection(result)
                self.subjects = selection.objects
                if selection.ambiguous {
                    self.label = ""
                    self.labelFromPhoto = false
                } else if (self.label.isEmpty || selection.isText), let name = selection.suggestion {
                    self.label = name
                    self.printed = selection.isText
                    self.labelFromPhoto = true
                } else if let proposal = self.proposal, self.labelFromPhoto {
                    self.publishProposal(proposal)
                }
                if self.label.isEmpty {
                    if selection.wantsImageCheck && (EchoOnDevice.hasImageModel ||
                        (EchoOnDevice.hasTextModel && selection.fallbackNoun != nil)) {
                        self.startCheck(frame:picture,noun:selection.fallbackNoun)
                        return
                    }
                    self.requestSelection()
                }
            } catch {
                guard let self, self.revision == token, !Task.isCancelled else { return }
                self.backup?.cancel()
                self.scanning = false
                self.initialScanPending = false
                self.preparing = false
                self.status = (error as? EchoImageError) == .tooLarge
                    ? "That photo is too large. Choose a smaller one or type the name."
                    : "I couldn’t open that image. Try another photo or type the words."
            }
            guard let self, self.revision == token else { return }
            self.watchdog?.cancel()
            self.watchdog = nil
            self.work = nil
        }
    }

    // On cold starts Vision can take many seconds. Let a bounded local image
    // request rescue a slow scan. A selection, a finished scan or an edit
    // cancels this race. Never replace an already visible suggestion.
    private func raceSlowScan(_ picture:EchoFrame,token:Int) {
        backup = Task { [weak self] in
            do { try await Task.sleep(for:.milliseconds(600)) } catch { return }
            guard self?.revision == token, self?.scanning == true, self?.reading.containsPeople == false,
                  EchoImaging.hasDetail(picture.preview), EchoOnDevice.hasImageModel else { return }
            let result = await EchoOnDevice.identify(frame:picture)
            guard let self, self.revision == token, self.scanning, !Task.isCancelled,
                  !self.reading.containsPeople, self.label.isEmpty, let result else { return }
            // Serve the local answer while allowing delayed OCR to recognise
            // a more specific printed label. Edits or sends invalidate both.
            self.scanning = false
            self.publishProposal(result)
        }
    }

    private func publishProposal(_ result:EchoOnDevice.Observation) {
        let selected = EchoSelection(reading).wholeSubject(for:result, cropped:croppedSubject)
        proposal = selected
        label = selected.label
        labelFromPhoto = true
    }

    private func publishEarly(_ visual:EchoReading,token:Int) {
        guard revision == token, !Task.isCancelled else { return }
        let selection = EchoSelection(visual)
        reading = visual
        guard selection.suggestion != nil || selection.ambiguous else { return }
        // Most printed labels arrive just after classification. Give OCR a
        // brief head start without delaying a completed read or a manual edit.
        provisional = Task { [weak self] in
            do { try await Task.sleep(for:.milliseconds(220)) } catch { return }
            guard let self, self.revision == token, self.scanning else { return }
            self.subjects = selection.objects
            self.scanning = false
            if let name = selection.suggestion {
                self.label = name
                self.labelFromPhoto = true
            } else {
                self.requestSelection()
            }
        }
    }

    private func requestSelection() {
        if reading.lacksDetail {
            status = "I can’t see enough detail. Try a brighter, closer photo."
        } else if !subjects.isEmpty || reading.lines.contains(where:\.confident) {
            status = "Which part do you mean?"
        } else if !reading.lines.isEmpty {
            status = "I found some text. Ask about the photo or tap the part you mean."
        } else if reading.failed {
            status = "I couldn’t scan this photo. Try typing the name."
        } else {
            status = "Tap an item or ask about the whole photo."
        }
    }

    // Model work is optional. Cancel and revision-check it even when the
    // underlying service cannot interrupt a request that has already started.
    private func startCheck(frame:EchoFrame,noun:String?) {
        cancelScan()
        let token = revision
        checking = true
        status = ""
        watchdog = Task { [weak self] in
            do { try await Task.sleep(for:.seconds(10)) } catch { return }
            guard let self, self.revision == token else { return }
            self.cancelScan()
            self.requestSelection()
        }
        work = Task(priority:.userInitiated) { [weak self] in
            let result = await EchoOnDevice.identify(frame:frame,noun:noun)
            guard let self, self.revision == token, !Task.isCancelled else { return }
            self.watchdog?.cancel()
            self.watchdog = nil
            self.work = nil
            self.checking = false
            self.answering = false
            if let result {
                self.publishProposal(result)
            } else {
                self.requestSelection()
            }
        }
    }

    var canSend:Bool {
        ready || (online && !camera && !preparing && !answering && scanning && onlineImageAllowed)
    }
    var ready: Bool { !preparing && !scanning && !answering && !camera }
    var subject: String {
        (editing ? label : context).trimmingCharacters(in:.whitespacesAndNewlines)
    }
    var hasQuestion: Bool { !question.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty }
    var guide:EchoLanguageGuide? {
        if !editing { return activeGuide }
        if let proposal, proposal.label == subject { return proposal.guide }
        return EchoIntelligence.guide(subject)
    }
    var nameQuestion:String { printed ? "What does this mean?" : "What’s this called in French?" }
    var suggestionCaption:String? {
        guard labelFromPhoto && !label.isEmpty else { return nil }
        return printed ? "Text in the photo" : "Does this look right?"
    }

    func ask(_ query: String) {
        guard canSend else { return }
        let text = query.trimmingCharacters(in:.whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        let current = guide
        let intent = EchoFrench.intent(text)
        let restricted = EchoFrench.restricted(text) || EchoFrench.restricted(subject) || text.utf8.count > 512
        if !restricted, !editing, intent == .follow, let last = turns.last, last.follow != nil {
            if text == question.trimmingCharacters(in:.whitespacesAndNewlines) { question = "" }
            follow(last)
            return
        }
        let previous = editing ? nil : turns.last?.phrase
        var preview = EchoIntelligence.answer(label:subject,question:text,guide:current,previous:previous)
        let readText = !restricted && (frame != nil || reference != nil) && EchoRequest.readsPhotoText(text)
        if readText && !printed {
            preview = EchoAnswer(message:EchoReply("Try a closer crop of the words."),needsConversation:true)
        }
        let key = EchoFrench.key(text)
        let action = current?.action
        let tapped = action.map { EchoFrench.key($0.title) == key } ?? false
        // A deliberate correction or a prepared action can be answered without
        // transmitting a picture. Free text gets the full conversation.
        let visual = frame != nil && !reading.lacksDetail
        let named = EchoIntelligence.namedSubject(in:text)
        let isLocal = !readText && (tapped || (named != nil && !preview.needsConversation && preview.newSubject != nil))
        let canUseModel = !restricted && !(visual && reading.containsPeople)
        let unresolved = subject.isEmpty && frame != nil && named == nil && preview.needsConversation
        let referenceToEarlierTurn = !editing && !conversation.isEmpty &&
            ["more polite","formally","plural","past tense","instead","what about","why ","more casual","shorter","the same","that again","another example","another conversation","a different"].contains(where:key.contains)
        if canUseModel && !isLocal {
            if online, let remote=coach.online, !reading.lacksDetail, frame == nil || onlineImageAllowed {
                converse(text,using:remote,remote:true,fallback:preview)
                return
            }
            if (preview.needsConversation || referenceToEarlierTurn), let local=coach.local,
               !reading.lacksDetail, (!(unresolved || readText) || EchoOnDevice.hasImageModel) {
                converse(text,using:local,remote:false,fallback:preview)
                return
            }
        }
        if unresolved && !restricted {
            status = checking ? "Still looking. You can type a name now." : "Tap the item or add a name so I can be more specific."
            return
        }
        if preview.needsConversation && (EchoFrench.wantsName(text) || intent == .dialogue) && !restricted {
            if frame == nil && reference == nil {
                status = "I don’t recognise that name. Try a more specific word."
            } else {
                status = editing ? "Tap the object or type a more specific name." :
                    "Which part do you mean? Describe it or try a closer photo."
            }
            return
        }
        finish(text,with:current,answer:preview)
    }

    private func converse(_ text:String,using respond:@escaping EchoCoach.Respond, remote:Bool, fallback:EchoAnswer) {
        cancelScan()
        let token = revision
        let photo = editing ? (remote || EchoRequest.readsPhotoText(text) ? frame?.source : frame?.preview) : reference
        let chosen = editing ? !labelFromPhoto && !subject.isEmpty : confirmed
        // First questions can use the selected picture even if Vision has no
        // noun. Later language turns need only the last four short exchanges.
        let key = " " + EchoFrench.key(text) + " "
        let visualFollowUp = ["picture","photo","image","colour","color","visible","beside","background",
            "in front of","on the left","on the right","read the","what else do you see","what else can you see",
            "what else is there","what else is in","the sign","this sign","label",
            "written","couleur","gauche","droite","derriere","panneau","etiquette","premier plan",
            "other one","other object","other item","left one","right one","the one","next to","behind",
            "not that","look again","look closer","are you sure","zoom in","l autre","celui","celle"]
            .contains { key.contains(" " + $0 + " ") }
        let include = editing || clarifying || visualFollowUp || EchoRequest.readsPhotoText(text)
        let item = EchoRequest(question:text, subject:printed && labelFromPhoto && remote ? "" : subject,confirmed:chosen,history:conversation,
                               image:include ? photo : nil)
        thinking = true
        askingOnline = remote
        answering = true
        status = ""
        watchdog = Task { [weak self] in
            do { try await Task.sleep(for:.seconds(remote ? 14 : 9)) } catch {return}
            guard let self, self.revision==token else {return}
            self.recover(text,from:fallback,remote:remote,error:EchoProblem.unavailable)
        }
        work = Task(priority:.userInitiated) { [weak self] in
            do {
                let answer = try await respond(item).checked(for:item)
                guard let self, self.revision == token, !Task.isCancelled else { return }
                let lines=answer.lines
                let phrase=lines.first
                let topic = answer.kind=="answer" ? answer.subject : item.subject
                let known = EchoIntelligence.guide(topic)
                self.clarifying = answer.kind == "clarify"
                let action = item.intent == "name" && phrase != nil && !key.contains(" just ") &&
                    !key.contains(" only ") ? known?.action : nil
                let turn = EchoTurn(photo:self.frame?.preview,subject:self.editing && chosen ? item.subject : "",
                    query:text,explanation:answer.note,phrase:phrase,follow:nil,options:[],action:action,
                    generated:true,online:remote,nextQuestion:action == nil ? answer.nextQuestion : "",
                    dialogue:lines.count == 2 ? lines : [])
                self.commit(turn,topic:topic,guide:known)
            } catch {
                guard let self, self.revision==token, !Task.isCancelled else { return }
                self.recover(text,from:fallback,remote:remote,error:error)
            }
        }
    }

    private func recover(_ text:String,from answer:EchoAnswer,remote:Bool,error:Error) {
        cancelScan()
        let reason:String
        switch error as? EchoProblem {
        case .busy: reason = "Online help is busy."
        case .expired: reason = "The online connection expired."
        case .invalid: reason = "I couldn’t verify that answer."
        default: reason = remote ? "I couldn’t connect." : "I couldn’t find a reliable answer."
        }
        if !answer.needsConversation && answer.message.phrase != nil {
            finish(text,with:guide,answer:answer)
            status = reason + " Here’s a suggestion from this device."
        } else if remote, let local=coach.local, (frame == nil || !subject.isEmpty || EchoOnDevice.hasImageModel),
                  !EchoRequest.readsPhotoText(text) || EchoOnDevice.hasImageModel {
            // One private fallback only. The model never sends a second request.
            converse(text,using:local,remote:false,fallback:answer)
        } else if !remote, editing, frame == nil, !subject.isEmpty, EchoFrench.wantsName(text) {
            status = "I don’t recognise that name. Try a more specific word."
        } else {
            status = reason + (frame == nil ? " Try rephrasing your question." : " Try again or tap the object.")
            if question.isEmpty { question = text }
        }
    }

    private func finish(_ text:String, with current:EchoLanguageGuide?, answer supplied:EchoAnswer? = nil) {
        let item = subject
        let answer = supplied ?? EchoIntelligence.answer(label:item,question:text,guide:current)
        let key = " " + EchoFrench.key(text) + " "
        let onlyName = EchoFrench.wantsName(text) && (key.contains(" just ") || key.contains(" only "))
        let turn = EchoTurn(photo:frame?.preview,subject:editing && !labelFromPhoto ? item : "",query:text,
            explanation:answer.message.explanation,phrase:answer.message.phrase,follow:answer.follow,
            options:answer.message.options,action:onlyName ? nil : answer.action,generated:answer.generated,
            dialogue:answer.dialogue)
        commit(turn,topic:answer.newSubject ?? item,guide:answer.newSubject.map { EchoIntelligence.guide($0) } ?? current)
    }

    private func commit(_ turn:EchoTurn,topic:String,guide:EchoLanguageGuide?) {
        if editing {
            topicAllowed = online
            reference = !reading.containsPeople && !reading.lacksDetail ? frame?.source : nil
            confirmed = !labelFromPhoto && !subject.isEmpty
        }
        if !turn.generated { clarifying = false }
        resetDraft()
        editing = false
        context = topic
        activeGuide = guide
        if let phrase = turn.phrase, !turn.generated, turn.action == nil, turn.options.isEmpty,
           turn.dialogue.isEmpty, !EchoFrench.wantsName(turn.query) {
            exercise = EchoExercise(phrase,follow:turn.follow)
        }
        if turn.query == question.trimmingCharacters(in:.whitespacesAndNewlines) { question = "" }
        append(turn)
    }

    func takeAction(_ turn:EchoTurn) {
        guard ready, !editing, turns.last?.id == turn.id, let action = turn.action else { return }
        exercise = action.reply.phrase.map { EchoExercise($0,follow:action.next) }
        append(EchoTurn(photo:nil,subject:"",query:action.title,explanation:action.reply.explanation,
                        phrase:action.reply.phrase,follow:action.next,options:[]))
    }

    func follow(_ turn: EchoTurn) {
        guard ready, !editing, turns.last?.id == turn.id, let reply = turn.follow else { return }
        if let line = turn.phrase { exercise = EchoExercise(line,follow:reply) }
        append(EchoTurn(photo:nil,subject:"",query:"What might they ask?",
            explanation:reply.explanation,phrase:reply.phrase,follow:nil,options:reply.options))
    }

    func choose(_ line: EchoLine, from turn: EchoTurn) {
        guard ready, !editing, turns.last?.id == turn.id, turn.options.contains(line) else { return }
        append(EchoTurn(photo:nil,subject:"",query:line.en,explanation:"You could say",
            phrase:line,follow:nil,options:[]))
    }

    private func append(_ turn: EchoTurn) {
        if let phrase = turn.phrase, !EchoFrench.restricted(turn.query) {
            let lines = turn.dialogue.isEmpty ? [phrase] : turn.dialogue
            let fr = lines.map(\.fr).joined(separator:"\n")
            let en = lines.map(\.en).joined(separator:"\n")
            let answer = String((fr + " / " + en + " " + turn.explanation).prefix(420))
            conversation.append(EchoContext(question:turn.query,answer:answer))
            conversation = Array(conversation.suffix(4))
        } else if turn.generated && !turn.explanation.isEmpty {
            conversation.append(EchoContext(question:turn.query,answer:turn.explanation))
            conversation = Array(conversation.suffix(4))
        }
        turns.append(turn)
        if turns.count > 12 { turns.removeFirst(turns.count - 12) }
    }
}
