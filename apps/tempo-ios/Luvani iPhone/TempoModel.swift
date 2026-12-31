import SwiftUI
import AVFoundation
import Observation
import Security

struct Lesson {
    let title, task, question, translation, answer, gloss, icon: String
    let promptClip, answerClip: Int
    init(_ title:String,_ task:String,_ question:String,_ translation:String,_ answer:String,_ gloss:String,_ icon:String,_ q:Int,_ a:Int) {
        self.title=title; self.task=task; self.question=question; self.translation=translation
        self.answer=answer; self.gloss=gloss; self.icon=icon; promptClip=q; answerClip=a
    }
}
let lessons = [
    Lesson("Au café","Order a coffee","Qu’est-ce que je vous sers ?","What can I get you?","Un café, s’il vous plaît.","A coffee, please.","cup.and.saucer",30,39),
    Lesson("À la gare","Ask for a ticket","Bonjour, vous allez où ?","Hello, where are you going?","À Nantes, s’il vous plaît.","To Nantes, please.","tram",0,1),
    Lesson("À la boulangerie","Order a pastry","Qu’est-ce que je vous sers ?","What can I get you?","Un croissant, merci.","A croissant, thanks.","basket",30,31),
    Lesson("En famille","Reply to an invitation","Tu restes pour le dîner ?","Are you staying for dinner?","Oui, avec plaisir !","Yes, I’d love to!","person.2",15,16),
    Lesson("Au restaurant","Ask for a table","Une table pour combien ?","A table for how many?","Pour deux, merci.","For two, thanks.","fork.knife",6,7),
    Lesson("Au bureau","Plan a meeting","À quelle heure ?","At what time?","À midi.","At noon.","calendar",27,29),
    Lesson("Un appartement","Say how many rooms you need","Vous cherchez combien de pièces ?","How many rooms are you looking for?","Deux pièces.","Two rooms.","building.2",18,19)
]
struct Attempt: Codable, Identifiable {
    var id = UUID()
    let date: Date
    let scene: Int
    let kind: String
    var reply:String = ""
    var response:String?
    // Keep the original task and evidence linked even when the plan moves on.
    var taskLevel:Int?
    var relatedChecks:[UUID]?
    // Never put verbatim tutor replies or microphone data on disk.
    enum CodingKeys: String, CodingKey { case id,date,scene,kind,response,taskLevel,relatedChecks }
    var isListening: Bool {kind.hasPrefix("Listening")}
    var shortDate:String { date.formatted(.dateTime.day().month(.abbreviated)) }
}
struct DayEntry: Codable {
    var date:Date
    var actions:Set<String> = []
}
struct Agenda: Codable {
    let scene:Int
    let date:Date
    let label:String
}
struct DailyToast:Identifiable {
    let id=UUID()
    let title:String
    let detail:String
    let milestone:Bool
}
struct EchoDiscovery:Codable, Hashable, Sendable, Identifiable {
    let line:EchoLine
    let added:Date
    var id:EchoLine { line }
}

// Older records decode for continuity, but never upgrade to a wider purpose.
private struct EchoGrant: Codable, Sendable {
    static let scope = "luvani-ai-2026-12-v3"
    let scopeID: String
    let agreedAt: Date
    let receipt: UUID
    let ageConfirmed: Bool?
    let aiConsent: Bool?
    var current: Bool {
        scopeID == Self.scope && ageConfirmed == true && aiConsent == true
    }
    init?(ageConfirmed: Bool, aiConsent: Bool) {
        guard ageConfirmed && aiConsent else { return nil }
        self.ageConfirmed = ageConfirmed
        self.aiConsent = aiConsent
        scopeID = Self.scope
        agreedAt = Date()
        receipt = UUID()
    }

    // A profile restored from a backup cannot reinstate a withdrawn receipt.
    private static var key: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: "studio.luvani.together.consent",
         kSecAttrAccount as String: "device-profile"]
    }
    static func remove() { SecItemDelete(key as CFDictionary) }
    private var binding: Data { Data((scopeID + "/" + receipt.uuidString).utf8) }
    func bind() -> Bool {
        var fields = Self.key
        fields[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        fields[kSecValueData as String] = binding
        Self.remove()
        return SecItemAdd(fields as CFDictionary, nil) == errSecSuccess
    }
    func verified() -> Bool {
        var fields = Self.key
        fields[kSecReturnData as String] = true
        var result: CFTypeRef?
        return SecItemCopyMatching(fields as CFDictionary, &result) == errSecSuccess &&
            result as? Data == binding
    }
}

private struct IntroAgreement: Codable, Sendable {
    let version: String
    let date: Date
}

