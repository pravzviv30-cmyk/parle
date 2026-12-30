import SwiftUI
import AVFoundation

// All writes run in submission order. Sign-out drains the queue before deleting
// the profile, so an older suspended write cannot recreate a forgotten account.
final class TempoFileWriter {
    private let queue = DispatchQueue(label:"studio.luvani.profile",qos:.utility)
    func enqueue<Record: Encodable & Sendable>(_ record: Record, at location: URL, onFailure: @escaping @MainActor @Sendable () -> Void) {
        queue.async {
            do {
                let bytes = try JSONEncoder().encode(record)
                try FileManager.default.createDirectory(at:location.deletingLastPathComponent(),withIntermediateDirectories:true)
                try bytes.write(to:location,options:[.atomic,.completeFileProtection])
                var url=location
                var values=URLResourceValues()
                values.isExcludedFromBackup=true
                try url.setResourceValues(values)
            } catch { DispatchQueue.main.async { onFailure() } }
        }
    }
    func finish() { queue.sync {} }
}

extension Tempo {
    func togglePhotoLine(_ line: EchoLine) {
        if let i = photoLines.firstIndex(of:line) {
            photoLines.remove(at:i)
            discoveries.removeAll { $0.line == line }
        }
        else { photoLines.insert(line, at:0) }
        persist()
    }

    func remembers(_ line:EchoLine) -> Bool {
        history && discoveries.contains(where:{ $0.line == line })
    }

    func remember(_ line:EchoLine, enabled:Bool) {
        if enabled {
            guard history, photoLines.contains(line), !remembers(line) else { return }
            discoveries.insert(EchoDiscovery(line:line,added:Date()),at:0)
        } else {
            discoveries.removeAll { $0.line == line }
        }
        persist()
    }
}

// A player belongs to one visible sheet or phrasebook. Only curated French
// phrases reach the synthesiser. Never read a whole OCR result aloud.
@MainActor final class EchoReader: NSObject, ObservableObject, AVSpeechSynthesizerDelegate {
    @Published private(set) var speaking: String?
    @Published var error = false
    private var synth: AVSpeechSynthesizer?
    private var current: ObjectIdentifier?
    func toggle(_ line: EchoLine, slow: Bool) {
        let repeatTap = speaking == line.fr
        stop()
        guard !repeatTap else { return }
        guard let voice = AVSpeechSynthesisVoice(language:"fr-FR") else {error = true; return}
        let engine = synth ?? AVSpeechSynthesizer()
        if synth == nil {
            engine.usesApplicationAudioSession = false
            engine.delegate = self
            synth = engine
        }
        let utterance = AVSpeechUtterance(string:line.fr)
        utterance.voice = voice
        utterance.rate = slow ? 0.37 : 0.46
        current = ObjectIdentifier(utterance)
        speaking = line.fr
        engine.speak(utterance)
    }
    func stop() {
        current = nil
        speaking = nil
        synth?.stopSpeaking(at:.immediate)
    }
    private nonisolated func finish(_ utterance: AVSpeechUtterance) {
        let identity = ObjectIdentifier(utterance)
        Task { @MainActor [weak self] in
            guard let self, self.current == identity else { return }
            self.speaking = nil
            self.current = nil
        }
    }
    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) { finish(utterance) }
    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) { finish(utterance) }
}

struct EchoSavedLines: View {
    @Environment(Tempo.self) private var app
    @Environment(\.scenePhase) private var phase
    @StateObject private var reader = EchoReader()
    @State private var removed: EchoLine?
    var body: some View {
        LazyVStack(alignment:.leading, spacing:12) {
            if !app.photoLines.isEmpty { SectionLabel("From Ask " + app.buddy) }
            ForEach(app.photoLines,id:\.self) { line in
                HStack {
                    Button {
                        app.stopAudio()
                        reader.toggle(line,slow:app.slow)
                    } label: {
                        HStack(spacing:15) {
                            Image(systemName:reader.speaking == line.fr ? "stop.fill" : "speaker.wave.2")
                                .frame(width:28).foregroundStyle(Color.tempoAccent)
                            VStack(alignment:.leading, spacing:5){
                                Text(line.fr).font(.headline).environment(\.locale,Locale(identifier:"fr-FR"))
                                DetailNote(line.en)
                            }
                            Spacer(minLength:0)
                        }.frame(minHeight:56).contentShape(Rectangle()).multilineTextAlignment(.leading)
                    }.buttonStyle(TempoPress()).accessibilityHint("Play or stop the French phrase")
                    Menu {
                        if app.history {
                            Button(app.remembers(line) ? "Remove from Journey" : "Remember in Journey",
                                   systemImage:"point.topleft.down.to.point.bottomright.curvepath") {
                                app.remember(line,enabled:!app.remembers(line))
                            }
                        }
                        Button("Remove",role:.destructive) {
                            reader.stop()
                            removed=line
                            app.togglePhotoLine(line)
                        }
                    } label: {
                        Image(systemName:"ellipsis.circle").frame(width:44,height:44)
                    }.accessibilityLabel("Options for " + line.fr)
                }
            }
            if let line=removed, !app.photoLines.contains(line) {
                TempoLink("Undo phrase removal") {app.togglePhotoLine(line); removed=nil}
            }
            if !app.photoLines.isEmpty && !app.savedScenes.isEmpty { SectionLabel("From conversations").padding(.top,8) }
        }
        .onChange(of:app.playing) {_,new in if new != nil {reader.stop()} }
        .onChange(of:phase) {_,new in if new != .active {reader.stop()} }
        .onDisappear {reader.stop()}
        .alert("French voice unavailable",isPresented:$reader.error) {Button("OK") {}} message:{Text("You can still read the phrase.")}
    }
}

