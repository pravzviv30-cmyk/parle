import AVFoundation
import Foundation
@preconcurrency import Speech

/// The fallback when the original French recognizer cannot run locally.
/// Asset installation and microphone capture are deliberately separate.
final class VoiceFrench: Sendable {
    enum Status { case unsupported, missing, downloading, installed }
    enum Event: Sendable {
        case words(String)
        case complete(review: Bool)
        case failed
    }
    typealias Update = @MainActor @Sendable (Event) -> Void
    private enum Failure: Error { case format, backlog }

    static func status(locale: Locale, install: Bool = false) async throws -> Status {
        guard #available(iOS 26, *),
            let french = await DictationTranscriber.supportedLocale(equivalentTo: locale),
            french.language.languageCode == locale.language.languageCode
        else { return .unsupported }
        let module = DictationTranscriber(locale: french, preset: .progressiveShortDictation)
        var status = await AssetInventory.status(forModules: [module])
        if install && status == .supported {
            try Task.checkCancellation()
            if let request = try await AssetInventory.assetInstallationRequest(supporting: [module]) {
                try Task.checkCancellation()
                try await request.downloadAndInstall()
            }
            status = await AssetInventory.status(forModules: [module])
        }
        switch status {
        case .installed: return .installed
        case .supported: return .missing
        case .downloading: return .downloading
        default: return .unsupported
        }
    }

    private typealias Frames = AsyncThrowingStream<[Float], Error>
    private let frames: Frames.Continuation
    private let worker: Task<Void, Never>

    init(locale: Locale, sampleRate: Double, update: @escaping Update) {
        // The capture tap owns the source memory until it returns. Copy a
        // single channel into a bounded queue. Resample off the audio thread.
        let feed = Frames.makeStream(bufferingPolicy: .bufferingOldest(96))
        frames = feed.continuation
        worker = Task.detached(priority: .userInitiated) {
            do {
                guard #available(iOS 26, *),
                    let french = await DictationTranscriber.supportedLocale(equivalentTo: locale)
                else { throw Failure.format }
                try await Self.run(feed.stream, locale: french, sampleRate: sampleRate, update: update)
            } catch {
                if !Task.isCancelled { await update(.failed) }
            }
        }
    }
    func append(_ buffer: UnsafePointer<Float>, count: Int) {
        let samples = Array(UnsafeBufferPointer(start: buffer, count: count))
        if case .dropped = frames.yield(samples) { frames.finish(throwing: Failure.backlog) }
    }
    func finish() { frames.finish() }
    func cancel() {
        worker.cancel()
        frames.finish()
    }

    @available(iOS 26, *)
    private static func run(_ audio: Frames, locale: Locale, sampleRate: Double, update: @escaping Update)
        async throws
    {
        var preset = DictationTranscriber.Preset.progressiveShortDictation
        preset.attributeOptions.insert(.transcriptionConfidence)
        let module = DictationTranscriber(locale: locale, preset: preset)
        guard await AssetInventory.status(forModules: [module]) == .installed,
            let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [module]),
            let source = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1),
            let converter = AVAudioConverter(from: source, to: format)
        else { throw Failure.format }
        converter.primeMethod = .none
        let analyzer = SpeechAnalyzer(modules: [module])
        let inputs = AsyncStream<AnalyzerInput>.makeStream(bufferingPolicy: .bufferingOldest(96))
        try Task.checkCancellation()
        try await analyzer.start(inputSequence: inputs.stream)
        let results = Task {
            var committed = ""
            var pending = ""
            var scores: [Float] = []
            do {
                for try await result in module.results {
                    try Task.checkCancellation()
                    let text = String(result.text.characters)
                    pending = text
                    if result.isFinal {
                        committed += text
                        pending = ""
                        scores += result.text.runs.compactMap { run in
                            run.transcriptionConfidence.map(Float.init)
                        }
                    }
                    await update(.words(committed + pending))
                }
                let review = VoiceEndpoint.needsReview(isFinal: pending.isEmpty, confidences: scores)
                await update(.complete(review: review))
            } catch {
                if !Task.isCancelled { await update(.failed) }
            }
        }
        do {
            func enqueue(_ samples: [Float]?) throws {
                let buffer = try convert(samples, using: converter)
                if buffer.frameLength > 0,
                    case .dropped = inputs.continuation.yield(AnalyzerInput(buffer: buffer))
                {
                    throw Failure.backlog
                }
            }
            for try await samples in audio {
                try Task.checkCancellation()
                try enqueue(samples)
            }
            try Task.checkCancellation()
            try enqueue(nil)  // Flush the converter's final, partially filled packet.
            inputs.continuation.finish()
            try await analyzer.finalizeAndFinishThroughEndOfInput()
            await results.value
        } catch {
            results.cancel()
            inputs.continuation.finish()
            await analyzer.cancelAndFinishNow()
            throw error
        }
    }

    private static func convert(_ samples: [Float]?, using converter: AVAudioConverter) throws
        -> AVAudioPCMBuffer
    {
        let source = converter.inputFormat
        let target = converter.outputFormat
        let input = try samples.map { samples in
            guard
                let input = AVAudioPCMBuffer(
                    pcmFormat: source, frameCapacity: AVAudioFrameCount(samples.count)),
                let channel = input.floatChannelData?[0]
            else { throw Failure.format }
            channel.update(from: samples, count: samples.count)
            input.frameLength = input.frameCapacity
            return input
        }
        let capacity =
            samples.map { ceil(Double($0.count) * target.sampleRate / source.sampleRate) + 32 } ?? 8192
        guard let output = AVAudioPCMBuffer(pcmFormat: target, frameCapacity: AVAudioFrameCount(capacity))
        else { throw Failure.format }
        var supplied = false
        var error: NSError?
        let status = converter.convert(to: output, error: &error) { _, state in
            guard let input else {
                state.pointee = .endOfStream
                return nil
            }
            guard !supplied else {
                state.pointee = .noDataNow
                return nil
            }
            supplied = true
            state.pointee = .haveData
            return input
        }
        guard error == nil, status != .error else { throw Failure.format }
        return output
    }
}
