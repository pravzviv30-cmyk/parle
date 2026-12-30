import SwiftUI
import AVFoundation
import Accelerate
@preconcurrency import Speech

/// Kept clips stay in memory only. The scene index identifies one question,
/// so two takes from different questions can never be compared.
@MainActor
final class VoiceRehearsals: ObservableObject {
    nonisolated init() {}
    struct Take: Identifiable {
        let id = UUID()
        let sound: Data
        let duration: TimeInterval
    }
    @Published private(set) var takes: [Int: [Take]] = [:]
    func keep(_ take: Take, for question: Int) {
        let first = takes[question]?.first
        takes[question] = first.map { [$0, take] } ?? [take]
    }
    func remove(_ question: Int) { takes[question] = nil }
    func clear() { takes.removeAll() }
}

/// Elapsed seconds use monotonic time. A soft endpoint requires a stable
/// transcript AND an acoustic pause. It only opens a draft for review.
struct VoiceEndpoint {
    enum Decision: Equatable { case wait, finish, empty, missingInput }
    let patient: Bool
    private(set) var words = ""
    private(set) var level = 0.0
    private var lastInput = 0.0
    private var lastVoice = 0.0
    private var lastChange = 0.0
    private var noise = 0.001
    private var elapsed = 0.0

    init(patient: Bool) { self.patient = patient }

    mutating func transcript(_ text: String?, at now: Double) {
        guard let text else { return }
        let value = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard value != words, value.rangeOfCharacter(from: .alphanumerics) != nil else { return }
        words = value
        lastChange = now
    }

    mutating func tick(at now: Double, rms: Float?, rehearsal: Bool) -> Decision {
        guard now.isFinite, now >= elapsed else { return .wait }
        elapsed = now
        if let rms, rms.isFinite, rms >= 0 {
            lastInput = now
            let power = min(Double(rms), 1)
            // Learn quiet intervals more quickly than bursts. A steady
            // fan should not keep an otherwise finished turn open.
            let voiced = power > max(0.005, min(0.04, noise * 2.8))
            if voiced { lastVoice = now }
            noise += (min(0.016, power) - noise) * (voiced ? 0.032 : 0.16)
            let target = min(1.0, sqrt(power) * 3.0)
            level += (target - level) * (target > level ? 0.68 : 0.32)
        }
        if now - lastInput > 2 { return .missingInput }
        if rehearsal { return now >= 15 ? .finish : .wait }
        if now >= 25 { return words.isEmpty ? .empty : .finish }
        if words.isEmpty {
            return now >= (patient ? 14 : 9) && now - lastVoice >= 3 ? .empty : .wait
        }
        let pause = (patient ? 3.6 : 2.0) + (words.count < 7 ? 0.55 : 0)
        return now - max(lastVoice, lastChange) >= pause ? .finish : .wait
    }

    static func needsReview(isFinal: Bool, confidences: [Float]) -> Bool {
        // Recognition confidence describes the transcript, never pronunciation.
        !isFinal || confidences.isEmpty || confidences.contains { !$0.isFinite || $0 < 0.5 || $0 > 1 }
    }
}

/// Fifteen seconds, mono, 16-bit. Allocate once outside the audio tap.
/// The WAV header is assembled only after recording stops. No audio file.
final class VoiceTakeBuffer {
    private let rate: Int
    private var samples: [Int16]
    private(set) var count = 0

    init?(sampleRate: Double) {
        guard sampleRate.isFinite, sampleRate.rounded() == sampleRate,
              (8_000...96_000).contains(sampleRate) else { return nil }
        rate = Int(sampleRate)
        samples = Array(repeating: 0, count: rate * 15)
    }

    func append(_ input: UnsafePointer<Float>, frames: Int) {
        let n = min(frames, samples.count - count)
        guard n > 0 else { return }
        for i in 0..<n {
            let x = input[i]
            samples[count + i] = x.isFinite ? Int16(min(1, max(-1, x)) * 32767).littleEndian : 0
        }
        count += n
    }

