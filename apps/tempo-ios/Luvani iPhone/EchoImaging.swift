import Foundation
import ImageIO
import CoreML
@preconcurrency import Vision
import CoreGraphics

// ImageIO bakes EXIF orientation into a bounded raster. Only the raster and
// its small display copy survive decoding. The original bytes are never saved.
struct EchoFrame: @unchecked Sendable {
    let source: CGImage
    let preview: CGImage
}

struct EchoReading: Sendable {
    struct Line: Sendable {
        let text: String
        let confident: Bool
    }
    var lines: [Line] = []
    struct Object: Sendable {
        let name: String
        let confidence: Float
    }
    var objects: [Object] = []
    var containsPeople = false
    // Only set by a completed Vision classification. Empty results and
    // failures must remain distinguishable to the conversation router.
    var objectsChecked = false
    var lacksDetail = false
    var failed = false
}

enum EchoImageError: Error { case invalid, tooLarge }

actor EchoImaging {
    static let shared = EchoImaging()
    static let byteLimit = 32 * 1024 * 1024

    func prepare(_ bytes: Data) throws -> EchoFrame {
        try Task.checkCancellation()
        guard bytes.count <= Self.byteLimit else { throw EchoImageError.tooLarge }
        guard !bytes.isEmpty,
              let source = CGImageSourceCreateWithData(bytes as CFData, [kCGImageSourceShouldCache:false] as CFDictionary),
              CGImageSourceGetCount(source) > 0 else { throw EchoImageError.invalid }
        let index = CGImageSourceGetPrimaryImageIndex(source)
        guard let meta = CGImageSourceCopyPropertiesAtIndex(source,index,nil) as? [CFString:Any],
              let w = meta[kCGImagePropertyPixelWidth] as? Int,
              let h = meta[kCGImagePropertyPixelHeight] as? Int,
              w > 0, h > 0 else { throw EchoImageError.invalid }
        guard max(w,h) <= 22000, w*h <= 100_000_000 else { throw EchoImageError.tooLarge }
        let opts = [kCGImageSourceCreateThumbnailFromImageAlways:true,
                    kCGImageSourceCreateThumbnailWithTransform:true,
                    kCGImageSourceShouldCacheImmediately:true,
                    kCGImageSourceThumbnailMaxPixelSize:1800] as [CFString:Any]
        guard let oriented = CGImageSourceCreateThumbnailAtIndex(source,index,opts as CFDictionary)
            else { throw EchoImageError.invalid }
        return try frame(oriented)
    }

    // Unit coordinates are relative to the oriented image, with a top-left origin.
    func crop(_ original: EchoFrame, to region: CGRect) throws -> EchoFrame {
        let width = CGFloat(original.source.width), height = CGFloat(original.source.height)
        let rect = CGRect(x:region.minX*width, y:region.minY*height, width:region.width*width,
                          height:region.height*height).integral.intersection(CGRect(x:0,y:0,width:width,height:height))
        guard rect.width >= 8, rect.height >= 8, let part = original.source.cropping(to:rect)
            else { throw EchoImageError.invalid }
        return try frame(part)
    }

    private func frame(_ image: CGImage) throws -> EchoFrame {
        try Task.checkCancellation()
        let ratio = min(1, 560.0 / Double(max(image.width,image.height)))
        let w = max(1, Int(Double(image.width)*ratio))
        let h = max(1, Int(Double(image.height)*ratio))
        guard let context = CGContext(data:nil, width:w, height:h, bitsPerComponent:8, bytesPerRow:0,
                                      space:CGColorSpaceCreateDeviceRGB(),
                                      bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)
        else { throw EchoImageError.invalid }
        context.interpolationQuality = .medium
        context.draw(image,in:CGRect(x:0,y:0,width:w,height:h))
        guard let preview = context.makeImage() else { throw EchoImageError.invalid }
        return EchoFrame(source:image,preview:preview)
    }

    // The retry only checks the selected raster. OCR and any learner edits stay intact.
    nonisolated func recheck(_ frame: EchoFrame) async throws -> EchoReading {
        try Task.checkCancellation()
        guard Self.hasDetail(frame.preview) else { return EchoReading(lacksDetail:true) }
        return try await EchoVision.objects.classify(frame)
    }

    nonisolated func read(_ frame: EchoFrame,
        onObjects: @escaping @Sendable (EchoReading) async -> Void = { _ in }) async throws -> EchoReading {
        guard Self.hasDetail(frame.preview) else { return EchoReading(lacksDetail:true) }
        async let words = EchoVision.words.read(frame)
        async let objects = EchoVision.objects.classify(frame)
        let visual = try await objects
        try Task.checkCancellation()
        await onObjects(visual)
        var reading = try await words
        reading.objects = visual.objects
        reading.containsPeople = visual.containsPeople
        reading.objectsChecked = visual.objectsChecked
        reading.failed = reading.failed && visual.failed
        return reading
    }
    // Do not ask a generator to invent an object in a blank, covered or
    // blown-out frame. This conservative check rejects only near-flat images.
    static func hasDetail(_ image: CGImage) -> Bool {
        let side = 48
        guard let sample = CGContext(data:nil,width:side,height:side,bitsPerComponent:8,bytesPerRow:side,
            space:CGColorSpaceCreateDeviceGray(),bitmapInfo:CGImageAlphaInfo.none.rawValue),
              let storage = sample.data else { return true }
        sample.interpolationQuality = .medium
        sample.draw(image,in:CGRect(x:0,y:0,width:side,height:side))
        let bytes = UnsafeBufferPointer(start:storage.assumingMemoryBound(to:UInt8.self),count:side*side)
        return withExtendedLifetime(sample) { Int(bytes.max() ?? 255) - Int(bytes.min() ?? 0) >= 10 }
    }

}

