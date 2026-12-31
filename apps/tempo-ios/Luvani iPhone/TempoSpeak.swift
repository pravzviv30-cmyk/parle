import SwiftUI

struct VoiceSettingsButton: View {
    static func open() {
        if let settings = URL(string:UIApplication.openSettingsURLString) {
            UIApplication.shared.open(settings)
        }
    }
    var body: some View {
        Button("Open Settings") { Self.open() }
            .frame(minHeight:44)
    }
}

/// The draft and source flags belong to one turn. Never persist microphone
/// input here, or turn a copied model into an independent speaking result.
@Observable final class SpeakState {
    var assisted = false
    var taskLevel = 0
    var repeatTurn = false
    var translated = false
    var playScene: Int?
    var fromPlay: Bool { playScene != nil }
    var local = false
    var draft = ""
    var displayedModel = false
    var dictated: String?
    var mixed = false
    var sent = ""
    var source = ""
    var historyLogged = false
    var sessionID=UUID()
    var attemptID: UUID?
    var goalEvidence: TutorEvidence = .unknown
    var unreliableDictation=false
    // Only the initial goal can enter the learner record. The contextual
    // response is held until the recap closes and is never encoded.
    var tutorNote: TutorResponse?

    private var photoModels = Set<String>()
    func rememberModel(_ line: EchoLine) { photoModels.insert(Self.content(line.fr)) }

    func receivedHelp(_ line: EchoLine) {
        assisted = true
        rememberModel(line)
    }

    func reset() {
        sessionID=UUID()
        attemptID=nil
        goalEvidence = .unknown
        unreliableDictation=false
        tutorNote=nil
        photoModels.removeAll()
        assisted = false
        taskLevel = 0
        repeatTurn = false
        translated = false
        playScene = nil
        local = false
        draft = ""
        displayedModel = false
        dictated = nil
        mixed = false
        sent = ""
        source = ""
        historyLogged = false
    }

    func dictation(_ words: String) {
        let prefix = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        mixed = !prefix.isEmpty
        draft = prefix.isEmpty ? words : "\(prefix) \(words)"
        dictated = draft
    }

    private static func content(_ s:String) -> String {
        s.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: Locale(identifier:"fr"))
            .components(separatedBy: CharacterSet.alphanumerics.inverted)
            .joined()
    }

    var canSubmit: Bool { draft.rangeOfCharacter(from:.alphanumerics) != nil }
    func submit(example: String) -> Bool {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard canSubmit, !historyLogged else { return false }
        sent = text
        let copied = (displayedModel && Self.content(text) == Self.content(example)) || photoModels.contains(Self.content(text))
        if copied { source = "Guided reply" }
        else {
            if let dictated {
                source = mixed || text != dictated ? "Dictated and edited" : unreliableDictation ? "Dictated for review":"Dictated"
            } else { source = "Typed" }
            if assisted { source += " with a hint" }
        }
        historyLogged = true
        return true
    }
}

struct SpeakPage: View {
    let route: String
    @Environment(Tempo.self) private var app

    @ViewBuilder var body: some View {
        switch route {
        case "speak", "prep": SpeakLanding(main: route == "speak")
        case "free", "scenes": SceneChooser(free: route == "free")
        case "first", "room", "typing", "transcript":
            if app.shareWithOpenAI || (route == "typing" && app.speech.local) { ConversationRoom(route: route) }
            else { Color.tempoPaper.task { if app.route == route { app.showConsent() } } }
        case "firstDone", "feedback": SpeakRecap(first: route == "firstDone")
        case "follow": NextConversation()
        case "rehearsal": VoiceRehearsalPage()
        case "help":
            ReplyHint {
                app.speech.draft = app.currentLesson.answer
                app.speech.assisted = true
                app.speech.displayedModel = true
                app.replace("typing")
            }
        default: EmptyView()
        }
    }
}

private struct SpeakLanding: View {
    let main: Bool
    @Environment(Tempo.self) private var app
    @State private var open = false
    @State private var ask = false

    var body: some View {
        let target = main ? app.nextLesson : app.scene
        let scene = main ? app.suggestedLesson(target) : app.currentLesson
        TempoPage {
            if main { PageTitle("Speak") }
            Hero(scene.title, "\(scene.task) · 2 min", mood: "listen", size: main ? 120 : 144)
            Primary("Speak with \(app.tutorName)", "waveform") {
                if main {
                    app.scene = target
                    if app.suggestedCheck?.response == "help" {app.prepare(target, withHint:true);return}
                }
                app.start()
            }
            .accessibilityIdentifier("speak.begin")
            if !main {
                Button {
                    app.start(typing: true)
                } label: {
                    Label("Type a reply instead", systemImage: "keyboard")
                        .font(.body.weight(.medium))
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .contentShape(Rectangle())
                }
            }
            DisclosureGroup(isExpanded: $open) {
                PromptPair(scene: scene)
                    .padding(.top, 10)
            } label: {
                Label("Useful phrases", systemImage: "text.bubble")
                    .font(.headline).foregroundStyle(.primary)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .padding(.horizontal, 4)
            .onChange(of: open) { _, show in
                if show {
                    app.speech.assisted = true; app.speech.displayedModel = true
                    app.standalonePhrase(EchoLine(fr:scene.answer,en:scene.gloss))
                }
                else { app.stopAudio() }
            }
            Button {
                guard app.shareWithOpenAI else { app.go("aiTerms"); return }
                app.stopAudio()
                ask = true
            } label: {
                HStack(spacing: 13) {
                    Image(systemName:"camera").font(.title3.weight(.medium)).frame(width:40)
                    VStack(alignment:.leading,spacing:3) {
                        Text("Ask about a photo").font(.headline)
                        Text("Learn what to call it in French").font(.subheadline)
                    }.fixedSize(horizontal:false,vertical:true)
                    Spacer(minLength:0)
                    Image(systemName:"arrow.right").font(.subheadline.bold())
                        .frame(width:32,height:32).background(Color.tempoPaper,in:Circle())
                }.multilineTextAlignment(.leading).padding(13)
                    .foregroundStyle(Color.pen(2))
                    .background(Color.tempoTint(2),in:RoundedRectangle(cornerRadius:20))
                    .contentShape(Rectangle())
            }
            .buttonStyle(TempoPress())
            .accessibilityIdentifier("speak.askPhoto")
            ActionRow(main ? "All scenes" : "Change scene", "\(lessons.count) short conversations", "square.grid.2x2") {
                app.go("scenes")
            }
            if main {
                ActionRow("Free conversation", "Choose a starting point", "bubble.left.and.bubble.right", tone: 1) {
                    app.go("free")
                }
            }
        }
        .sheet(isPresented:$ask) { EchoChat(onHelp:app.standalonePhrase) }
        .onAppear { open = app.speech.assisted }
        .onChange(of: app.scene) { _, _ in open = app.speech.assisted }
        .onDisappear { app.stopAudio() }
        .navigationTitle(main ? "" : "Conversation")
        .navigationBarTitleDisplayMode(.inline)
    }
}

private struct SceneChooser: View {
    let free: Bool
    @Environment(Tempo.self) private var app