// Tutor previews and actual practice lines use the same installed French voice.
// Émilie's original recording stays with the clip player in Tempo.
@MainActor final class TempoTutorVoice: NSObject, AVSpeechSynthesizerDelegate {
    nonisolated override init() { super.init() }

    private var engine: AVSpeechSynthesizer?
    private var completion: (@MainActor () -> Void)?
    private var interruption: NSObjectProtocol?
    private var timeout: Task<Void, Never>?
    private var token: UUID?

    private nonisolated static var voices: [AVSpeechSynthesisVoice] {
        AVSpeechSynthesisVoice.speechVoices().filter {
            $0.identifier.hasPrefix("com.apple.") && $0.voiceTraits.isEmpty &&
            ($0.language == "fr" || $0.language.hasPrefix("fr-"))
        }.sorted { a, b in
            if (a.language == "fr-FR") != (b.language == "fr-FR") { return a.language == "fr-FR" }
            if a.quality != b.quality { return a.quality.rawValue > b.quality.rawValue }
            return a.identifier < b.identifier
        }
    }
    nonisolated static var available: Bool { !voices.isEmpty }

    private static func voicePair() -> (AVSpeechSynthesisVoice, AVSpeechSynthesisVoice)? {
        let options = voices
        guard let first = options.first else { return nil }
        // Compact and enhanced versions of the same speaker sound alike.
        let jules = options.first { $0.gender == .male } ?? options.first { $0.gender == .unspecified } ?? first
        let alternatives = options.filter { $0.name != jules.name }
        let lea = alternatives.first { $0.gender == .female } ?? alternatives.first ?? jules
        return (jules, lea)
    }

    @discardableResult
    func play(_ text: String, tutor: Int, slow: Bool, finished: @escaping @MainActor () -> Void) -> Bool {
        stop()
        guard (1...2).contains(tutor), !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              let (jules, lea) = Self.voicePair() else { return false }

        let line = AVSpeechUtterance(string: text)
        line.voice = tutor == 1 ? jules : lea
        line.rate = slow ? 0.37 : 0.46
        if jules.identifier == lea.identifier {
            line.pitchMultiplier = tutor == 1 ? 0.90 : 1.05
            line.rate *= tutor == 1 ? 0.97 : 1.03
        }
        let player = AVSpeechSynthesizer()
        // Speech owns a temporary system session. Never change the recorder's
        // audio category or deactivate another player's session here.
        player.usesApplicationAudioSession = false
        player.delegate = self
        engine = player
        completion = finished
        let id = UUID()
        token = id
        interruption = NotificationCenter.default.addObserver(
            forName: AVAudioSession.interruptionNotification, object: nil, queue: .main
        ) { [weak self] note in
            guard let type = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
                  type == AVAudioSession.InterruptionType.began.rawValue else { return }
            Task { @MainActor [weak self] in self?.finish(id) }
        }
        // Some interrupted system voices never send a final delegate event.
        timeout = Task { [weak self] in
            do { try await Task.sleep(for: .seconds(max(12, text.count / 5))) }
            catch { return }
            self?.finish(id)
        }
        player.speak(line)
        return true
    }

    func stop() {
        token = nil
        completion = nil
        timeout?.cancel()
        timeout = nil
        if let interruption { NotificationCenter.default.removeObserver(interruption) }
        interruption = nil
        engine?.delegate = nil
        engine?.stopSpeaking(at: .immediate)
        engine = nil
    }

    private func finish(_ id: UUID) {
        guard token == id else { return }
        let callback = completion
        stop()
        callback?()
    }

    private nonisolated func ended(_ player: AVSpeechSynthesizer) {
        Task { @MainActor [weak self, weak player] in
            guard let self, let player, self.engine === player, let id = self.token else { return }
            self.finish(id)
        }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) { ended(synthesizer) }
    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) { ended(synthesizer) }
}