// Vision can cold-start a model. Keep blocking requests off the cooperative
// executor and off the decode path, including when a learner retakes a photo.
private actor EchoVision {
    static let words = EchoVision()
    static let objects = EchoVision()
    nonisolated let executor = DispatchSerialQueue(label:"studio.luvani.vision",qos:.userInitiated)
    nonisolated var unownedExecutor: UnownedSerialExecutor { executor.asUnownedSerialExecutor() }

    private func onCPU(_ request:VNRequest) -> Bool {
        guard let device = try? request.supportedComputeStageDevices[.main]?.first(where:{
            if case .cpu = $0 { return true }
            return false
        }) else { return false }
        request.setComputeDevice(device,for:.main)
        return true
    }

    func read(_ frame: EchoFrame, fallback:Bool = false) async throws -> EchoReading {
        try Task.checkCancellation()
        let words = VNRecognizeTextRequest()
        if fallback && !onCPU(words) { return EchoReading(failed:true) }
        words.recognitionLevel = .accurate
        words.recognitionLanguages = ["fr-FR","en-US"]
        words.usesLanguageCorrection = true
        words.minimumTextHeight = 0.012
        var reading = EchoReading()
        let handler = VNImageRequestHandler(cgImage:frame.source,orientation:.up,options:[:])
        do {
            try await withTaskCancellationHandler(operation:{
                try handler.perform([words])
            },onCancel:{ DispatchQueue.global(qos:.userInitiated).async { words.cancel() } })
            try Task.checkCancellation()
            var seen = Set<String>()
            for observation in words.results ?? [] {
                guard let hit = observation.topCandidates(1).first else { continue }
                let line = hit.string.trimmingCharacters(in:.whitespacesAndNewlines)
                guard line.count <= 140, line.rangeOfCharacter(from:.letters) != nil,
                      seen.insert(line.lowercased()).inserted else { continue }
                reading.lines.append(.init(text:line, confident:hit.confidence >= 0.65))
                if reading.lines.count == 24 { break }
            }
        } catch {
            try Task.checkCancellation()
            if !fallback { return try await read(frame,fallback:true) }
            reading.failed = true
        }
        return reading
    }

    func classify(_ frame: EchoFrame, fallback:Bool = false) async throws -> EchoReading {
        try Task.checkCancellation()
        let request = VNClassifyImageRequest()
        if fallback && !onCPU(request) { return EchoReading(failed:true) }
        var result = EchoReading()
        do {
            try await withTaskCancellationHandler(operation:{
                try VNImageRequestHandler(cgImage:frame.preview,options:[:]).perform([request])
            },onCancel:{ DispatchQueue.global(qos:.userInitiated).async { request.cancel() } })
            try Task.checkCancellation()
            guard let labels = request.results else { return EchoReading(failed:true) }
            result.objectsChecked = true
            result.containsPeople = labels.contains {
                $0.confidence >= 0.28 && Self.humanLabels.contains($0.identifier)
            }
            for option in labels.prefix(32) where option.confidence >= 0.28 {
                guard !Self.humanLabels.contains(option.identifier), !Self.omit.contains(option.identifier) else { continue }
                let name = option.identifier.replacingOccurrences(of:"_",with:" ")
                result.objects.append(.init(name:name,confidence:option.confidence))
            }
        } catch {
            try Task.checkCancellation()
            if !fallback { return try await classify(frame,fallback:true) }
            result.failed = true
        }
        return result
    }

    // Suppress broad parent classes, sensitive content and personal attributes.
    private static let humanLabels:Set<String> = [
        "people","person","human","male","female","adult","child","baby","boy","girl","crowd",
        "man","woman","face","portrait","human_face","selfie"
    ]
    private static let omit:Set<String> = [
        "machine","structure","consumer_electronics","food","drink","tableware","wood_processed",
        "liquid","group","skin","hand","hair","body_part","head",
        "indoor","outdoor","night_sky","furniture","material","room","clothing","equipment","still_life","animal",
        "screenshot","document","identity_document","paper","text","writing","art","office_supplies",
        "vehicle","land_vehicle","sign","street_sign","sky","pattern","illustration","medical_instrument"
    ]
}