    var body: some View {
        TempoPage {
            if free {
                Hero("What’s on your mind?", "Start with a prompt, then reply in your own words.", mood: "curious")
                ActionRow("An evening with friends", "Reply to a dinner invitation", "person.2", tone: 1) { app.prepare(3) }
                ActionRow("Talk about work", "Make time for a meeting", "calendar", tone: 2) { app.prepare(5) }
                ActionRow("A weekend away", "Tell the ticket agent where you’re going", "tram") { app.prepare(1) }
                ActionRow("A new home", "Describe the flat you’re looking for", "building.2", tone: 1) { app.prepare(6) }
            } else {
                ForEach(lessons.indices, id: \.self) { i in
                    let scene = app.suggestedLesson(i)
                    ActionRow(scene.title, scene.task, scene.icon, tone: i % 3) { app.prepare(i) }
                }
            }
        }
        .navigationTitle(free ? "Free conversation" : "Conversations")
        .navigationBarTitleDisplayMode(.inline)
    }
}

private struct PromptPair: View {
    let scene: Lesson
    var body: some View {
        VStack(spacing: 8) {
            SpeechSample(french: scene.question, meaning: scene.translation, clip: scene.promptClip)
            SpeechSample(french: scene.answer, meaning: scene.gloss, clip: scene.answerClip)
        }
    }
}

private struct SpeechSample: View {
    let french: String
    let meaning: String
    let clip: Int
    @Environment(Tempo.self) private var app
    var body: some View {
        let playing = app.playing == clip
        Button {
            app.listen(clip)
        } label: {
            HStack(spacing: 12) {
                Image(systemName: playing ? "stop.fill" : "speaker.wave.2.fill")
                    .frame(width: 25)
                    .foregroundStyle(Color.tempoAccent)
                VStack(alignment: .leading, spacing: 4) {
                    Text(french).font(.headline)
                    Text(meaning).font(.subheadline).foregroundStyle(Color.tempoDetail)
                }
                .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .padding(13)
            .background(Color.tempoSoft, in: RoundedRectangle(cornerRadius: 18))
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(playing ? "Stop" : "Listen to") \(french). \(meaning)")
    }
}

private struct ReplyHint: View {
    @Environment(Tempo.self) private var app
    var voiceOnly = false
    var use: () -> Void
    var body: some View {
        TempoPage {
            Hero("Try this reply", "Listen to both sides of the exchange.", role: 1, mood: "care", size: 88)
            PromptPair(scene: app.currentLesson)
            if voiceOnly {
                DetailNote("Try the reply aloud. This turn will be marked as guided.")
            } else {
                Primary("Use this example", "keyboard") { use() }
                DetailNote("Edit before sending. Using this example counts as guided practice.")
            }
        }
        .navigationTitle("Hint")
        .navigationBarTitleDisplayMode(.inline)
        .onDisappear { app.stopAudio() }
    }
}

private struct ConversationRoom: View {
    let route: String
    @Environment(Tempo.self) private var app
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var size
    @StateObject private var voice = VoicePractice()
    @State private var paused = false
    @State private var typing: Bool
    @State private var transcript: Bool
    @State private var translate = false
    @State private var hint = false
    @State private var ask = false
    @State private var restoreKeyboard = false
    @State private var appeared = false
    @State private var thread=TutorThread()
    @State private var order:TutorAudioOrder?
    @State private var waiting: Task<Void,Never>?
    @Environment(\.scenePhase) private var phase
    @State private var confirmMic = false
    @State private var asked = false
    @State private var discard = false
    @State private var showProblem = false
    @FocusState private var focus: Bool

    init(route: String) {
        self.route = route
        _typing = State(initialValue: route == "typing")
        _transcript = State(initialValue: route == "transcript")
    }

    private var lesson: Lesson { app.currentLesson }
    private var turn: SpeakState { app.speech }
    private var paired: Bool { !turn.fromPlay && !turn.local && app.tutorPairing != nil }
    private var playing: Bool { app.playing != nil || voice.replyPlaying || voice.waitingForAudio }
    private var trial: Bool { turn.fromPlay && !turn.local }
    private var textOnly: Bool { (trial || turn.local) && route == "typing" }
    private var voiceOnly: Bool { trial && route == "room" }
    private var needsTypingFallback: Bool { voice.recovery != nil && !voice.active && !voiceOnly }
    private var inlineRecovery: Bool {
        size.isAccessibilitySize && needsTypingFallback && !typing && !paused && !thread.busy
    }
    private var quiet: Bool { reduceMotion || app.quiet || app.tone == 2 }
    private var motion: Animation? { quiet ? nil : .snappy(duration: 0.23) }

    var body: some View {
        GeometryReader { bounds in
            let compact = bounds.size.height < 480 || focus || size.isAccessibilitySize
            VStack(spacing: 0) {
                if bounds.size.width > 565 && bounds.size.height < 365 && !size.isAccessibilitySize {
                    HStack(spacing: 14) {
                        promptArea(compact: true)
                        controls(compact: true).frame(width: min(345, bounds.size.width * 0.48))
                    }
                } else {
                    promptArea(compact: compact)
                    if !inlineRecovery { controls(compact: compact) }
                }
            }
            .frame(maxWidth: 580)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .padding(.horizontal, 18)
        }
        .navigationTitle(lesson.title)
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(true)
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                if thread.count > 0 {
                    Button("Finish",action:close).accessibilityIdentifier("tutor.finish")
                } else {
                    Button("End practice", systemImage: "xmark", action: close).labelStyle(.iconOnly)
                }
            }
            ToolbarItemGroup(placement: .topBarTrailing) {
                if app.shareWithOpenAI && !typing && !paused && !thread.busy && !turn.fromPlay { cameraButton }
                if typing && !paused && !thread.busy && (thread.last == nil || focus || transcript) {
                    Button(thread.last == nil ? "Hint" : "Notes", systemImage: "lightbulb", action: openHint)
                        .labelStyle(.iconOnly)
                        .accessibilityIdentifier("speak.hint")
                }
                Button(paused ? "Resume" : "Pause", systemImage: paused ? "play.fill" : "pause.fill") {
                    focus = false
                    app.stopAudio()
                    voice.cancel()
                    cancelRequest()
                    withAnimation(motion) { paused.toggle() }
                    if !paused && typing { focus = true }
                }
                .labelStyle(.iconOnly)
            }
        }
        .task {
            guard !appeared else { return }
            appeared = true
            if !textOnly { voice.refreshFrenchAvailability() }
            if typing { focus = true }
            else if app.autoplay { app.listen(lesson.promptClip) }
        }
        .onDisappear {
            cancelRequest()
            app.stopAudio()
            voice.cancel()
            voice.clearTutorAudio()
            order=nil
        }
        .onChange(of: phase) { _,state in
            if state == .active && !textOnly { voice.refreshFrenchAvailability() }
            if state != .active {
                cancelRequest()
                app.stopAudio()
                if voice.replyPlaying || voice.waitingForAudio {voice.stopReply()}
            }
            if state == .background {voice.cancel();focus=false}
        }
        .onChange(of: turn.sessionID) { _,_ in
            cancelRequest()
            voice.cancel()
            order=nil
            voice.clearTutorAudio()
            thread=TutorThread()
        }
        .onChange(of: turn.draft) { _,value in
            guard !thread.busy else {return}
            thread.notice=nil
            if value.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty {
                turn.dictated=nil
                turn.mixed=false
                turn.unreliableDictation=false
            }
        }
        .onChange(of: app.voiceChoice) { _,_ in
            voice.clearTutorAudio()
            order=nil
        }
        .onChange(of: app.tutorReceipt) { _,receipt in
            voice.clearTutorAudio()
            order=nil
            if receipt==nil {cancelRequest()}
            if receipt != nil && !thread.busy && thread.count==0 {thread.notice=nil}
        }
        .onChange(of: voice.problem) { _, value in showProblem = value != nil }
        .alert(dictationNotice, isPresented: $showProblem) {
            if voice.canOpenSettings {
                Button("Open Settings") { voice.problem = nil; VoiceSettingsButton.open() }
            } else if voice.recovery == .missing {
                Button("Download French") { voice.installFrench() }
            }
            if trial {
                Button("Back to practice options") { voice.problem = nil; app.back() }
                Button("Done", role:.cancel) { voice.problem = nil }
            } else {
                Button("Done", role: .cancel) { voice.problem = nil }
                Button("Type instead") { voice.problem = nil; openKeyboard() }
            }
        } message: { Text(voice.problem ?? "") }
        .alert("Speak in French", isPresented: $confirmMic) {
            Button("Start dictation") { asked = true; listen() }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("Luvani turns speech into an editable reply on this device. Check the words before sending. No audio is kept.")
        }
        .alert("Leave this conversation?", isPresented: $discard) {
            Button("Discard draft", role: .destructive) { endRoom() }
            Button("Keep practising", role: .cancel) {}
        } message: { Text("Your unsent reply will be lost.") }
        .sheet(isPresented:$ask, onDismiss:{
            if restoreKeyboard && typing && !paused { focus = true }
            restoreKeyboard = false
        }) {
            EchoChat(onHelp:turn.receivedHelp)
        }
        .sheet(isPresented: $hint, onDismiss: {
            if typing { focus = true }
        }) {
            NavigationStack {
                Group {
                    if let response=thread.last {
                        TutorNotesPage(answer:response,goal:thread.count == 1 && turn.goalEvidence == .retry ? lesson.task:nil)
                    } else {
                        ReplyHint(voiceOnly: voiceOnly) {
                            turn.draft = lesson.answer
                            turn.displayedModel = true
                            typing = true
                            hint = false
                        }
                    }
                }
                .toolbar {
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Done") { hint = false }
                    }
                }
            }
            .presentationDetents([.large])
        }
    }