    func wave() -> (sound: Data, duration: Double)? {
        guard count >= rate * 2 / 5 else { return nil }
        var data = Data(capacity: 44 + count * 2)
        func write<T: FixedWidthInteger>(_ n: T) {
            withUnsafeBytes(of: n.littleEndian) { data.append(contentsOf: $0) }
        }
        data.append(contentsOf: "RIFF".utf8)
        write(UInt32(36 + count * 2))
        data.append(contentsOf: "WAVEfmt ".utf8)
        write(UInt32(16))
        write(UInt16(1))
        write(UInt16(1))
        write(UInt32(rate))
        write(UInt32(rate * 2))
        write(UInt16(2))
        write(UInt16(16))
        data.append(contentsOf: "data".utf8)
        write(UInt32(count * 2))
        samples.withUnsafeBytes { data.append(contentsOf: $0.prefix(count * 2)) }
        return (data, Double(count) / Double(rate))
    }
}

/// The tap never waits on the main thread. Only the peak of the recent
/// RMS windows crosses into SwiftUI at each display update. After close,
/// a late buffer cannot reach an ended speech request or mutate a take.
private final class VoiceInputSink: @unchecked Sendable {
    private let captureLock = NSLock()
    private let meterLock = NSLock()
    private let stream: SFSpeechAudioBufferRecognitionRequest?
    private let take: VoiceTakeBuffer?
    private let alternative: VoiceFrench?
    private var closed = false
    private var peak: Float?

    init(stream: SFSpeechAudioBufferRecognitionRequest?, take: VoiceTakeBuffer?, alternative: VoiceFrench? = nil) {
        self.stream = stream
        self.take = take
        self.alternative = alternative
    }
    func append(_ buffer: AVAudioPCMBuffer) {
        guard buffer.frameLength > 0, let channel = buffer.floatChannelData?[0], captureLock.try() else { return }
        defer { captureLock.unlock() }
        guard !closed else { return }
        stream?.append(buffer)
        alternative?.append(channel, count:Int(buffer.frameLength))
        take?.append(channel, frames: Int(buffer.frameLength))
        // A late UI meter read may miss a visual sample, never a word.
        guard meterLock.try() else { return }
        defer { meterLock.unlock() }
        var rms: Float = 0
        vDSP_rmsqv(channel, 1, &rms, vDSP_Length(buffer.frameLength))
        peak = max(peak ?? 0, rms)
    }
    func meter() -> Float? {
        guard meterLock.try() else { return nil }
        defer { meterLock.unlock() }
        let result = peak
        peak = nil
        return result
    }
    func close() {
        captureLock.lock()
        let shouldEnd = !closed
        closed = true
        captureLock.unlock()
        if shouldEnd {
            stream?.endAudio()
            alternative?.finish()
        }
    }
}

/// One owner at a time. Capture, rehearsal and spoken feedback each get
/// a fresh generation so an interrupted owner cannot stop a later one.
@MainActor
final class VoicePractice: NSObject, ObservableObject {
    enum Phase: Equatable { case idle, asking, listening, stopping }
    enum Purpose { case dictate, rehearse }
    @Published private(set) var phase: Phase = .idle
    @Published private(set) var level: CGFloat = 0
    @Published private(set) var partial = ""
    @Published private(set) var seconds = 0
    enum Recovery { case microphone, speech, restricted, unsupported, missing, downloading, installing, temporary }
    @Published private(set) var recovery: Recovery?
    var canOpenSettings: Bool { recovery == .microphone || recovery == .speech }
    @Published var problem: String?
    @Published var draft: VoiceRehearsals.Take?
    @Published private(set) var playing: UUID?
    @Published private(set) var replyPlaying = false
    @Published private(set) var replyIssue: String?
    private(set) var reviewOnly = false
    var active: Bool { phase != .idle }
    private var ticket: UUID?
    private var replyTicket: UUID?
    private var playbackTicket: UUID?
    private var observers: [NSObjectProtocol] = []
    private var speech: SFSpeechRecognizer?
    private var alternative: VoiceFrench?
    private var task: SFSpeechRecognitionTask?
    private var sink: VoiceInputSink?
    private var engine: AVAudioEngine?
    private var take: VoiceTakeBuffer?
    private var player: AVAudioPlayer?
    private let reader = TempoTutorVoice()
    private let remote = TutorAudioPlayback()
    @Published private(set) var waitingForAudio = false

    func clearTutorAudio() {
        stopReply()
        remote.forget()
    }

