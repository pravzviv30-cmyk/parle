import SwiftUI
import RiveRuntime
import OSLog

/// Only the small, immutable vector files are shared. Each performance has its own
/// artboard, clock and state machine so a second screen never inherits a spent cue.
@MainActor enum TempoMotion {
    enum Cue: String, CaseIterable {
        case note = "TempoNote", day = "TempoDay", week = "TempoWeek"
    }
    static let worker = Task { try await Worker() }
    private static var files = [Cue:RiveRuntime.File]()
    static func make(_ cue: Cue) async throws -> Rive {
        let file: RiveRuntime.File
        if let known = files[cue] { file = known }
        else {
            let source = try await worker.value
            file = try await RiveRuntime.File(source: .local(cue.rawValue, .main), worker: source)
            files[cue] = file
        }
        let art = try await file.createArtboard()
        let machine = try await art.createStateMachine("Celebrate")
        return try await Rive(file: file, artboard: art, stateMachine: machine)
    }
}

/// Combines scroll clipping with SwiftUI appearance for pals inside and outside a scroll view.
struct TempoMotionVisibility: ViewModifier {
    @Binding var visible: Bool
    @State private var appeared = false
    @State private var inViewport = true

    func body(content: Content) -> some View {
        content
            .onGeometryChange(for: Bool.self) { proxy in
                guard let bounds = proxy.bounds(of: .scrollView) else { return true }
                let viewport = CGRect(origin: .zero, size: bounds.size)
                return !proxy.frame(in: .scrollView).intersection(viewport).isEmpty
            } action: { inViewport = $0 }
            .onAppear { appeared = true }
            .onDisappear { appeared = false; visible = false }
            .onChange(of: appeared && inViewport, initial: true) { _, next in visible = next }
    }
}

struct TempoFlourish: View {
    let cue: TempoMotion.Cue
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.tempoQuiet) private var muted
    @Environment(\.scenePhase) private var phase
    @State private var scene: Rive?
    @State private var visible = false
    @State private var consumed = false
    private var allowed: Bool { !muted && !reduced && phase == .active }
    private var canPlay: Bool { visible && allowed }
    var body: some View {
        ZStack {
            if let scene, canPlay {
                RiveUIViewRepresentable(rive: scene)
            } else { SwiftUI.Color.clear }
        }
        .allowsHitTesting(false).accessibilityHidden(true)
        .modifier(TempoMotionVisibility(visible: $visible))
        .onChange(of: allowed, initial: true) { _, enabled in
            if !enabled { consumed = true }
        }
        .task(id: canPlay) {
            guard canPlay, !consumed else { return }
            consumed = true
            do {
                let model = try await TempoMotion.make(cue)
                try Task.checkCancellation()
                scene = model
                try await Task.sleep(for: .milliseconds(cue == .week ? 1450 : cue == .day ? 1080 : 720))
                scene = nil
            } catch is CancellationError {
                scene = nil
            } catch {
                // The reward, text and pal are native. They still work offline if an asset fails.
                scene = nil
                Logger(subsystem: "studio.luvani.together", category: "Motion").error("Decorative motion unavailable: \(error.localizedDescription,privacy:.public)")
            }
        }
    }
}

/// Light acknowledgement for a deliberate choice. A view appearing with a
/// preselected answer (restored settings or Back) never plays the animation.
struct ChosenScene: View {
    let title:String
    let detail:String
    let size:CGFloat
    let compact:Bool
    @Environment(\.dynamicTypeSize) private var type
    @Environment(Tempo.self) private var app
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.tempoQuiet) private var quiet
    @State private var cue:UUID?
    var body: some View {
        let side = compact && type <= .xLarge
        let layout = side ? AnyLayout(HStackLayout(spacing:14)):AnyLayout(VStackLayout(spacing:6))
        layout {
            Pal(0,app.prefs.isEmpty ? "curious":"choose",size)
                .background {
                    if let cue, !quiet, !reduced {
                        TempoFlourish(cue:.note).id(cue).frame(width:size*2.5,height:size)
                    }
                }
            VStack(alignment:side ? .leading:.center,spacing:4) {
                Text(title).font(side ? .title3.bold():.title.bold())
                    .fixedSize(horizontal:false,vertical:true).accessibilityAddTraits(.isHeader)
                DetailNote(detail)
            }
        }.multilineTextAlignment(side ? .leading:.center).frame(maxWidth:.infinity,alignment:side ? .leading:.center)
        .accessibilityElement(children:.combine)
        .onChange(of:app.prefs) { old, new in
            if !new.isSubset(of:old) { cue=UUID() }
        }
    }
}

// MARK: - Pal vector score
// Key times are in seconds, displacements in Écho's original 112-point space.
private struct PalCurve {
    let keys: [(time: Double, value: Double)]
    init(_ keys: [(Double, Double)]) { self.keys = keys }

    func value(_ t: Double) -> Double {
        guard t > keys[0].time else { return keys[0].value }
        for i in 1..<keys.count where t < keys[i].time {
            let a = keys[i - 1], b = keys[i]
            // Cubic Bézier with horizontal handles at one and two thirds.
            return a.value + (b.value - a.value) * Self.ease((t - a.time) / (b.time - a.time))
        }
        return keys[keys.count - 1].value
    }