    private var mood: String {
        if paused { return "sleep" }
        if voice.active {return "listen"}
        if playing { return "talk" }
        if thread.busy { return "think" }
        if thread.last != nil && !focus {return "curious"}
        if typing { return "think" }
        return "listen"
    }

    private func promptArea(compact: Bool) -> some View {
        GeometryReader { available in
            let extent: CGFloat = compact ? 64 : (transcript ? 102 : min(172, max(98, available.size.height * 0.35)))
            ScrollViewReader { reader in
            ScrollView {
                VStack(spacing: compact ? 8 : 18) {
                    HStack(spacing: max(12, extent * 0.18)) {
                        meter
                        Pal(0, mood, extent, isVisible: !ask && !hint && !paused)
                        meter
                    }.animation(motion, value: transcript)
                    if paused {
                        Text("Practice paused").font(.title2.bold())
                    } else {
                        prompt(compact: compact)
                        if !thread.busy {tools}
                        if inlineRecovery { controls(compact: true) }
                        if let issue=voice.replyIssue {
                            DetailNote(issue)
                            if order != nil, let response=thread.last {
                                Button("Use device speech") {
                                    _=voice.speakReply(response.reply,tutor:app.tutor,slow:app.slow)
                                }.frame(minHeight:44)
                            }
                        }
                        if typing && thread.last != nil && !transcript && !focus && !thread.busy && !voice.active {
                            Button(action:openHint) {
                                Text("Conversation notes").font(.subheadline.weight(.medium))
                                    .frame(minHeight:44).contentShape(Rectangle())
                            }
                            .accessibilityIdentifier("speak.hint")
                        }
                    }
                }
                .padding(.vertical, compact ? 4 : 14)
                .frame(maxWidth: .infinity, minHeight: available.size.height)
            }
            .scrollDismissesKeyboard(.interactively)
            .scrollBounceBehavior(.basedOnSize)
            .onChange(of:thread.count) {_,_ in
                if transcript { reader.scrollTo("currentPrompt",anchor:.center) }
            }
            .onChange(of:transcript) {_,_ in
                reader.scrollTo("currentPrompt",anchor:.center)
            }
            }
        }
    }