    func playTutorAudio(_ order:TutorAudioOrder, relay:EchoRelay, slow:Bool, automatic:Bool) {
        guard !active, UIApplication.shared.applicationState == .active,
              !automatic || !(UIAccessibility.isVoiceOverRunning || UIAccessibility.isSwitchControlRunning)
        else {return}
        stopPlaying()
        stopReply()
        let id=UUID()
        replyTicket=id
        waitingForAudio=true
        watch(id)
        remote.play(order,relay:relay,slow:slow,automatic:automatic) { [weak self] in
            guard let self, replyTicket==id else {return}
            waitingForAudio=false
            replyPlaying=true
        } finished: { [weak self] success in
            guard let self, replyTicket==id else {return}
            stopReply()
            if !success {replyIssue="The online voice is unavailable. Read the reply or use device speech."}
        }
    }
    private var result: ((String) -> Void)?
    private var ticker: Task<Void, Never>?
    private var permissionJob: Task<Void, Never>?
    private var endpoint = VoiceEndpoint(patient: false)
    private var startTime = 0.0
    private var engaged = false
    private let audio = AVAudioSession.sharedInstance()
    private let locale = Locale(identifier:"fr-FR")
    private var elapsed: Double { ProcessInfo.processInfo.systemUptime - startTime }

    private static let clearOldTakes: Void = {
        // A previous build could leave an unfinished private rehearsal
        // after a crash. Match only its UUID filenames in this app's tmp.
        let files = FileManager.default
        let items = (try? files.contentsOfDirectory(at: files.temporaryDirectory, includingPropertiesForKeys:nil)) ?? []
        let prefix = "tempo-take-"
        for url in items where url.pathExtension == "m4a" {
            let name = url.deletingPathExtension().lastPathComponent
            if name.hasPrefix(prefix), UUID(uuidString:String(name.dropFirst(prefix.count))) != nil {
                try? files.removeItem(at:url)
            }
        }
    }()

    override init() {
        super.init()
        _ = Self.clearOldTakes
    }

    func refreshFrenchAvailability() {
        // Returning from Settings can restore access. Never construct a
        // recognizer or trigger a prompt just by opening the room.
        guard !active else { return }
        if AVAudioApplication.shared.recordPermission == .denied { recovery = .microphone }
        else if SFSpeechRecognizer.authorizationStatus() == .denied { recovery = .speech }
        else if SFSpeechRecognizer.authorizationStatus() == .restricted { recovery = .restricted }
        else if canOpenSettings || recovery == .restricted { recovery = nil }
    }