private struct LocalProfile:Codable, Sendable {
    var terms:IntroAgreement? = nil
    var echoGrant:EchoGrant? = nil
    let who,alias,appearance:String
    let tone,cue,goal,tutor,scene:Int
    let slow,autoplay,quiet,history,memory:Bool
    let prefs,saves:Set<Int>
    let attempts:[Attempt]
    let days:[String:DayEntry]
    let plan:Agenda?
    let play:PlayLedger
    let lastCheck:UUID?
    // Absent in the original profile. There are no photos, OCR strings, or chat drafts here.
    var photoLines:[EchoLine]?
    var discoveries:[EchoDiscovery]?
    var learning:AdaptivePlan?
    var savedVariations:Set<Int>?
}
enum Screens {
    static let tabs=["home","explore","speak","play","journey"]
    static let start=["splash","welcome","returning","signin","email","goals","names","placement","checkFrench","permissions","guide","first","firstDone","signup"]
    static let profile=["profile","edit","wardrobe","settings","routine","tutor","privacy","aiTerms"]
    static let explore=["words","explore","practise","category","review","drill","souvenir"]
    static let speak=["speak","free","scenes","prep","room","typing","transcript","help","feedback","follow","rehearsal"]
    static let play=["play","rules","r1","r2","r3","r4","r5","r6","reveal","result","tie","repair","offer","arcade","wins","scrap"]
    static let journey=["learningPlan","journey","compare","skills","stamp","receipt","plan","journal"]
    static func parent(_ key:String)->String {
        if explore.contains(key) {return "explore"}
        if speak.contains(key) {return "speak"}
        if play.contains(key) {return "play"}
        if journey.contains(key) {return "journey"}
        return "home"
    }
}
@MainActor @Observable final class Tempo {
    var inApp = false
    var gate = "splash"
    var path:[String]=[] {
        didSet {
            if !didEnter && grant != nil && (!path.contains("guide") || !path.contains("permissions")) {
                withdrawAI()
            }
        }
    }
    var stacks:[String:[String]]=[:]
    var tab="home"
    var library=0
    var timeline=0
    var route:String {
        guard inApp else {return path.last ?? gate}
        if let key=stacks[tab]?.last {return key}
        if tab=="journey" {return ["journey","compare","skills"][timeline]}
        if tab=="explore" && library==1 {return "practise"}
        return tab
    }
    var scene=0
    var who=""
    var alias=""
    var name:String {who.isEmpty ? "friend" : who}
    var buddy:String {alias.isEmpty ? "Écho" : alias}
    var prefs:Set<Int>=[]
    var tone=0
    var cue=3
    var goal=1
    var tutor=TutorRoster.defaultTutor { didSet { if oldValue != tutor { onlineVoice=false } } }
    static let tutors = TutorRoster.all.map(\.name)
    // Separate, temporary opt-in. Never migrate a general AI permission to voice.
    var onlineVoice=false
    var offersVoice: Bool {
        ProcessInfo.processInfo.environment["LUVANI_TUTOR_VOICE"]=="1" &&
        tutorPairing != nil && TutorRoster.choice(tutor) != nil
    }
    var voiceChoice:String? { onlineVoice && offersVoice ? TutorRoster.choice(tutor) : nil }
    var tutorName:String { Self.tutors[tutor] }
    var slow=false
    var autoplay=true
    var quiet=false
    var history=true {
        didSet {
            if !history {
                attempts=[]; lastCheck=nil; receiptID=nil; discoveries=[]
                learning?.resetProgress()
                drill = Listening()
                recentModels.removeAll()
                Task { @MainActor in self.rehearsals.clear() }
            }
        }
    }
    var memory=false { didSet { if oldValue && !memory { play.forget() } } }
    var appearance="system"
    var scheme: ColorScheme? {
        appearance=="dark" ? .dark : appearance=="light" ? .light : nil
    }
    var saves:Set<Int>=[]
    var savedVariations:Set<Int>=[]
    var learning:AdaptivePlan?
    var photoLines:[EchoLine]=[]
    var discoveries:[EchoDiscovery]=[]
    var savedCount:Int { saves.count + savedVariations.count + photoLines.count }
    var didEnter=false
    var signingUp=false
    private var terms: IntroAgreement?
    private var grant: EchoGrant?
    private static let receiptKey = "studio.luvani.askEchoReceipt"
    private(set) var onlineReceipt: UUID?
    private(set) var consentIssue = false
    private(set) var relayIssue = false
    var shareWithOpenAI: Bool {
        guard !writingOff, grant?.current == true, terms?.version == EchoGrant.scope else { return false }
        return didEnter || (!inApp && path.contains("permissions") && path.contains("guide"))
    }
    var acceptedOn: Date? { shareWithOpenAI ? grant?.agreedAt : nil }

