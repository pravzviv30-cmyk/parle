import AVFoundation
import UIKit

// Indices 0, 1 and 2 have been persisted since the original native study.
// Never turn a returning learner's Jules or Léa into someone else.
enum TutorRoster {
    struct Tutor {
        let name: String
        let handle: String?
        let device: Int
    }
    static let all: [Tutor] = [
        Tutor(name:"Émilie",handle:"emilie",device:2),
        Tutor(name:"Jules",handle:nil,device:1),
        Tutor(name:"Léa",handle:nil,device:2),
        Tutor(name:"Alexandre",handle:"alexandre",device:1),
        Tutor(name:"Marie",handle:"marie",device:2),
        Tutor(name:"Guillaume",handle:"guillaume",device:1),
        Tutor(name:"Sarah",handle:"sarah",device:2),
        Tutor(name:"Anatole",handle:"anatole",device:1)
    ]
    // Keep display priority separate from persisted tutor identifiers.
    static let primary = [4, 3] // Marie, Alexandre
    static let defaultTutor = primary[0]
    static let recorded = primary + all.indices.filter { all[$0].handle != nil && !primary.contains($0) }
    static let local = all.indices.filter { all[$0].handle == nil }
    static func choice(_ index: Int) -> String? {
        guard all.indices.contains(index), let handle=all[index].handle else { return nil }
        return "tts-v1/" + handle
    }
}

// No provider IDs or credentials live in the client. The relay binds the
// French answer to one consent receipt, selected voice and turn UUID.
struct TutorAudioOrder: Sendable, Equatable {
    let turn, receipt: UUID
    let choice: String
}

@MainActor
final class TutorAudioPlayback {
    private var playback: AVAudioPlayer?
    private var pending: Task<Void,Never>?
    private var ticket: UUID?
    private var attempted: TutorAudioOrder?
    private var stored: Data?
    private var ownsSession = false

    func forget() {
        stop()
        attempted=nil
        stored=nil
    }
    func stop() {
        ticket=nil
        pending?.cancel()
        pending=nil
        playback?.stop()
        playback=nil
        if ownsSession {
            try? AVAudioSession.sharedInstance().setActive(false,options:.notifyOthersOnDeactivation)
            ownsSession=false
        }
    }

    // One tap starts one fetch. Replays stay in room memory. If a request
    // was interrupted, never silently spend again or switch voices.
    func play(_ order: TutorAudioOrder, relay: EchoRelay, slow: Bool, automatic: Bool,
              started: @escaping @MainActor () -> Void,
              finished: @escaping @MainActor (Bool) -> Void) {
        stop()
        let id=UUID()
        ticket=id
        let fresh=attempted != order
        if fresh { stored=nil; attempted=order }
        pending=Task { [weak self] in
            do {
                let bytes:Data
                if let cached=self?.stored { bytes=cached }
                else if fresh { bytes=try await relay.tutorAudio(order) }
                else { throw EchoProblem.unavailable }
                try Task.checkCancellation()
                guard let self, ticket==id else {return}
                stored=bytes
                guard UIApplication.shared.applicationState == .active,
                      !(automatic && (UIAccessibility.isVoiceOverRunning || UIAccessibility.isSwitchControlRunning))
                else { stop(); finished(true); return }
                let sound=try AVAudioPlayer(data:bytes,fileTypeHint:AVFileType.mp3.rawValue)
                guard sound.duration>0, sound.duration<=32, sound.numberOfChannels==1,
                      sound.format.sampleRate==44100 else {throw EchoProblem.invalid}
                let session=AVAudioSession.sharedInstance()
                try session.setCategory(.playback,mode:.spokenAudio,options:.duckOthers)
                try session.setActive(true)
                ownsSession=true
                sound.enableRate=slow
                if slow {sound.rate=0.85}
                playback=sound
                guard sound.play() else { throw EchoProblem.unavailable }
                started()
                while sound.isPlaying {
                    try await Task.sleep(for:.milliseconds(65))
                }
                guard ticket==id else {return}
                stop()
                finished(true)
            } catch {
                guard let self, ticket==id else { return }
                stop()
                finished(false)
            }
        }
    }
}