    private var meter: some View {
        HStack(spacing: 4) {
            ForEach(0..<3, id: \.self) { i in
                Capsule()
                    .fill(Color.tempoAccent.opacity(playing || voice.active ? 0.72 : 0.32))
                    .frame(width: 3, height: (i == 1 ? 26 : 12) * (quiet ? 1 : (1 + voice.level * 0.65)))
            }
        }
        .accessibilityHidden(true)
    }

    private func prompt(compact: Bool) -> some View {
        VStack(alignment: transcript ? .leading : .center, spacing: 7) {
            if transcript {
                TutorTranscript(thread:thread, scene:lesson, tutor:app.tutorName, translated:translate)
            }
            Text(transcript ? "Transcript · \(app.tutorName)" : app.tutorName)
                .font(.subheadline.weight(.medium)).foregroundStyle(Color.tempoDetail)
            Text(thread.last?.reply ?? lesson.question)
                .font(compact || transcript || (thread.last?.reply.count ?? 0)>82 ? .title3.bold() : .title.bold())
                .accessibilityAddTraits(.isHeader)
                .accessibilityIdentifier("tutor.prompt")
                .id("currentPrompt")
            if translate { DetailNote(thread.last?.meaning ?? lesson.translation) }
            if !turn.fromPlay && turn.taskLevel > 0 && thread.last == nil {
                Text(lesson.task).font(.subheadline.weight(.semibold)).foregroundStyle(Color.pen(0))
                    .accessibilityIdentifier("speak.goal")
            }
            if transcript && !turn.draft.isEmpty {
                Divider().padding(.vertical, 3)
                Text("Your draft").font(.subheadline).foregroundStyle(Color.tempoDetail)
                Text(turn.draft).font(.body)
            }
        }
        .multilineTextAlignment(transcript ? .leading : .center)
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: transcript ? .leading : .center)
        .padding(transcript ? 14 : 0)
        .background(transcript ? Color.tempoSoft : Color.clear, in: RoundedRectangle(cornerRadius: 20))
    }

    private func playLatest(automatic:Bool=false) {
        guard let turn=thread.exchanges.last else { return }
        if let order, turn.id==order.turn, order.receipt==app.tutorReceipt,
           order.choice==app.voiceChoice, let relay=app.tutorPairing {
            voice.playTutorAudio(order,relay:relay,slow:app.slow,automatic:automatic)
        } else {
            _=voice.speakReply(turn.response.reply,tutor:app.tutor,slow:app.slow,automatic:automatic)
        }
    }

    private var tools: some View {
        HStack(spacing: 10) {
            Button {
                if playing { app.stopAudio(); voice.stopReply() }
                else if thread.last != nil {playLatest()} else { app.listen(lesson.promptClip) }
            } label: {
                toolLabel(playing ? "Stop":"Replay", reserving:"Replay",symbol:playing ? "stop.fill":"speaker.wave.2")
            }
            .disabled(voice.active)
            .accessibilityLabel(playing ? "Stop" : "Replay")
            .accessibilityIdentifier("speak.replay")
            Button {
                if thread.count==0 {turn.translated=true;turn.assisted=true}
                withAnimation(motion) { translate.toggle() }
            } label: {
                toolLabel(translate ? "Hide" : "Translate", reserving: "Translate", symbol: "globe")
            }
            .accessibilityLabel(translate ? "Hide translation" : "Translate")
            .accessibilityIdentifier("speak.translate")
            Button {
                withAnimation(motion) { transcript.toggle() }
            } label: {
                Image(systemName: transcript ? "person.wave.2" : "text.alignleft")
                    .frame(width: 21)
            }
            .accessibilityLabel(transcript ? "Hide transcript" : "Show transcript")
            .accessibilityIdentifier("speak.transcript")
        }
        .font(.subheadline.weight(.medium))
        .buttonStyle(.bordered)
        .buttonBorderShape(.capsule)
        .controlSize(.large)
        .foregroundStyle(Color.tempoInk)
        .tint(Color.tempoAccent)
        .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
    }

    // Switching Replay to Stop or Translate to Hide must not move the other targets.
    private func toolLabel(_ title: String, reserving widthLabel: String, symbol: String) -> some View {
        ViewThatFits(in: .horizontal) {
            if size <= .large {
                HStack(spacing: 5) {
                    Image(systemName: symbol).frame(width: 21)
                    ZStack {
                        Text(widthLabel).hidden().accessibilityHidden(true)
                        Text(title)
                    }
                }
                .fixedSize()
            }
            Image(systemName: symbol).frame(width: 21)
        }
    }

    @ViewBuilder private func controls(compact: Bool) -> some View {
        VStack(spacing: compact ? 4 : 10) {
            if paused {
                Primary("Resume", "play.fill") {
                    withAnimation(motion) { paused = false }
                    if typing { focus = true }
                }
                SpeakLink("End practice", action: close)
            } else if thread.busy {
                HStack(spacing:10) {
                    ProgressView().controlSize(.small)
                    Text("Waiting for \(app.tutorName)…").font(.subheadline)
                    Spacer()
                    Button {cancelRequest(); if typing {focus=true}} label: {
                        Text("Cancel").frame(minWidth:56,minHeight:44).contentShape(Rectangle())
                    }.accessibilityIdentifier("tutor.cancel")
                }.padding(.horizontal,4)
            } else {
                if let note=thread.notice {
                    VStack(spacing:4) {
                        Text(note).font(.footnote).foregroundStyle(Color.tempoDetail)
                            .fixedSize(horizontal:false,vertical:true).accessibilityIdentifier("tutor.notice")
                        if !voice.active {
                            Button {
                                if thread.count==0 {submitLocally()} else {close()}
                            } label: {
                                Text(thread.count==0 ? "Review on this device" : "Finish conversation")
                                    .font(.subheadline.weight(.medium)).frame(minHeight:44).contentShape(Rectangle())
                            }
                            .disabled(thread.count==0 && !turn.canSubmit)
                            .accessibilityIdentifier("tutor.local")
                        }
                    }
                }
                if typing {
                    if turn.unreliableDictation && thread.notice == nil {
                        Text("Check the last few words. I may have missed some.")
                            .font(.footnote).foregroundStyle(Color.tempoDetail)
                    }
                    composer
                } else if needsTypingFallback {
                    VStack(spacing: 4) {
                        Text(status).font(.subheadline).foregroundStyle(Color.tempoDetail)
                        Primary(turn.draft.isEmpty ? "Type your reply" : "Review draft", action: openKeyboard)
                            .accessibilityIdentifier("speak.type")
                        let layout = size.isAccessibilitySize ? AnyLayout(VStackLayout()) : AnyLayout(HStackLayout())
                        layout {
                            Button(thread.last == nil ? "Hint" : "Notes", action: openHint)
                                .accessibilityIdentifier("speak.hint")
                                .frame(minHeight: 44)
                            if !size.isAccessibilitySize { Spacer() }
                            if voice.canOpenSettings {
                                Button("Open Settings") { VoiceSettingsButton.open() }
                            } else {
                                Button("Check dictation", action: tapMicrophone)
                                    .accessibilityIdentifier("speak.mic")
                            }
                        }
                        .font(.subheadline.weight(.medium))
                        .fixedSize(horizontal: false, vertical: true)
                    }.padding(.horizontal, 16)
                } else {microphoneControls(compact:compact)}
            }
        }
        .multilineTextAlignment(.center)
        .padding(.vertical, compact ? 5 : 15)
        .frame(maxWidth: .infinity)
        .background(Color.tempoPaper)
    }

    private var cameraButton: some View {
        Button {
            guard app.shareWithOpenAI, !voice.active, !ask, !hint, !confirmMic, !showProblem, !paused else { return }
            restoreKeyboard = focus
            focus = false
            app.stopAudio()
            voice.cancel()
            ask = true
        } label: {
            Image(systemName:"camera").font(.title3).frame(width:44,height:44)
                .background(typing ? Color.tempoSoft : Color.clear,in:Circle())
        }
        .foregroundStyle(Color.tempoInk)
        .disabled(voice.active || !app.shareWithOpenAI)
        .accessibilityLabel("Ask about a photo")
        .accessibilityIdentifier("speak.camera")
    }

    private var composer: some View {
        @Bindable var state = turn
        return HStack(alignment: .bottom, spacing: 6) {
            if app.shareWithOpenAI && !turn.fromPlay { cameraButton }
            if !textOnly && !voiceOnly {
                Button {
                    focus = false
                    voice.stopReply()
                    withAnimation(motion) { typing = false }
                } label: {
                    Image(systemName: "mic").font(.title3)
                        .frame(width: 44, height: 44)
                        .background(Color.tempoSoft, in: Circle())
                }
                .foregroundStyle(Color.tempoInk)
                .accessibilityLabel("Switch to voice")
                .accessibilityIdentifier("speak.voice")
            }
            TextField("Reply in French", text: $state.draft, axis: .vertical)
                .autocorrectionDisabled()
                .font(.body).multilineTextAlignment(.leading)
                .lineLimit(1...3)
                .padding(.vertical, 9)
                .padding(.horizontal, 14)
                .frame(minHeight: 46)
                .background(Color.tempoSoft, in: RoundedRectangle(cornerRadius: 21))
                .contentShape(Rectangle())
                .onTapGesture { focus = true }
                .focused($focus)
                .accessibilityIdentifier("speak.draft")
            Button(action: send) {
                Image(systemName: "arrow.up").font(.title3.bold())
                    .frame(width: 46, height: 46)
                    .foregroundStyle(Color.tempoPaper)
                    .background(Color.tempoInk, in: Circle())
            }
            .disabled(!turn.canSubmit)
            .opacity(!turn.canSubmit ? 0.42 : 1)
            .accessibilityLabel("Send reply")
            .accessibilityIdentifier("speak.send")
        }
    }

    private var dictationNotice: String {
        switch voice.recovery {
        case .microphone: return "Microphone access is off"
        case .speech: return "Speech recognition is off"
        case .restricted: return "Speech recognition is restricted"
        case .missing: return "Set up French dictation"
        case .downloading: return "Downloading French"
        case .unsupported, .temporary: return "French dictation unavailable"
        default: return "Dictation paused"
        }
    }

    private var status: String {
        switch voice.phase {
        case .asking: return voice.recovery == .installing ? "Downloading French…" : "Preparing dictation…"
        case .listening: return "Listening…"
        case .stopping: return "Checking your words…"
        case .idle:
            if voice.waitingForAudio {return "Preparing audio…"}
            if playing { return "\(app.tutorName) is speaking…" }
            return voice.recovery == nil ? "Your turn" : dictationNotice
        }
    }

    private func microphoneControls(compact: Bool) -> some View {
        VStack(spacing: compact ? 5 : 11) {
            if !voice.partial.isEmpty {
                Text(voice.partial).font(.body).lineLimit(3)
            } else if !turn.draft.isEmpty && !voice.active {
                SpeakLink("Review draft", action: openKeyboard)
            }
            Text(status).font(.subheadline).foregroundStyle(Color.tempoDetail)
            HStack(spacing: 8) {
                Button(action: openHint) {
                    replyControl(thread.last == nil ? "Hint":"Notes", symbol:"lightbulb")
                }
                .disabled(voice.active)
                .accessibilityIdentifier("speak.hint")
                Button(action: tapMicrophone) {
                    Image(systemName: voice.active ? "stop.fill" : voice.recovery == nil ? "mic.fill" : "mic.slash.fill")
                        .font(.system(size: compact ? 23 : 28, weight: .medium))
                        .foregroundStyle(Color.tempoPaper)
                        .frame(width: compact ? 62 : 80, height: compact ? 62 : 80)
                        .background(Color.tempoInk, in: Circle())
                        .overlay(Circle().stroke(voice.active ? Color.tempoAccent : Color.tempoSoft, lineWidth: 4))
                }
                .buttonStyle(TempoPress())
                .disabled(voice.phase == .stopping)
                .accessibilityIdentifier("speak.mic")
                .accessibilityLabel(voice.phase == .asking ? "Cancel setup" : voice.active ? "Stop dictation" :
                                    voice.recovery == nil ? "Dictate a reply" : "Check French dictation")
                if voiceOnly {
                    Button {
                        voice.cancel()
                        app.back()
                    } label: {
                        replyControl("Options", symbol: "slider.horizontal.3")
                    }
                } else {
                    Button(action: openKeyboard) {
                        replyControl("Type", symbol: "keyboard")
                    }
                    .disabled(voice.active)
                    .accessibilityIdentifier("speak.type")
                }
            }
            .foregroundStyle(Color.tempoInk)
            if !compact {
                Text(voice.phase == .asking ? "Your microphone is off." :
                     voice.active ? "Pause or tap stop to check your words." :
                     voice.recovery == nil ? (paired ? "Only the words you send go to your tutor." : "Dictation stays on this device.") :
                     "Tap Options to change how you reply.")
                    .font(.footnote).foregroundStyle(Color.tempoDetail)
                    .multilineTextAlignment(.center)
            }
        }
    }

    private func replyControl(_ title: String, symbol: String) -> some View {
        VStack(spacing: 5) {
            Image(systemName: symbol).font(.title3)
                .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                .frame(height: 30)
                .accessibilityHidden(true)
            Text(title).font(.footnote)
        }
        .frame(maxWidth: .infinity, minHeight: 48)
        .contentShape(Rectangle())
    }

    private func tapMicrophone() {
        guard !ask, !thread.busy else { return }
        voice.stopReply()
        if voice.phase == .asking { voice.cancel() }
        else if voice.active { voice.finish() }
        else if asked || voice.canOpenSettings { listen() }
        else { app.stopAudio(); confirmMic = true }
    }

    private func listen() {
        guard !ask, !paused, !hint, !thread.busy, !voice.active, !textOnly, phase == .active,
              app.shareWithOpenAI, app.route == route else { return }
        app.stopAudio()
        let id=turn.sessionID
        voice.start(.dictate,patient:app.slow) { words in
            guard turn.sessionID==id, app.route==route, app.shareWithOpenAI, !thread.busy, !paused else {return}
            turn.dictation(words)
            turn.unreliableDictation=voice.reviewOnly
            openKeyboard()
        }
    }

    private func openHint() {
        guard !ask, !thread.busy, !voice.active else { return }
        voice.stopReply()
        app.stopAudio()
        focus = false
        if thread.count>0 { hint=true; return }
        turn.assisted = true
        // The sheet itself shows the model, even if the learner closes it
        // and retypes the sentence instead of pressing Use this example.
        turn.displayedModel = true
        hint = true
    }

    private func openKeyboard() {
        guard !voice.active else {return}
        voice.stopReply()
        app.stopAudio()
        withAnimation(motion) { typing = true }
        focus = true
    }

    private func close() {
        cancelRequest()
        app.stopAudio()
        voice.cancel()
        if turn.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { endRoom() }
        else { discard = true }
    }

    private func endRoom() {
        guard !turn.historyLogged else {
            turn.draft=""
            finish()
            return
        }
        let play = turn.fromPlay
        turn.reset()
        if play { app.root("play") }
        else { app.back() }
    }

    private func cancelRequest() {
        waiting?.cancel()
        waiting=nil
        if thread.busy {thread.interrupt()}
    }

    private func send() {
        guard !ask, !paused, !hint, !voice.active, !thread.busy, turn.canSubmit,
              app.route==route, phase == .active, app.shareWithOpenAI || turn.local else {return}
        focus=false
        voice.stopReply()
        app.stopAudio()
        guard paired, let relay=app.tutorPairing else {
            if thread.count>0 {thread.interrupt("Your tutor disconnected. Your reply is still here.")}
            else {submitLocally()}
            return
        }
        guard let receipt=app.tutorReceipt else {
            app.retryTutorConnection()
            thread.interrupt("Connecting to your tutor. Send again in a moment or review here.")
            return
        }
        let spoken=turn.dictated != nil
        let assisted=turn.assisted || turn.translated || turn.displayedModel || turn.repeatTurn ||
            turn.unreliableDictation || turn.mixed || (spoken && turn.dictated != turn.draft)
        guard let item=thread.begin(draft:turn.draft,scene:app.scene,level:turn.taskLevel,dictated:spoken,
            assisted:assisted,session:turn.sessionID,receipt:receipt) else {return}
        let choice=app.voiceChoice
        waiting=Task { @MainActor in
            defer {
                // An older completion must never cancel a newer request.
                if thread.pending?.id==item.id { thread.interrupt("Your draft is ready to review.") }
            }
            do {
                let raw=try await relay.tutorPacket(item.input.encoded(),receipt:item.receipt,turn:item.id,choice:choice)
                try Task.checkCancellation()
                let answer=try TutorResponse.decode(raw,for:item.input)
                guard phase == .active, !paused, app.route==route, app.scene==item.input.scene,
                      app.tutorReceipt==item.receipt, turn.taskLevel==item.input.level,
                      thread.accept(item,response:answer,session:turn.sessionID,
                                    receipt:app.tutorReceipt,draft:turn.draft) else {return}
                voice.clearTutorAudio()
                order = choice == app.voiceChoice ? choice.map {
                    TutorAudioOrder(turn:item.id,receipt:item.receipt,choice:$0)
                } : nil
                waiting=nil
                if thread.count==1 {
                    turn.goalEvidence=answer.outcome(for:item.input)
                    turn.tutorNote=answer
                    recordInitial()
                }
                turn.draft=""
                turn.dictated=nil
                turn.mixed=false
                turn.unreliableDictation=false
                translate=false
                // Dictation always pauses for review. Only an explicitly sent voice
                // turn can play the new question without the learner tapping Replay.
                typing = !item.originatedInVoice
                if item.originatedInVoice && app.autoplay {
                    playLatest(automatic:true)
                }
                UIAccessibility.post(notification:.announcement,argument:NSAttributedString(
                    string:answer.reply,attributes:[.accessibilitySpeechLanguage:"fr-FR"]))
            } catch {
                guard !Task.isCancelled, thread.pending?.id==item.id else {return}
                waiting=nil
                let note:String
                switch error {
                case EchoProblem.expired: note="Your online session ended. Your draft is still here."
                case EchoProblem.busy: note="Your tutor is unavailable right now. Your draft is still here."
                case EchoProblem.invalid, is TutorFault: note="I couldn’t check this reply. Try rephrasing it."
                default: note="Your tutor didn’t reply. Check your connection or try again."
                }
                thread.interrupt(note)
            }
        }
    }

    private func recordInitial() {
        guard turn.submit(example:lesson.answer) else {return}
        app.logReply(turn.sent,kind:turn.source)
        if !turn.fromPlay && !turn.local && turn.source != "Guided reply" { app.award("speak") }
    }

    private func submitLocally() {
        guard !thread.busy, !turn.historyLogged, turn.canSubmit, app.shareWithOpenAI || turn.local else{return}
        focus=false
        app.stopAudio()
        voice.cancel()
        recordInitial()
        finish()
    }

    private func finish() {
        guard turn.historyLogged, app.route==route else {return}
        cancelRequest()
        focus=false
        app.stopAudio()
        voice.cancel()
        app.replace(route=="first" ? "firstDone":"feedback")
        app.persist()
    }
}

