import SwiftUI
#if TEMPO_QA
import AVFoundation
import CoreHaptics
import Speech
#endif

private struct ReplayKey: EnvironmentKey {
    static let defaultValue: @MainActor () -> Void = {}
}
extension EnvironmentValues {
    var toggleOnboardingReplay: @MainActor () -> Void {
        get { self[ReplayKey.self] }
        set { self[ReplayKey.self] = newValue }
    }
}

@main struct LuvaniApp: App {
    @State private var app=Tempo(replaying: ProcessInfo.processInfo.arguments.contains("-replay-onboarding"))
    @State private var parked:Tempo?
    @Environment(\.scenePhase) private var phase
    var body:some Scene {
        WindowGroup {
            TempoRoot()
                .id(ObjectIdentifier(app))
                .environment(app)
                .environment(\.toggleOnboardingReplay, switchProfile)
                .environment(\.tempoQuiet,app.quiet || app.tone==2)
                .preferredColorScheme(app.scheme)
                .tint(Color.tempoAccent)
                .onChange(of:phase){ _,new in
                    if new == .active { app.refreshDay(); app.retryWithdrawal() }
                    if new == .background { app.stopAudio();app.persist(flush:true) }
                }
                .onReceive(NotificationCenter.default.publisher(for:.NSCalendarDayChanged)) { _ in app.refreshDay() }
                .onReceive(NotificationCenter.default.publisher(for:UIApplication.significantTimeChangeNotification)) { _ in app.refreshDay() }
        }
    }