    // An isolated replay never touches the stored learner or supersedes their pairing.
    // A new room always binds to the currently registered versioned permission.
    // Only the isolated launch profile is allowed to see its development pairing.
    var tutorPairing: EchoRelay? { shareWithOpenAI ? privateRelay : nil }
    var tutorReceipt: UUID? {
        guard shareWithOpenAI, let id=onlineReceipt, grant?.receipt == id, privateRelay != nil else { return nil }
        return id
    }
    private var privateRelay: EchoRelay? {
        let args = ProcessInfo.processInfo.arguments
        guard !isTest || replaying, !args.contains("-scene"), !args.contains("-sweep"), !args.contains("-deviceReview"),
              replaying == args.contains("-replay-onboarding") else { return nil }
        return EchoRelay.configured
    }
    @ObservationIgnored private var revoking = Set<UUID>()
    private var replayPending = Set<UUID>()
    private func pending(on relay: EchoRelay) -> Set<UUID> {
        if isTest { return replayPending }
        return Set((UserDefaults.standard.stringArray(forKey:relay.withdrawalKey) ?? []).compactMap(UUID.init(uuidString:)))
    }
    private func retainPending(_ values:Set<UUID>, on relay: EchoRelay) {
        if isTest { replayPending = values }
        else if values.isEmpty { UserDefaults.standard.removeObject(forKey:relay.withdrawalKey) }
        else { UserDefaults.standard.set(values.map(\.uuidString), forKey:relay.withdrawalKey) }
    }
    private func revoke(_ receipt: UUID, on relay: EchoRelay) {
        guard revoking.insert(receipt).inserted else { return }
        retainPending(pending(on:relay).union([receipt]),on:relay)
        Task {
            defer { revoking.remove(receipt) }
            for wait in [0, 1, 3] {
                if wait != 0 { try? await Task.sleep(for:.seconds(wait)) }
                if await relay.permission(receipt, version: EchoGrant.scope, allow:false) {
                    let remaining = pending(on:relay).subtracting([receipt])
                    retainPending(remaining,on:relay)
                    if grant == nil && remaining.isEmpty { relayIssue = false }
                    return
                }
            }
            if grant == nil { relayIssue = true }
        }
    }
    func retryWithdrawal() {
        guard let relay = privateRelay else { return }
        for id in pending(on:relay) { revoke(id, on:relay) }
    }
    // Reconnect only the current grant on an explicit Send. Never retry a turn
    // or send a saved draft automatically when the network recovers.
    func retryTutorConnection() {
        guard relayIssue, shareWithOpenAI, onlineReceipt == nil, let grant else {return}
        relayIssue=false
        register(grant)
    }
    private func register(_ value: EchoGrant) {
        guard let relay = privateRelay else { return }
        Task { [weak self] in
            let success = await relay.permission(value.receipt, version: value.scopeID, allow: true)
            guard let self, self.grant?.receipt == value.receipt, self.shareWithOpenAI else {
                _ = await relay.permission(value.receipt, version: value.scopeID, allow: false)
                return
            }
            self.relayIssue = !success
            if success { self.onlineReceipt = value.receipt }
        }
    }
    @discardableResult
    func agreeToPractice(ageConfirmed: Bool, aiConsent: Bool) -> Bool {
        guard !writingOff, !shareWithOpenAI,
              (inApp && didEnter && route == "aiTerms") || (!inApp && !didEnter && route == "permissions"),
              let value = EchoGrant(ageConfirmed: ageConfirmed, aiConsent: aiConsent) else { return false }
        consentIssue = false
        if !isTest {
            guard value.bind() else { consentIssue = true; return false }
            UserDefaults.standard.set(value.receipt.uuidString, forKey: Self.receiptKey)
        }
        terms = IntroAgreement(version: value.scopeID, date: value.agreedAt)
        grant = value
        if inApp { persist(flush:true) }
        else { go("guide") }
        register(value)
        return true
    }
    func withdrawAI() {
        onlineVoice=false
        let old = grant
        grant = nil
        terms = nil
        onlineReceipt = nil
        consentIssue = false
        relayIssue = false
        if !isTest {
            UserDefaults.standard.removeObject(forKey: Self.receiptKey)
            EchoGrant.remove()
        }
        if let old, let relay = privateRelay { revoke(old.receipt, on:relay) }
        if old != nil {
            recentModels.removeAll()
            learning?.clearCalibration()
            stopAudio()
            speech.reset()
            if didEnter {
                // A hidden conversation on another tab cannot survive withdrawal.
                for key in Screens.tabs {
                    if let index = stacks[key]?.firstIndex(where:{ ["room","typing","transcript","help"].contains($0) }) {
                        stacks[key]?.removeSubrange(index...)
                    }
                }
                persist(flush:true)
            } else if let index = path.firstIndex(of:"guide") {
                path.removeSubrange(index...)
            }
        }
    }
    func finishAccess(signup:Bool) {
        if !(signup && path.contains("signup") && shareWithOpenAI) { withdrawAI() }
        enter()
    }
    var play = PlayState()
    var speech = SpeakState()
    // Once, at the next practice, compare only exact copies of a recent curated
    // model. Looking up a different word never marks that practice as assisted.
    @ObservationIgnored private var recentModels: [EchoLine: ContinuousClock.Instant] = [:]
    func standalonePhrase(_ line: EchoLine) {
        let now = ContinuousClock.now
        recentModels = recentModels.filter { $0.value > now }
        recentModels[line] = now.advanced(by:.seconds(300))
    }
    let rehearsals=VoiceRehearsals()
    var category=0
    var receiptID:UUID?
    var lastCheck:UUID?
    var showSample=false
    var attempts:[Attempt]=[]
    var plan:Agenda?
    var days:[String:DayEntry]=[:]
    var today=Date()
    var toast:DailyToast?
    var suppressFollowUp=false
    var audioIssue=false
    var saveIssue=false
    var playing:Int?
    var playingTutor:Int?
    private(set) var previewingTutor=false
    @ObservationIgnored private let tutorPlayer = TempoTutorVoice()
    var drill=Listening()
    var recallTier=0
    var lastSoundLevel=0
    var lastSound=2
    var lastRead=false
    @ObservationIgnored private var player:AVAudioPlayer?
    @ObservationIgnored private var completion:Task<Void,Never>?
    let replaying:Bool
    @ObservationIgnored private var isTest=false
    @ObservationIgnored private var writingOff=false
    @ObservationIgnored private let fileWriter=TempoFileWriter()
    @ObservationIgnored private var revision=0
    private var store:URL {
        URL.applicationSupportDirectory.appending(path:"Luvani-Tempo-v1.json")
    }
    static func dateKey(_ d:Date)->String {
        let c=Calendar(identifier:.gregorian).dateComponents([.year,.month,.day],from:d)
        return String(format:"%04d-%02d-%02d",c.year!,c.month!,c.day!)
    }
    var dayKey:String {Self.dateKey(today)}
    var week:[Date] {
        var c=Calendar(identifier:.gregorian)
        c.firstWeekday=2
        let beginning=c.dateInterval(of:.weekOfYear,for:today)?.start ?? today
        return (0..<7).compactMap{c.date(byAdding:.day,value:$0,to:beginning)}
    }
    var activeCount:Int {week.filter{days[Self.dateKey($0)] != nil}.count}
    var nextLesson:Int {
        if let plan { return plan.scene }
        if let response = suggestedCheck { return fieldScene(response) }
        if let last=attempts.first(where:{!$0.isListening}) {
            if Calendar.current.dateComponents([.day],from:Calendar.current.startOfDay(for:last.date),to:Calendar.current.startOfDay(for:today)).day ?? 0 >= 2 {return last.scene}
            return suggestedAfter(last.scene)
        }
        if attempts.first?.isListening==true {return attempts.first?.scene ?? scene}
        return scene
    }
    func variation(_ i:Int)->Int { [2,6,4,5,0,3,1][i] }
    var checked:Attempt? { if !history {return nil}; return attempts.first(where:{$0.id==lastCheck}) }
    // A pin takes priority. A request for help belongs to its original scene.
    var suggestedCheck:Attempt? {
        guard plan == nil, let check=checked, check.response != nil else { return nil }
        return check
    }
    func fieldScene(_ a:Attempt)->Int { a.response=="used" ? variation(a.scene) : a.scene }
    func refreshDay(_ now:Date=Date()) {
        let changed=Self.dateKey(now) != dayKey
        today=now
        if changed {
            suppressFollowUp=false; toast=nil
            if Screens.play.contains(route) && !["arcade","rules","play","wins","scrap"].contains(route) {root("play")}
            play.newDay()
            drill.again(day:today,saved:savedScenes)
            persist()
        }
    }
    func logReply(_ value:String,kind:String) {
        // A Play rehearsal has its own scene and never fulfils a scheduled tutor task.
        guard !speech.fromPlay, !speech.local else {return}
        if plan?.scene == scene {plan=nil}
        if let last=checked, fieldScene(last)==scene { lastCheck=nil }
        guard history else {persist();return}
        let attempt=Attempt(date:Date(),scene:scene,kind:kind,reply:value,taskLevel:speech.taskLevel)
        speech.attemptID=attempt.id
        observeReply(attempt, text:value)
        attempts.insert(attempt,at:0)
        persist()
    }
    func award(_ action:String) {
        guard ["play","listen","speak","words"].contains(action) else{return}
        refreshDayIfNeeded()
        var entry=days[dayKey] ?? DayEntry(date:today)
        let first=entry.actions.isEmpty
        entry.actions.insert(action)
        days[dayKey]=entry
        persist()
        guard first else {return}
        let count=activeCount
        let special=[3,5,7].contains(count)
        let title = special ? (count==7 ? "A full week of French!" : "\(count) days this week!") : "Today counts!"
        let detail = special ? "You made time for French." : (action=="listen" ? "Three sounds complete" : action=="play" ? "Your daily match" : action=="words" ? "Three phrases reviewed" : "You tried a French reply")
        celebrate(DailyToast(title:title,detail:detail,milestone:special))
    }
    private func refreshDayIfNeeded() {if Self.dateKey(Date()) != dayKey {refreshDay()}}
    func celebrate(_ event:DailyToast) {
        toast=event
        Task { @MainActor in
            try? await Task.sleep(for:.milliseconds(2050))
            if self.toast?.id==event.id {self.toast=nil}
        }
    }
    func prepare(_ i:Int, withHint:Bool = false, level:Int? = nil) {
        scene=i
        speech.reset()
        speech.taskLevel=level ?? replyLevel
        speech.assisted=withHint
        speech.displayedModel=withHint
        go("prep")
    }
    func start(_ first:Bool=false,typing:Bool=false,offlineRehearsal:Bool=false) {
        guard (first ? (!inApp && route == "guide" && shareWithOpenAI) :
                (inApp && (shareWithOpenAI || (typing && offlineRehearsal)))) else {
            showConsent()
            return
        }
        let tier = route == "prep" ? speech.taskLevel : replyLevel
        let helped=speech.assisted && !speech.historyLogged
        let modelSeen=helped && speech.displayedModel
        speech.reset()
        for (line,until) in recentModels where until > ContinuousClock.now {
            speech.rememberModel(line)
        }
        recentModels.removeAll()
        speech.taskLevel=tier
        speech.local = offlineRehearsal
        speech.assisted=helped
        speech.displayedModel=modelSeen
        go(first ? "first" : typing ? "typing" : "room")
    }
    func showConsent() {
        guard !shareWithOpenAI else { return }
        if inApp { go("aiTerms") }
        else if let index = path.firstIndex(of:"permissions") { path = Array(path.prefix(through:index)) }
        else { path = ["permissions"] }
    }
    func go(_ key:String) {
        if Screens.tabs.contains(key) || ["practise","compare","skills"].contains(key) {root(key);return}
        if route==key {return}
        stopAudio()
        if inApp {stacks[tab,default:[]].append(key)}
        else {path.append(key)}
    }
    func root(_ key:String) {
        stopAudio()
        if ["welcome","splash","returning"].contains(key) {
            gate=key; path=[]; inApp=false;return
        }
        let next=Screens.parent(key)
        if next=="journey" { timeline=["journey","compare","skills"].firstIndex(of:key) ?? 0 }
        if next=="explore" { library=key=="practise" ? 1 : 0 }
        if tab != next {stacks[tab]=[]}
        tab=next
        stacks[tab]=Screens.tabs.contains(key) || ["practise","compare","skills"].contains(key) ? [] : [key]
        if !inApp {didEnter=true;inApp=true}
        persist()
    }
    func replace(_ key:String) {
        stopAudio()
        if ["welcome","returning","splash"].contains(key) || Screens.tabs.contains(key) {root(key);return}
        if inApp {
            var s=stacks[tab] ?? []
            if !s.isEmpty {s.removeLast()}
            s.append(key);stacks[tab]=s
        } else if !path.isEmpty {path[path.count-1]=key}
        else {gate=key}
    }
    func back() {
        stopAudio()
        if inApp {if stacks[tab]?.isEmpty==false {stacks[tab]?.removeLast()}}
        else if !path.isEmpty {path.removeLast()}
        else {gate="welcome"}
    }
    func enter() {speech.reset();didEnter=true;path=[];stacks=[:];root("home")}
    func reset() {
        withdrawAI()
        stopAudio()
        revision &+= 1
        fileWriter.finish()
        if !isTest && FileManager.default.fileExists(atPath:store.path) {
            do {try FileManager.default.removeItem(at:store)}
            catch {saveIssue=true;return}
        }
        who="";alias="";scene=0;prefs=[];didEnter=false;signingUp=false
        tone=0;goal=1;cue=3;tutor=TutorRoster.defaultTutor;slow=false;quiet=false;autoplay=true
        recentModels.removeAll()
        learning=nil;savedVariations=[];saves=[];photoLines=[];discoveries=[];attempts=[];days=[:];plan=nil;history=true;memory=false
        lastCheck=nil;receiptID=nil;toast=nil;suppressFollowUp=false;showSample=false
        play=PlayState();speech=SpeakState();drill=Listening()
        Task { @MainActor in self.rehearsals.clear() }
        stacks=[:];timeline=0;library=0;tab="home";writingOff=false
        root("welcome")
    }
    func signOut(){reset()}
    func listen(_ clip:Int, preview:Int? = nil) {
        let speaker = preview ?? tutor
        guard TutorRoster.all.indices.contains(speaker) else {return}
        let profile=TutorRoster.all[speaker]
        let replaying = playing == clip && playingTutor == speaker
        stopAudio()
        if replaying {return}
        previewingTutor = preview != nil
        if preview != nil, let name=profile.handle {
            guard let url=Bundle.main.url(forResource:name,withExtension:"m4a",subdirectory:"Audio/Voices")
            else {previewingTutor=false; audioIssue=true; return}
            playRecording(url,clip:clip,speaker:speaker)
            return
        }
        if let sample = FrenchCourse.sample(clip) {
            // No bundled audio exists for expanded replies. Never play the
            // beginner clip against a different visible sentence.
            if tutorPlayer.play(sample.reply,tutor:profile.device,slow:slow,finished:{ [weak self] in
                self?.playing=nil; self?.playingTutor=nil; self?.previewingTutor=false
            }) {
                playing=clip; playingTutor=speaker
            } else { audioIssue=true }
            return
        }
        if profile.handle == nil, let lesson=lessons.first(where:{ $0.promptClip == clip }),
           tutorPlayer.play(lesson.question, tutor:speaker, slow:slow, finished: { [weak self] in
               self?.playing=nil
               self?.playingTutor=nil
               self?.previewingTutor=false
           }) {
            playing = clip
            playingTutor = speaker
            return
        }
        guard let url=Bundle.main.url(forResource:"prompt\(clip)",withExtension:"mp3",subdirectory:"Audio") else {audioIssue=true;return}
        playRecording(url,clip:clip,speaker:speaker)
    }
    private func playRecording(_ url:URL, clip:Int, speaker:Int) {
        do {
            let p=try AVAudioPlayer(contentsOf:url)
            let audio=AVAudioSession.sharedInstance()
            try audio.setCategory(.playback,mode:.spokenAudio,options:.duckOthers)
            try audio.setActive(true)
            p.enableRate=slow
            if slow {p.rate=0.82}
            player=p;playing=clip;playingTutor=speaker
            guard p.play() else {stopAudio();audioIssue=true;return}
            completion=Task { @MainActor [weak self] in
                while !Task.isCancelled && p.isPlaying {try? await Task.sleep(for:.milliseconds(55))}
                if !Task.isCancelled && self?.player===p {self?.stopAudio()}
            }
        } catch {stopAudio();audioIssue=true}
    }
    func stopAudio() {
        tutorPlayer.stop()
        previewingTutor=false
        playingTutor=nil
        completion?.cancel();completion=nil
        if player != nil {
            player?.stop();player=nil
            try? AVAudioSession.sharedInstance().setActive(false,options:.notifyOthersOnDeactivation)
        }
        playing=nil
    }
    func persist(flush:Bool=false) {
        guard didEnter && !isTest && !writingOff else {return}
        let record=LocalProfile(terms:terms,echoGrant:grant,who:who,alias:alias,appearance:appearance,tone:tone,cue:cue,goal:goal,tutor:tutor,scene:scene,slow:slow,autoplay:autoplay,quiet:quiet,history:history,memory:memory,prefs:prefs,saves:saves,attempts:history ? attempts : [],days:days,plan:plan,play:play.snapshot,lastCheck:history ? lastCheck : nil,photoLines:photoLines,discoveries:history ? discoveries : [],learning:learning,savedVariations:savedVariations)
        revision &+= 1
        let pending=revision
        fileWriter.enqueue(record,at:store) { [weak self] in
            if let self, self.revision==pending { self.saveIssue=true }
        }
        if flush { fileWriter.finish() }
    }
    init(replaying:Bool = false) {
        self.replaying = replaying
        // A rehearsal never opens the learner store or its permission receipt.
        // Use the same write, reset and revocation guards as an isolated fixture.
        if replaying { isTest = true; return }
        #if targetEnvironment(simulator) || TEMPO_QA
        let args=ProcessInfo.processInfo.arguments
        if let i=args.firstIndex(of:"-scene"),args.indices.contains(i+1) {
            isTest=true
            seed(args[i+1],dark:args.contains("-darkMode"))
            return
        }
        #endif
        guard FileManager.default.fileExists(atPath:store.path) else{return}
        do {
            let saved=try JSONDecoder().decode(LocalProfile.self,from:Data(contentsOf:store))
            if let previous = saved.echoGrant, previous.current, saved.terms?.version == EchoGrant.scope,
               UserDefaults.standard.string(forKey:Self.receiptKey) == previous.receipt.uuidString,
               previous.verified() {
                terms = saved.terms
                grant = previous
            }
            who=saved.who;alias=saved.alias;appearance=saved.appearance
            scene=saved.scene;prefs=saved.prefs;saves=saved.saves;plan=saved.plan
            photoLines=saved.photoLines ?? []
            learning=saved.learning
            if grant == nil { learning?.clearCalibration() }
            savedVariations=(saved.savedVariations ?? []).filter { FrenchCourse.sample($0) != nil }
            history=saved.history;memory=saved.memory
            if history {
                var seen = Set<EchoLine>()
                discoveries = (saved.discoveries ?? []).filter { photoLines.contains($0.line) && seen.insert($0.line).inserted }
            }
            days=saved.days;attempts=history ? saved.attempts : [];lastCheck=history ? saved.lastCheck : nil
            cue=saved.cue;tutor=Self.tutors.indices.contains(saved.tutor) ? saved.tutor : TutorRoster.defaultTutor;goal=saved.goal;tone=saved.tone;quiet=saved.quiet
            autoplay=saved.autoplay;slow=saved.slow;play=PlayState(saved:saved.play)
            play.newDay(); didEnter=true
            if let grant { register(grant) }
            if !days.isEmpty {drill.again(day:today,saved:savedScenes)}
        } catch {writingOff=true;saveIssue=true}
    }
    #if targetEnvironment(simulator) || TEMPO_QA
    func seed(_ key:String,dark:Bool=false) {
        isTest=true
        reset()
        appearance=dark ? "dark" : "light"
        if ["dayCue","weekCue"].contains(key) {
            root("souvenir")
            let big=key=="weekCue"
            toast=DailyToast(title:big ? "Three days this week!" : "Today counts!",detail:"Three sounds complete",milestone:big)
            return
        }
        if key=="new" {gate="splash";return}
        if key=="historyOff" {
            history=false
            root("journey")
            return
        }
        if key=="quietWelcome" {
            quiet=true
            gate="welcome"
            return
        }
        who="Camille";alias="";saves=[1,3,4];autoplay=false
        for i in [-4,-2] {
            let d=Calendar.current.date(byAdding:.day,value:i,to:today)!
            attempts.insert(Attempt(date:d,scene:0,kind:i == -4 ? "Typed with a hint" : "Typed reply",reply:lessons[0].answer),at:0)
            days[Self.dateKey(d)] = DayEntry(date:d,actions:["speak"])
        }
        receiptID=attempts.first?.id
        if key=="planWithCheck", let id=receiptID {
            respond(to:id,with:"help")
            planTomorrow(5)
            root("home")
            return
        }
        if key=="recall" {scene=0}
        if key=="demoTravel" { gate="welcome";path=["goals"];scene=1;prefs=[1,5];return }
        if key=="demoGuide" { gate="welcome";path=["goals","names","permissions"];agreeToPractice(ageConfirmed:true,aiConsent:true);scene=1;prefs=[1,5];return }
        if key=="demoRecap" {
            gate="welcome";path=["firstDone"];scene=1;prefs=[1,5]
            speech.draft="À Nantes, merci."
            _=speech.submit(example:lessons[1].answer)
            logReply(speech.sent,kind:speech.source)
            days=[:];award("speak")
            return
        }
        if key == "planResult" {
            var round=PlacementRound(seed:16)
            while let q=round.question {round.answer(id:q.id,choice:q.correctIndex)}
            learning=round.result;scene=1;prefs=[1]
            gate="welcome"; path=["goals","placement","planResult"];return
        }
        if ["learningPlan","words","planHome","planSpeak","planRoom","planSkills"].contains(key) {
            var round=PlacementRound(seed:16)
            while let q=round.question { round.answer(id:q.id,choice:q.correctIndex) }
            attempts=[]; days=[:]; receiptID=nil
            learning=round.result; scene=1; prefs=[1,3]; speech.taskLevel=replyLevel
            if key.hasPrefix("plan") {
                grant=EchoGrant(ageConfirmed:true,aiConsent:true)
                terms=IntroAgreement(version:EchoGrant.scope,date:Date())
                root(["planHome":"home","planSpeak":"speak","planRoom":"room","planSkills":"skills"][key]!)
                return
            }
        }
        if Screens.start.contains(key) {
            if key=="returning" { didEnter=true;gate=key }
            else if ["splash","welcome"].contains(key) {gate=key}
            else if ["guide","first","firstDone","signup"].contains(key) {
                gate="welcome";path=["goals","placement","permissions"]
                agreeToPractice(ageConfirmed:true,aiConsent:true)
                if key == "signup" {signingUp=true;path.append("firstDone")}
                if key != "guide" {path.append(key)}
            }
            else {gate="welcome";path=[key]}
        } else {
            if Screens.play.contains(key) {play.seed(key)}
            root(key)
            // Existing, explicitly authorised local demo routes. No relay for fixtures.
            if !["aiTerms","settings","privacy","profile"].contains(key) {
                grant = EchoGrant(ageConfirmed:true,aiConsent:true)
                terms = IntroAgreement(version:EchoGrant.scope,date:Date())
            }
        }
    }
    #endif
}