private struct SpeakRecap: View {
    let first: Bool
    @Environment(Tempo.self) private var app
    private var scene: Lesson { app.currentLesson }
    private var turn: SpeakState { app.speech }
    private var saved: Bool { app.bookmarked(scene,scene:turn.playScene ?? app.scene) }
    private var sample: Bool { turn.sent.isEmpty }

    var body: some View {
        GeometryReader { available in
            let small = first && available.size.height < 565
            recap(small:small)
        }
        .safeAreaInset(edge:.bottom) {
            if first {
                FirstFooter {
                    VStack(spacing:2) {
                        Primary("Save my practice") { app.signingUp=true;app.go("signup") }
                        SpeakLink("Continue as a guest") { app.finishAccess(signup:false) }
                    }
                }
            }
        }
        .onAppear { app.standalonePhrase(EchoLine(fr:scene.answer,en:scene.gloss)) }
        .navigationTitle("Recap")
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(true)
        .onDisappear { app.stopAudio() }
    }
    private func recap(small: Bool) -> some View {
        TempoPage(spacing: small ? 8 : first ? 13:18) {
            TutorRecapHero(first:first, sample:sample, small:small)
            if !sample && turn.sent != scene.answer {
                VStack(alignment: .leading, spacing: 6) {
                    Text(turn.tutorNote == nil ? "Your reply":"Your first reply").font(.subheadline.weight(.medium)).foregroundStyle(Color.tempoDetail)
                    Text(turn.sent).font(.title3.weight(.semibold))
                        .fixedSize(horizontal: false, vertical: true)
                        .textSelection(.enabled)
                }
                .padding(.horizontal, 4)
            }
            if let note=turn.tutorNote {
                TutorNote(answer:note,goal:turn.goalEvidence == .retry ? scene.task:nil)
            }
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 8) {
                    SectionLabel(!sample && turn.sent == scene.answer ? (first ? "Your reply" : "Your exchange") : "One way to say it")
                    Spacer()
                    Button {
                        app.savePhrase(scene,scene:turn.playScene ?? app.scene,saved:!saved)
                    } label: {
                        Image(systemName:saved ? "bookmark.fill":"bookmark")
                            .font(.headline).frame(width:44,height:44)
                            .contentShape(Rectangle())
                    }.accessibilityIdentifier("speak.save")
                    .accessibilityLabel(saved ? "Phrase saved" : "Save the model phrase")
                    .accessibilityHint(saved ? "Remove from your phrasebook" : "Add to your phrasebook in Explore")
                    .sensoryFeedback(.selection, trigger: saved) { _,_ in !app.quiet && app.tone != 2 }
                }
                if first {
                    SpeechSample(french:scene.answer, meaning:scene.gloss, clip:scene.answerClip)
                } else { PromptPair(scene: scene) }
            }
            if !sample {
                VStack(alignment:.leading,spacing:5) {
                    if turn.tutorNote==nil {
                        Text(scene.takeaway).font(.headline).foregroundStyle(Color.pen(1))
                        Text(scene.insight).font(.subheadline).fixedSize(horizontal:false, vertical:true)
                    }
                }.padding(.horizontal,4)
                if !turn.fromPlay && !turn.local { TutorCalibration() }
                if first {
                    let next = app.nextLesson
                    let pinned = app.plan?.scene == next
                    Button {
                        if pinned { app.plan=nil;app.persist() }
                        else { app.planTomorrow(next) }
                    } label: {
                        Label(pinned ? "Pinned for tomorrow · "+lessons[next].title : "Pin for tomorrow · "+lessons[next].title,
                              systemImage:pinned ? "checkmark.circle.fill":"calendar.badge.plus")
                            .font(.subheadline.weight(.semibold)).multilineTextAlignment(.leading)
                            .frame(maxWidth:.infinity,minHeight:44,alignment:.leading)
                            .contentShape(Rectangle())
                    }
                    .accessibilityIdentifier("first.tomorrow")
                    .accessibilityHint(pinned ? "Remove the plan" : "Pin this scene to Today. No notifications.")
                    .sensoryFeedback(.selection,trigger:pinned){ _,_ in !app.quiet && app.tone != 2 }
                }
            }
            if !first {
                DetailNote(turn.fromPlay ? "This practice leaves your plan and match unchanged." : "Practice only. Saved phrases are in Explore under Practise.")
                if turn.fromPlay {
                    Primary("Back to Play") { finish() }
                } else {
                    Primary("Choose what’s next", "arrow.right") { app.replace("follow") }
                }
                SpeakLink(turn.fromPlay ? "Start another conversation" : "Done") {
                    if turn.fromPlay {
                        turn.reset()
                        app.root("speak")
                    } else { finish() }
                }
            }
        }
    }

    private func finish() {
        let play = turn.fromPlay
        turn.reset()
        app.root(play ? "play" : "speak")
    }
}