    @MainActor private func switchProfile() {
        app.stopAudio()
        if app.replaying {
            app.withdrawAI()
            let original = parked ?? Tempo()
            parked = nil
            app = original
            original.refreshDay()
        } else {
            app.persist(flush:true)
            parked=app
            app=Tempo(replaying:true)
        }
    }
}
private struct TempoRoot:View {
    @Environment(Tempo.self) private var app
    @Environment(\.toggleOnboardingReplay) private var exitReplay
    @Environment(\.accessibilityReduceMotion) private var reduced
    @State private var cycle=0
    #if TEMPO_QA
    @Environment(\.dynamicTypeSize) private var deviceType
    @State private var checkXL=false
    #endif
    var body:some View {
        @Bindable var app=app
        ZStack(alignment:.top) {
            Color.tempoPaper.ignoresSafeArea()
            Group {
                if app.inApp { MainTabs() }
                else {
                    NavigationStack(path:$app.path) {
                        RouteView(key:app.gate,root:true)
                            .navigationDestination(for:String.self) { key in RouteView(key:key,root:false) }
                    }
                }
            }.id(cycle)
            #if TEMPO_QA
            .environment(\.dynamicTypeSize,checkXL ? .accessibility2:deviceType)
            #endif
        }
        .safeAreaInset(edge:.top,spacing:0) {
            if app.replaying && app.route == "welcome" {
                Button("Return to my progress") { exitReplay() }
                    .font(.subheadline.weight(.semibold)).frame(minHeight:44)
                    .accessibilityIdentifier("replay.exit")
                    .accessibilityHint("This onboarding run is temporary. Your saved profile stays separate.")
            }
        }
        .task {
            // Prepare the first reaction during the non-interactive opening.
            guard !reduced,!app.quiet,app.tone != 2 else{return}
            _ = try? await TempoMotion.make(.note)
        }
        .sensoryFeedback(.success,trigger:app.toast?.id){_,new in new != nil && !app.quiet && app.tone != 2}
        .alert("Audio unavailable", isPresented:$app.audioIssue) {Button("OK") {}}
            message:{Text("You can read the French or try playing the phrase again.")}
        .alert("Your practice couldn’t be saved", isPresented:$app.saveIssue) {Button("OK") {}}
            message:{Text("Check device storage and reopen Luvani before starting a new session.")}
        #if targetEnvironment(simulator) || TEMPO_QA
        .task { await runAudit() }
        #endif
    }
    #if targetEnvironment(simulator) || TEMPO_QA
    // Test-only, isolated profile. Capture the actual native iOS window after route transitions finish.
    @MainActor private func runAudit() async {
        let args=ProcessInfo.processInfo.arguments
        guard let i=args.firstIndex(of:"-sweep"), args.indices.contains(i+1), args.contains("-scene") else{return}
        #if TEMPO_QA
        if args.contains("-deviceReview") { await hardwareReview(); return }
        #endif
        let dir=URL.documentsDirectory.appending(path:"audit")
        try? FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
        for item in args[i+1].split(separator:",") {
            guard !Task.isCancelled else{return}
            let key=String(item)
            app.seed(key,dark:args.contains("-darkMode"))
            cycle+=1
            try? await Task.sleep(for:.milliseconds(key=="splash" ? 480 : key=="typing" ? 1250 : 865))
            guard let window=(UIApplication.shared.connectedScenes.first as? UIWindowScene)?.windows.first(where:{$0.isKeyWindow}) else {continue}
            let format=UIGraphicsImageRendererFormat()
            format.scale=1.5
            format.opaque=true
            let image=UIGraphicsImageRenderer(bounds:window.bounds,format:format).image { _ in
                window.drawHierarchy(in:window.bounds,afterScreenUpdates:true)
            }
            try? image.pngData()?.write(to:dir.appending(path:key+".png"),options:.atomic)
        }
        try? Data("ready".utf8).write(to:dir.appending(path:"ready"))
    }
    #endif
}
private struct MainTabs:View {
    @Environment(Tempo.self) private var app
    private let labels=["Today","Explore","Speak","Play","Journey"]
    private let symbols=["house","safari","waveform","gamecontroller","point.topleft.down.to.point.bottomright.curvepath"]
    var body:some View {
        // Only the five landing pages live in the tab view. A pushed screen takes
        // the full stack, including during keyboard and interactive back gestures.
        NavigationStack(path:Binding(get:{app.stacks[app.tab] ?? []},set:{app.stacks[app.tab]=$0})) {
            TabView(selection:Binding(get:{app.tab},set:{ next in
                if next==app.tab { app.stacks[next]=[] }
                else {app.stopAudio();app.tab=next}
            })) {
                ForEach(Screens.tabs.indices,id:\.self) { i in
                    let key=Screens.tabs[i]
                    RouteView(key:key,root:true)
                        .tabItem { Label(labels[i],systemImage:symbols[i]) }.tag(key)
                }
            }
            .toolbar(.hidden,for:.navigationBar)
            .navigationDestination(for:String.self) { route in RouteView(key:route,root:false) }
        }
    }
}
private struct RouteView:View {
    let key:String
    let root:Bool
    @ViewBuilder var page:some View {
        if ["placement","checkFrench","planResult","words","learningPlan"].contains(key) { PlanPage(route:key) }
        else if Screens.speak.contains(key) || ["first","firstDone"].contains(key) {SpeakPage(route:key)}
        else if Screens.start.contains(key) || Screens.profile.contains(key) {WelcomePage(route:key)}
        else if Screens.play.contains(key) {PlayPage(route:key)}
        else if key=="recall" || Screens.journey.contains(key) {JourneyPage(route:key)}
        else {PracticePage(route:key)}
    }
    var body:some View {
        page
            .navigationBarTitleDisplayMode(.inline)
            .toolbar(root ? .hidden : .automatic,for:.navigationBar)
            .background(Color.tempoPaper.ignoresSafeArea())
    }
}


