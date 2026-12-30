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

struct TempoFlourish: View {
    let cue: TempoMotion.Cue
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.tempoQuiet) private var muted
    @Environment(\.scenePhase) private var phase
    @State private var scene: Rive?
    var body: some View {
        ZStack {
            if let scene, !muted, !reduced, phase == .active {
                RiveUIViewRepresentable(rive: scene)
            } else { SwiftUI.Color.clear }
        }
        .allowsHitTesting(false).accessibilityHidden(true)
        .task(id: cue) {
            guard !reduced, !muted, phase == .active else { return }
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
        .onChange(of: phase) { _, next in if next != .active { scene = nil } }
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
                .id(cue)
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
// Motion.html samples these same functions so there is only one set of curves.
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
    var x = 0.0, y = 0.0, tilt = 0.0, squeeze = 0.0
    var gaze = 0.0, elevation = 0.0, aperture = 1.0
    var bands = SIMD3<Double>.zero
    var smile = 0.0
    var wink = false

    static let period = 8.4

    // The eyes land before the body. Unequal holds and an independent vertical
    // path keep the return leg from tracing the outward path backwards.
    private static let gazeX = PalCurve([(0,0), (0.22,1.9), (1.7,1.9), (2.06,0.4),
                                         (3.44,0.4), (3.82,-1.7), (5.05,-1.7), (5.43,0),
                                         (6.33,0), (6.69,1.0), (7.22,1.0), (7.65,0)])
    private static let drift = PalCurve([(0,0), (0.11,0), (1.32,3.35), (1.66,3.35), (3.38,0.1),
                                        (4.68,-2.95), (5.22,-2.95), (6.97,1.25), (8.4,0)])
    private static let float = PalCurve([(0,0), (0.73,-2.45), (2.33,1.6), (3.25,0.7),
                                        (4.51,-1.63), (5.92,1.9), (7.1,-1.1), (8.4,0)])
    private static let blink = PalCurve([(0,1), (1.76,1), (1.83,0.14), (1.86,0.14), (1.97,1),
                                        (5.12,1), (5.2,0.14), (5.23,0.14), (5.36,1),
                                        (7.47,1), (7.54,0.14), (7.58,0.14), (7.70,1)])
    private static let phrase = PalCurve([(0,0), (0.14,1), (0.32,-0.24), (0.5,0.63), (0.68,0),
                                         (0.88,0), (1.03,0.78), (1.2,-0.15), (1.44,0.91), (1.68,0)])

    // One deliberate compression, lift and soft catch. The three lobes arrive
    // in sequence. The companion is completely at rest after the landing.
    private static let bounce = PalCurve([(0,0), (0.115,-0.29), (0.33,1), (0.53,-0.15),
                                         (0.66,0.05), (0.80,0)])
    private static let flex = PalCurve([(0,0), (0.115,0.1), (0.29,-0.045), (0.49,0),
                                       (0.55,0.055), (0.67,-0.012), (0.80,0)])
    private static let eyeClose = PalCurve([(0,1), (0.11,0.14), (0.16,0.14), (0.25,1)])
    // On return, glance toward the greeting, then lean in. A hard-won
    // response gets a double nod. New tasks get a slower three-part wave.
    private static let greet = PalCurve([(0,0), (0.18,-0.42), (0.41,1), (0.69,0.22),
                                         (0.78,0.30), (0.92,0)])
    private static let nodTwice = PalCurve([(0,0), (0.13,1), (0.34,-0.90), (0.52,0.53),
                                            (0.69,-0.22), (0.88,0)])
    private static let flourish = PalCurve([(0,0), (0.12,-0.27), (0.32,1), (0.61,-0.11), (0.80,0)])

    static func settles(_ mood: String) -> Bool {
        switch mood {
        case "yay", "proud", "nod", "care", "welcomeBack", "revisit", "milestone": return true
        default: return false
        }
    }

    static func sample(_ mood: String, role: Int, seconds: Double, speech: PalSpeech = .init(),
                       still: Bool = false) -> Self {
        let t = max(0, seconds)
        let delayed = max(0, t - Double(role) * 0.06)
        let local = (delayed + Double(role) * 0.78).truncatingRemainder(dividingBy: period)
        let wave = still ? 0 : bounce.value(delayed)
        let gazeX = still ? 0 : Self.gazeX.value(local)
        let rise = still ? 0 : float.value(local)
        let slide = still ? 0 : drift.value(local)
        var p = PalPose()
        p.aperture = still ? 1 : blink.value(local)
        var accent = 0.0
        var amplitude = 0.0
        switch mood {
        case "archive":
            p.aperture = 1
        case "listen":
            p.tilt = -6; p.gaze = 2; p.elevation = 1; p.aperture = 1
        case "sleep":
            p.tilt = 6; p.elevation = 7; p.aperture = 1
        case "chat", "chatTalk":
            p.x = slide; p.y = rise; p.tilt = slide * 0.84
            p.gaze = gazeX; p.elevation = rise * 0.33
            amplitude = still ? 0 : 2.45 * speech.gain(t)
        case "talk":
            p.tilt = slide * 0.54; p.gaze = gazeX * 0.55
            amplitude = still ? 0 : 4.75
        case "think":
            p.gaze = gazeX; p.elevation = -3.4; p.y = rise * 0.44; p.tilt = slide * 0.55
        case "hello":
            p.tilt = -4 - 7 * wave; p.gaze = gazeX; p.y = -5 * wave + rise * 0.35
            accent = 0.6
        case "curious":
            p.tilt = 8 - 4 * wave; p.elevation = -2 + rise * 0.34; p.gaze = 1 - gazeX
            accent = 0.52
        case "wink":
            p.tilt = -7 + 11 * wave; p.wink = still || delayed < 1.05
            p.gaze = -gazeX * 0.48; accent = 0.48
        case "welcomeBack":
            let look = still ? 0 : greet.value(delayed)
            p.gaze = still ? 0 : -2.6 * greet.value(delayed * 1.22)
            p.tilt = -3 - 7 * look; p.x = -3.4 * look; p.y = -4.1 * look
            p.wink = !still && (0.34...0.52).contains(delayed)
            p.aperture = 1; accent = 0.38
        case "revisit":
            let nod = still ? 0 : nodTwice.value(delayed)
            p.tilt = -4 + 3 * nod; p.y = 5.8 * nod; p.squeeze = 0.067 * nod
            p.smile = still || delayed > 0.17 ? 8 : 0
            p.aperture = 1
        case "milestone":
            let lift = still ? 0 : flourish.value(delayed)
            p.y = -8 * lift; p.tilt = 3 - 10 * lift
            p.smile = still || delayed > 0.17 ? 10 + 1.5 * lift : 0
            p.aperture = 1
            if !still {
                p.squeeze = 0.9 * flex.value(delayed)
                for i in 0..<3 { p.bands[i] = 3.0 * flourish.value(delayed - Double(i)*0.061) }
            }
        case "proud", "yay":
            let big = mood == "yay"
            p.tilt = -5 + (big ? 13 : 7) * wave
            p.y = (big ? -8.8 : -5) * wave
            p.smile = still || delayed > 0.17 ? (big ? 10 + 2 * wave : 8) : 0
            accent = big ? 1 : 0.7
        case "choose":
            p.tilt = 6 * wave; p.gaze = 2.9 * wave; p.elevation = 1.7 * wave
            p.y = -3.8 * wave; accent = 0.44
        case "care":
            p.tilt = -6 + 4 * wave; p.y = 3 * wave
        case "nod":
            p.y = 5.7 * wave
        default:
            // All unanswered rounds, regardless of the lock or expected answer.
            p.gaze = gazeX * 0.7; p.y = rise * 0.61
        }
        if !still && accent > 0 {
            p.squeeze = accent * flex.value(delayed)
            p.aperture *= eyeClose.value(delayed)
            for i in 0..<3 { p.bands[i] = 3.2 * accent * bounce.value(delayed - Double(i) * 0.043) }
        }
        if amplitude > 0 {
            for i in 0..<3 {
                let beat = max(0, t - speech.onset - Double(i) * 0.078).truncatingRemainder(dividingBy: 1.68)
                p.bands[i] = amplitude * phrase.value(beat)
            }
            p.y -= 0.3 * p.bands[1]
            p.tilt += 0.23 * (p.bands[0] - p.bands[2])
        }
        return p
    }
}
// End of Pal vector score