private struct NextConversation: View {
    @Environment(Tempo.self) private var app
    var body: some View {
        let next = app.nextLesson == app.scene ? app.variation(app.scene) : app.nextLesson
        TempoPage {
            Hero("What would help next?", "Practise the same reply or try a new situation.", role: 1, mood: "curious")
            ActionRow("Try the same scene", app.currentLesson.task, "arrow.counterclockwise") {
                let level=app.speech.taskLevel
                app.speech.reset()
                app.speech.taskLevel=level
                app.speech.repeatTurn=true
                app.replace("room")
            }
            ActionRow(lessons[next].title, app.suggestedLesson(next).task, lessons[next].icon, tone: 1) { app.prepare(next) }
            ActionRow("Plan a short practice", "Choose a time and scene", "calendar", tone: 2) { app.go("plan") }
            SpeakLink("Back to Today") { app.root("home") }
        }
        .navigationTitle("Next step")
        .navigationBarTitleDisplayMode(.inline)
    }
}

private struct VoiceRehearsalPage: View {
    @Environment(Tempo.self) private var app
    var body: some View {
        if app.history {
            LocalTakes(question: app.scene, kept: app.rehearsals)
        } else {
            TempoPage {
                Hero("Practice history is off", "Turn on history to keep two takes during this session.", mood: "care")
                Primary("Memory and history") { app.go("privacy") }
            }
        }
    }
}