// A choice pays off immediately, then stays useful when choosing the next scene.
// Only scene IDs are used. The principle applies equally to saved and guest profiles.
extension Lesson {
    var insight:String {
        if let sample = FrenchCourse.sample(answerClip) {return sample.tip}
        switch icon {
        case "tram": return "Use à before the city you’re going to. Try swapping Nantes for Paris."
        case "basket": return "A single item and merci can be a complete order."
        case "person.2": return "Avec plaisir means “gladly”. It works for another invitation, too."
        case "fork.knife": return "Pour deux means “for two”. For three, say pour trois."
        case "calendar": return "À midi means “at noon”. À also works with a time like deux heures."
        case "building.2": return "Deux pièces means two rooms. For a larger flat, try trois pièces."
        default: return "Keep s’il vous plaît and swap un café for un thé to order tea."
        }
    }
    var takeaway:String {
        if let sample = FrenchCourse.sample(answerClip) {return sample.focus}
        switch icon {
        case "tram": return "À Nantes"
        case "basket": return "Un croissant"
        case "person.2": return "Avec plaisir"
        case "fork.knife": return "Pour deux"
        case "calendar": return "À midi"
        case "building.2": return "Deux pièces"
        default: return "S’il vous plaît"
        }
    }
}

extension Tempo {
    func suggestedAfter(_ value:Int) -> Int {
        let unanswered = prefs.subtracting(conversations.map(\.scene))
            .filter{lessons.indices.contains($0) && $0 != value}.sorted()
        return unanswered.first ?? variation(value)
    }