#if TEMPO_QA
// Compiled only by the local instrumented scheme. -scene isolates the model
// before loading any preferences, and disables all profile writes.
extension TempoRoot {
    @MainActor fileprivate func hardwareReview() async {
        guard ProcessInfo.processInfo.arguments.contains("-scene") else {return}
        let folder=URL.cachesDirectory.appending(path:"tempo-check")
        try? FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
        var notes=["iOS \(UIDevice.current.systemVersion)",
            "Haptics supported \(CHHapticEngine.capabilitiesForHardware().supportsHaptics)",
            "VoiceOver active \(UIAccessibility.isVoiceOverRunning)",
            "Reduce Motion \(UIAccessibility.isReduceMotionEnabled)",
            "Voice permission status \(AVAudioApplication.shared.recordPermission.rawValue)",
            "Speech status \(SFSpeechRecognizer.authorizationStatus().rawValue)",
            "French recognition available \(SFSpeechRecognizer(locale:Locale(identifier:"fr-FR"))?.isAvailable == true)",
            "French on device \(SFSpeechRecognizer(locale:Locale(identifier:"fr-FR"))?.supportsOnDeviceRecognition == true)"]
        for cue in TempoMotion.Cue.allCases {
            do {_ = try await TempoMotion.make(cue);notes.append(cue.rawValue+" ready")}
            catch {notes.append(cue.rawValue+" failed "+error.localizedDescription)}
        }
        let files=Set(lessons.flatMap{[$0.promptClip,$0.answerClip]})
        let valid=files.filter{key in
            guard let url=Bundle.main.url(forResource:"prompt\(key)",withExtension:"mp3",subdirectory:"Audio") else{return false}
            return ((try? AVAudioPlayer(contentsOf:url).duration) ?? 0)>0
        }
        notes.append("Decodable audio \(valid.count)/\(files.count)")
        func writeNotes(){
            try? notes.joined(separator:"\n").write(to:folder.appending(path:"report.txt"),atomically:true,encoding:.utf8)
        }
        writeNotes()
        for item in ["welcome","demoTravel","demoGuide","typing","demoRecap","home","practise","room","play","weekCue","journey","settings","xl-goals","xl-demoRecap"] {
            guard !Task.isCancelled else {return}
            if UIApplication.shared.applicationState != .active {
                try? await Task.sleep(for:.milliseconds(600))
                if UIApplication.shared.applicationState != .active {notes.append("Interrupted");writeNotes();return}
            }
            checkXL=item.hasPrefix("xl-")
            let key=checkXL ? String(item.dropFirst(3)):item
            let dark=["demoGuide","typing","home","weekCue","play","settings","xl-demoRecap"].contains(item)
            app.seed(key,dark:dark)
            cycle+=1
            try? await Task.sleep(for:.milliseconds(item=="typing" ? 1400:item=="weekCue" ? 620:750))
            guard let win=(UIApplication.shared.connectedScenes.first as? UIWindowScene)?.windows.first(where:{$0.isKeyWindow}) else{
                notes.append("No window for "+item);writeNotes();return
            }
            let rect=win.bounds
            if item=="welcome" {notes.append("Window \(rect.width) x \(rect.height), scale \(win.traitCollection.displayScale), safe areas \(win.safeAreaInsets)")}
            let format=UIGraphicsImageRendererFormat()
            format.scale=1.5
            format.opaque=true
            var rendered=false
            let frame=UIGraphicsImageRenderer(bounds:rect,format:format).image{ _ in
                rendered=win.drawHierarchy(in:rect,afterScreenUpdates:true)
            }
            try? frame.pngData()?.write(to:folder.appending(path:item+".png"),options:.atomic)
            notes.append("\(item) · \(dark ? "dark":"light") · rendered \(rendered)")
            if item=="demoGuide" {
                app.listen(lessons[app.scene].promptClip)
                try? await Task.sleep(for:.milliseconds(150))
                notes.append("Recorded question playing \(app.playing != nil && !app.audioIssue)")
                try? await Task.sleep(for:.milliseconds(1700))
                app.stopAudio()
                notes.append("Audio stopped \(app.playing==nil)")
            }
            if item=="weekCue" {
                try? await Task.sleep(for:.milliseconds(1000))
            }
            writeNotes()
        }
        notes.append("Complete")
        writeNotes()
        checkXL=false
        app.seed("new")
        cycle+=1
    }
}
#endif