private struct LocalTakes: View {
    let question: Int
    @ObservedObject var kept: VoiceRehearsals
    @Environment(Tempo.self) private var app
    @StateObject private var voice = VoicePractice()
    @State private var deleting = false
    private var scene: Lesson { lessons[question] }
    private var takes: [VoiceRehearsals.Take] { kept.takes[question] ?? [] }

    var body: some View {
        TempoPage {
            Hero(scene.title, scene.task, mood: voice.active ? "listen" : "rest", size: 85)
            SpeechSample(french: scene.question, meaning: scene.translation, clip: scene.promptClip)
                .disabled(voice.active || voice.playing != nil)
            if takes.isEmpty && !voice.active && voice.draft == nil {
                SectionLabel("Try it twice")
                DetailNote("Record an answer. Then say it again and listen for one thing you’d change.")
            }
            if let problem = voice.problem {
                Text(problem).foregroundStyle(Color.tempoDetail)
                    .accessibilityAddTraits(.isStaticText)
                if voice.canOpenSettings { VoiceSettingsButton() }
            }
            if voice.active {
                recording
            } else if let draft = voice.draft {
                playback("This take", draft)
                DetailNote(takes.count == 2 ? "Your first take stays. Keeping this one replaces your latest take." : "Keep this take to listen again during this session.")
                Primary(takes.count == 2 ? "Replace latest take" : "Keep this take", "checkmark") {
                    voice.stopPlaying()
                    kept.keep(draft, for: question)
                    voice.draft = nil
                }
                SpeakLink("Discard") { voice.stopPlaying(); voice.draft = nil }
            } else {
                if let first = takes.first { playback("First take", first) }
                if takes.count == 2 {
                    playback("Latest take", takes[1])
                    DetailNote("Listen for one pause or phrase you’d like to change.")
                }
                DetailNote("Record up to 15 seconds. Takes stay on this device until you close the app, sign out or turn off history. No transcription or scoring.")
                Primary(takes.isEmpty ? "Record first take" : "Record another take", "mic.fill") {
                    app.stopAudio()
                    voice.start(.rehearse)
                }
                if !takes.isEmpty {
                    SpeakLink("Forget recordings", role: .destructive) { deleting = true }
                        .confirmationDialog("Delete recordings for this question?", isPresented: $deleting, titleVisibility: .visible) {
                            Button("Delete recordings", role: .destructive) {
                                voice.stopPlaying()
                                kept.remove(question)
                            }
                        }
                }
            }
        }
        .navigationTitle("Voice rehearsal")
        .navigationBarTitleDisplayMode(.inline)
        .onDisappear {
            app.stopAudio()
            voice.cancel()
            voice.stopPlaying()
            voice.draft = nil
        }
    }