    static func ease(_ fraction: Double) -> Double {
        let t = min(1, max(0, fraction))
        return t * t * (3 - 2 * t)
    }
}

// A quick change of speaker reverses the fade at its current value. The
// underlying gaze, blink and body clocks continue while a phrase is playing.
struct PalSpeech {
    private(set) var onset = 0.0
    private var opening = 0.0
    private var from = 0.0
    private var target = 0.0

    mutating func set(_ playing: Bool, at t: Double) {
        let next = playing ? 1.0 : 0.0
        guard target != next else { return }
        from = gain(t)
        if playing, from == 0 { onset = t }
        opening = t
        target = next
    }

    func gain(_ t: Double) -> Double {
        from + (target - from) * PalCurve.ease((t - opening) / (target == 0 ? 0.18 : 0.12))
    }
}

struct PalPose {
    var y = 0.0, tilt = 0.0, squeeze = 0.0
    var gaze = 0.0, elevation = 0.0, aperture = 1.0
    var bands = SIMD3<Double>.zero
    var smile = 0.0
    var wink = false

    static let settleAfter = 0.64

    // Each window contains one blink. Vary its position by role and window so
    // the cast does not blink in unison or repeat a short, recognisable loop.
    private static let blinkWindow = 4.3
    private static let blink = PalCurve([(0,1), (0.080,0.14), (0.105,0.14), (0.23,1)])
    private static let phrase = PalCurve([(0,0), (0.14,1), (0.32,-0.24), (0.5,0.63), (0.68,0),
                                         (0.88,0), (1.03,0.78), (1.2,-0.15), (1.44,0.91), (1.68,0)])
    private static let nod = PalCurve([(0,0), (0.17,1), (0.51,0)])
    private static let lift = PalCurve([(0,0), (0.10,-0.18), (0.28,1), (0.58,0)])

    private static func blinkAperture(role: Int, seconds: Double) -> Double {
        let window = UInt64(seconds / blinkWindow)
        let seed = (window &* 3 &+ UInt64(role + 1)) &* 0x9E3779B97F4A7C15
        let fraction = Double((seed ^ (seed >> 29)) & 0xFF) / 255
        let onset = 0.9 + Double(role) * 0.72 + fraction * 1.35
        return blink.value(seconds.truncatingRemainder(dividingBy: blinkWindow) - onset)
    }

    static func isStatic(_ mood: String) -> Bool {
        mood == "archive" || mood == "sleep"
    }

    static func settles(_ mood: String) -> Bool {
        switch mood {
        case "choose", "yay", "proud", "nod", "care", "welcomeBack", "revisit", "milestone": return true
        default: return false
        }
    }

    static func sample(_ mood: String, role: Int, seconds: Double, speech: PalSpeech = .init(),
                       still: Bool = false, sway: Bool = true) -> Self {
        let t = max(0, seconds)
        let local = max(0, t - Double(role) * 0.025)
        let idle = !still && !settles(mood) && !isStatic(mood)
        // Offset the idle wave without a positional jump at the start.
        let wave = idle && sway ? sin(t * (0.92 + Double(role) * 0.17)) : 0
        let nod = still ? 0 : Self.nod.value(local)
        let lift = still ? 0 : Self.lift.value(local)
        var p = PalPose()
        if idle { p.aperture = blinkAperture(role: role, seconds: t) }
        var amplitude = 0.0
        switch mood {
        case "archive":
            break
        case "listen":
            p.tilt = -4
        case "sleep":
            p.tilt = 6; p.elevation = 7
        case "chat", "chatTalk":
            amplitude = idle ? 2.45 * speech.gain(t) : 0
        case "talk":
            amplitude = idle ? 4.0 : 0
        case "think":
            p.elevation = -2.2
        case "hello":
            p.tilt = -4 + 1.2 * wave; p.y = -1.0 * wave
        case "curious":
            p.tilt = 8 + 1.0 * wave; p.elevation = -2; p.gaze = 1
            p.y = -0.9 * wave
        case "wink":
            p.tilt = -7 + 1.0 * wave; p.wink = true; p.y = -0.9 * wave
        case "welcomeBack":
            p.tilt = -3 - 2.0 * lift; p.y = -1.8 * lift
        case "revisit":
            p.tilt = -4 + 1.8 * nod; p.y = 2.5 * nod; p.smile = 8
        case "milestone", "proud", "yay":
            let big = mood != "proud"
            p.tilt = -4 + (big ? 2.5 : 1.7) * lift
            p.y = (big ? -4.2 : -2.8) * lift
            p.squeeze = -0.025 * lift
            p.smile = big ? 10 : 8
        case "choose":
            p.tilt = 2.8 * nod; p.y = 1.8 * nod
        case "care":
            p.tilt = -6 + 1.4 * nod; p.y = 1.1 * nod
        case "nod":
            p.y = 2.7 * nod
        default:
            p.tilt = 1.1 * wave; p.y = -1.2 * wave
        }
        if amplitude > 0 {
            for i in 0..<3 {
                let beat = max(0, t - speech.onset - Double(i) * 0.078).truncatingRemainder(dividingBy: 1.68)
                p.bands[i] = amplitude * phrase.value(beat)
            }
        }
        return p
    }
}
// End of Pal vector score