    private func watch(_ id: UUID) {
        unwatch()
        let inactive = UIApplication.willResignActiveNotification
        let changed = AVAudioSession.routeChangeNotification
        let interrupted = AVAudioSession.interruptionNotification
        let notifications: [Notification.Name] = [
            inactive, UIApplication.didEnterBackgroundNotification, interrupted, changed,
            AVAudioSession.mediaServicesWereLostNotification, AVAudioSession.mediaServicesWereResetNotification
        ]
        observers = notifications.map { name in
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                if name == interrupted,
                   let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
                   raw != AVAudioSession.InterruptionType.began.rawValue { return }
                if name == changed {
                    guard let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
                          let reason = AVAudioSession.RouteChangeReason(rawValue: raw),
                          [.oldDeviceUnavailable, .newDeviceAvailable, .noSuitableRouteForCategory].contains(reason)
                    else { return }
                }
                Task { @MainActor [weak self] in
                    guard let self else { return }
                    if ticket == id {
                        // System permission prompts briefly make the app inactive.
                        if phase == .asking {
                            if name != inactive && name != changed { cancel() }
                            return
                        }
                        // A released headset may change profile while the
                        // recognizer is still returning its final words.
                        if phase == .stopping && name == changed { return }
                        fail("Recording stopped. Tap the microphone to try again.")
                    } else if playbackTicket == id {
                        stopPlaying()
                    } else if replyTicket == id {
                        stopReply()
                    }
                }
            }
        }
    }

    private func unwatch() {
        for observer in observers { NotificationCenter.default.removeObserver(observer) }
        observers.removeAll()
    }

    @discardableResult
    func speakReply(_ french: String, tutor: Int, slow: Bool, automatic: Bool = false) -> Bool {
        guard !active else { return false }
        stopPlaying()
        stopReply()
        guard UIApplication.shared.applicationState == .active,
              !(automatic && (UIAccessibility.isVoiceOverRunning || UIAccessibility.isSwitchControlRunning))
        else { return false }
        let text = french.trimmingCharacters(in:.whitespacesAndNewlines)
        let id = UUID()
        guard TutorRoster.all.indices.contains(tutor), text.count <= 600,
              text.rangeOfCharacter(from:.letters) != nil,
              reader.play(text, tutor: TutorRoster.all[tutor].device, slow: slow, finished: { [weak self] in
                  guard let self, replyTicket == id else { return }
                  replyTicket = nil
                  replyPlaying = false
                  unwatch()
              }) else {
            replyIssue = "French audio is unavailable. You can still read the reply."
            return false
        }
        replyTicket = id
        replyPlaying = true
        watch(id)
        return true
    }

    func stopReply() {
        replyIssue = nil
        guard replyTicket != nil else { return }
        replyTicket = nil
        replyPlaying = false
        waitingForAudio=false
        remote.stop()
        reader.stop()
        unwatch()
    }

    private func fail(_ message: String, recovery: Recovery? = nil) {
        self.recovery = recovery
        problem = message
        cancel()
    }
    private func endInput() {
        if let engine {
            engine.stop()
            engine.inputNode.removeTap(onBus: 0)
            self.engine = nil
        }
        sink?.close()
        sink = nil
        if engaged {
            try? audio.setActive(false, options:.notifyOthersOnDeactivation)
            engaged = false
            // Release the narrow-band Bluetooth input profile before the
            // tutor plays a reply, even while recognition finishes.
            try? audio.setCategory(.playback, mode:.spokenAudio)
        }
    }
    func cancel() {
        ticket = nil
        permissionJob?.cancel()
        permissionJob = nil
        ticker?.cancel()
        ticker = nil
        endInput()
        task?.cancel()
        task = nil
        alternative?.cancel()
        alternative = nil
        if recovery == .installing { recovery = .missing }
        speech = nil
        result = nil
        take = nil
        stopReply()
        stopPlaying()
        unwatch()
        phase = .idle
        partial = ""
        level = 0
        seconds = 0
        endpoint = VoiceEndpoint(patient:false)
        reviewOnly = false
    }

    private func speechDenied(restricted:Bool) {
        if restricted {
            fail("Speech recognition is restricted on this device.", recovery:.restricted)
        } else {
            fail("Allow Speech Recognition for Luvani in Settings, then try again.", recovery:.speech)
        }
    }

    func start(_ purpose: Purpose, patient: Bool = false, received: ((String) -> Void)? = nil) {
        guard !active else { return }
        stopPlaying()
        stopReply()
        problem = nil
        reviewOnly = false
        let id = UUID()
        ticket = id
        phase = .asking
        result = received
        endpoint = VoiceEndpoint(patient:patient || UIAccessibility.isVoiceOverRunning || UIAccessibility.isSwitchControlRunning)
        recovery = nil
        watch(id)
        permissionJob = Task { [weak self] in
            guard let self, await ready(id) else { return }
            let record = AVAudioApplication.shared.recordPermission
            // An earlier refusal of Speech blocks dictation even if the
            // separate microphone permission has since been reset. A private
            // recording still only needs the microphone.
            if purpose == .dictate, record == .undetermined {
                let previous=SFSpeechRecognizer.authorizationStatus()
                if previous == .denied || previous == .restricted {
                    speechDenied(restricted:previous == .restricted)
                    return
                }
            }
            let allowed = record == .undetermined ? await AVAudioApplication.requestRecordPermission() : record == .granted
            guard await ready(id) else { return }
            guard allowed else {
                fail("Allow microphone access for Luvani in Settings, then try again.", recovery:.microphone)
                return
            }
            if purpose == .dictate {
                var permission = SFSpeechRecognizer.authorizationStatus()
                if permission == .notDetermined {
                    permission = await withCheckedContinuation { continuation in
                        SFSpeechRecognizer.requestAuthorization { continuation.resume(returning:$0) }
                    }
                    guard await ready(id) else { return }
                }
                guard permission == .authorized else {
                    speechDenied(restricted:permission == .restricted)
                    return
                }
                // iOS can report the locale as unavailable before permission.
                // Only inspect local engines after both system prompts finish.
                let candidate = SFSpeechRecognizer(locale:locale)
                if let candidate, candidate.supportsOnDeviceRecognition, candidate.isAvailable {
                    speech = candidate
                } else {
                    guard await frenchModel(id, temporarilyOffline:candidate?.supportsOnDeviceRecognition == true)
                    else { return }
                }
            }
            permissionJob = nil
            begin(id, purpose)
        }
    }

    // The first permission dialog can resolve before its scene is active.
    // Neither prompt, nor the microphone, may resume a cancelled turn.
    private func ready(_ id: UUID) async -> Bool {
        for _ in 0..<35 where UIApplication.shared.applicationState == .inactive {
            do { try await Task.sleep(for:.milliseconds(75)) } catch { return false }
        }
        guard ticket == id, !Task.isCancelled else { return false }
        guard UIApplication.shared.applicationState == .active else {
            fail("Return to the conversation and try again.")
            return false
        }
        return true
    }

    func installFrench() {
        guard !active, recovery == .missing, UIApplication.shared.applicationState == .active else { return }
        let id = UUID()
        ticket = id
        problem = nil
        phase = .asking
        recovery = .installing
        watch(id)
        permissionJob = Task { [weak self] in
            guard let self, await frenchModel(id, install:true) else { return }
            recovery = nil
            cancel() // A completed download is never permission to start recording.
        }
    }

    private func frenchModel(_ id: UUID, install: Bool = false, temporarilyOffline: Bool = false) async -> Bool {
        let status = try? await VoiceFrench.status(locale:locale, install:install)
        guard await ready(id) else { return false }
        switch status {
        case .installed: return true
        case .missing:
            fail(install ? "The French download didn’t finish. Check your connection and try again."
                         : "Download Apple’s French speech files to dictate on this device. You can use Wi-Fi.",
                 recovery:.missing)
        case .downloading:
            fail("French speech files are downloading. Try again when they’re ready.", recovery:.downloading)
        case .unsupported where !temporarilyOffline:
            fail("On-device French isn’t available. In Settings, go to General, then Keyboard. Check your French keyboard and Enable Dictation.", recovery:.unsupported)
        default:
            fail(install ? "The French download didn’t finish. Check your connection and try again."
                         : "French dictation is temporarily unavailable. Try again in a moment.",
                 recovery:install ? .missing : .temporary)
        }
        return false
    }

    private func begin(_ id: UUID, _ purpose: Purpose) {
        do {
            try audio.setCategory(.playAndRecord, mode:.default, options:[.defaultToSpeaker, .allowBluetoothHFP])
            engaged = true // Release the input category even if activation fails.
            try audio.setActive(true)
            guard audio.isInputAvailable else { fail("No microphone available."); return }
            let source = AVAudioEngine()
            let input = source.inputNode
            let format = input.outputFormat(forBus:0)
            guard format.channelCount > 0, format.sampleRate > 0, format.sampleRate.isFinite,
                  format.commonFormat == .pcmFormatFloat32, !format.isInterleaved || format.channelCount == 1
            else { fail("No compatible microphone available."); return }
            var request: SFSpeechAudioBufferRecognitionRequest?
            if purpose == .dictate, speech != nil {
                let stream = SFSpeechAudioBufferRecognitionRequest()
                stream.requiresOnDeviceRecognition = true
                stream.shouldReportPartialResults = true
                stream.taskHint = .dictation
                request = stream
            } else if purpose == .dictate {
                alternative = VoiceFrench(locale:locale, sampleRate:format.sampleRate) { [weak self] event in
                    guard let self, self.ticket == id else { return }
                    switch event {
                    case .words(let text): endpoint.transcript(text, at:elapsed)
                    case .complete(let review): deliver(review:review)
                    case .failed:
                        if endpoint.words.isEmpty { fail("Dictation stopped. Tap the microphone to try again.") }
                        else { deliver(review:true) }
                    }
                }
            } else {
                guard let buffer = VoiceTakeBuffer(sampleRate:format.sampleRate) else {
                    fail("This microphone can’t record a take. Try a different audio input.")
                    return
                }
                take = buffer
            }
            let capture = VoiceInputSink(stream:request,take:take,alternative:alternative)
            sink = capture
            input.installTap(onBus:0, bufferSize:1024, format:format) { @Sendable buffer, _ in
                capture.append(buffer)
            }
            engine = source
            if let request, let speech {
                task = speech.recognitionTask(with:request) { @Sendable [weak self] response, error in
                    let text = response?.bestTranscription.formattedString
                    let final = response?.isFinal == true
                    let done = final || error != nil
                    let confidence = final ? response?.bestTranscription.segments.map(\.confidence) ?? [] : []
                    DispatchQueue.main.async {
                        guard let self, self.ticket == id else { return }
                        self.endpoint.transcript(text, at:self.elapsed)
                        if done {
                            let exact = text?.trimmingCharacters(in:.whitespacesAndNewlines) == self.endpoint.words
                            let uncertain = error != nil || !exact || VoiceEndpoint.needsReview(isFinal:final, confidences:confidence)
                            self.deliver(review:uncertain)
                        }
                    }
                }
            }
            source.prepare()
            try source.start()
            startTime = ProcessInfo.processInfo.systemUptime
            phase = .listening
            ticker = Task { [weak self] in
                while !Task.isCancelled {
                    do { try await Task.sleep(for:.milliseconds(100)) } catch { return }
                    guard let self, ticket == id, phase == .listening else { return }
                    tick(purpose)
                }
            }
        } catch { fail("Microphone unavailable. Check your audio input and try again.") }
    }

    private func tick(_ purpose: Purpose) {
        guard UIApplication.shared.applicationState == .active, engine?.isRunning == true else {
            fail("Recording stopped. Tap the microphone to try again.")
            return
        }
        let now = elapsed
        let decision = endpoint.tick(at:now, rms:sink?.meter(), rehearsal:purpose == .rehearse)
        let nextSecond = Int(now)
        if seconds != nextSecond { seconds = nextSecond }
        if purpose == .dictate {
            if abs(level - endpoint.level) > 0.025 { level = endpoint.level }
            if partial != endpoint.words { partial = endpoint.words }
        }
        switch decision {
        case .wait: break
        case .finish: finish()
        case .empty: fail("No French speech detected. Try again or type a reply.")
        case .missingInput: fail("No microphone signal. Check your audio input and try again.")
        }
    }

    private func deliver(review: Bool) {
        guard UIApplication.shared.applicationState == .active else { cancel(); return }
        let words = endpoint.words
        guard !words.isEmpty else { fail("No French speech detected. Try again or type a reply."); return }
        let completion = result
        cancel()
        reviewOnly = review
        completion?(words)
    }

    func finish() {
        guard let id = ticket, phase == .listening else { return }
        phase = .stopping
        ticker?.cancel()
        ticker = nil
        endInput()
        if let take {
            guard let wave = take.wave() else { fail("That take was too short. Try again."); return }
            draft = .init(sound:wave.sound, duration:wave.duration)
            cancel()
        } else if task != nil || alternative != nil {
            // Give the on-device recognizer its final punctuation. Preserve
            // a partial draft if the service doesn't finish promptly.
            let wait = alternative == nil ? 1100 : 2500
            ticker = Task { [weak self] in
                do { try await Task.sleep(for:.milliseconds(wait)) } catch { return }
                if self?.ticket == id { self?.deliver(review:true) }
            }
        } else { fail("Recording cancelled.") }
    }

    func stopPlaying() {
        guard let player else { return }
        player.delegate = nil
        player.stop()
        self.player = nil
        playbackTicket = nil
        playing = nil
        unwatch()
        try? audio.setActive(false, options:.notifyOthersOnDeactivation)
    }

    func togglePlayback(_ take: VoiceRehearsals.Take) {
        guard !active else { return }
        let same = playing == take.id
        stopPlaying()
        stopReply()
        guard !same else { return }
        problem = nil
        do {
            let sample = try AVAudioPlayer(data:take.sound)
            try audio.setCategory(.playback, mode:.spokenAudio)
            try audio.setActive(true)
            player = sample
            sample.delegate = self
            guard sample.play() else { stopPlaying(); problem = "Unable to play this take."; return }
            let id = UUID()
            playbackTicket = id
            playing = take.id
            watch(id)
        } catch { problem = "Unable to play this take." }
    }
}

extension VoicePractice: AVAudioPlayerDelegate {
    nonisolated func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        Task { @MainActor [weak self] in
            if self?.player === player { self?.stopPlaying() }
        }
    }
    nonisolated func audioPlayerDecodeErrorDidOccur(_ player: AVAudioPlayer, error: Error?) {
        Task { @MainActor [weak self] in
            guard let self, self.player === player else { return }
            self.stopPlaying()
            self.problem = "Unable to play this take."
        }
    }
}