    @ViewBuilder private var recording: some View {
        if voice.phase == .listening {
            ProgressView(value: Double(voice.seconds), total: 15) {
                Text("Recording · \(voice.seconds) s").monospacedDigit()
            }
            Primary("Stop recording", "stop.fill") { voice.finish() }
        } else {
            Text(voice.phase == .asking ? "Waiting for microphone access…" : "Finishing your take…")
        }
        Button("Cancel") { voice.cancel() }.frame(maxWidth: .infinity, minHeight: 44)
    }

    private func playback(_ label: String, _ take: VoiceRehearsals.Take) -> some View {
        Button {
            app.stopAudio()
            voice.togglePlayback(take)
        } label: {
            HStack(spacing: 12) {
                Image(systemName: voice.playing == take.id ? "stop.fill" : "play.fill")
                    .foregroundStyle(Color.tempoAccent)
                Text(label).font(.headline)
                Spacer()
                Text("\(max(1, Int(take.duration.rounded()))) s").foregroundStyle(Color.tempoDetail)
            }
            .padding(18)
            .background(Color.tempoSoft, in: RoundedRectangle(cornerRadius: 20))
        }
        .buttonStyle(TempoPress())
        .accessibilityLabel("\(voice.playing == take.id ? "Stop" : "Play") \(label)")
    }
}

private struct SpeakLink: View {
    let text: String
    let role: ButtonRole?
    let action: () -> Void

    init(_ text: String, role: ButtonRole? = nil, action: @escaping () -> Void) {
        self.text = text
        self.role = role
        self.action = action
    }

    var body: some View {
        Button(role: role, action: action) {
            Text(text)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(Rectangle())
        }
    }
}