    var followUp:Attempt? {
        guard history, !suppressFollowUp, checked == nil, plan == nil,
              days[dayKey] == nil, let last = conversations.first,
              last.response == nil, last.kind != "Guided reply",
              let distance = Calendar.current.dateComponents([.day],from:Calendar.current.startOfDay(for:last.date),
                to:Calendar.current.startOfDay(for:today)).day, (1...7).contains(distance)
        else {return nil}
        return last
    }

    func respond(to id:UUID, with answer:String) {
        guard history, let index=attempts.firstIndex(where:{$0.id==id && !$0.isListening}),
              ["used","again","help","clear"].contains(answer) else{return}
        attempts[index].response = answer == "clear" ? nil : answer
        if answer != "clear" {lastCheck=id}
        else if lastCheck==id {lastCheck=nil}
        persist()
    }
    func planTomorrow(_ index:Int) {
        guard lessons.indices.contains(index),
              let d=Calendar.current.date(byAdding:.day,value:1,to:today) else{return}
        let hours = [9,13,19]
        guard hours.indices.contains(cue) else {
            plan=Agenda(scene:index,date:Calendar.current.startOfDay(for:d),
                        label:d.formatted(.dateTime.weekday(.abbreviated).month().day()))
            persist()
            return
        }
        let hour=hours[cue]
        let date=Calendar.current.date(bySettingHour:hour,minute:0,second:0,of:d) ?? d
        plan=Agenda(scene:index,date:date,label:date.formatted(.dateTime.weekday(.abbreviated).month().day().hour().minute()))
        persist()
    }
}
