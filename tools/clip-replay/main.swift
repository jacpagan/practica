import Foundation
import AVFoundation
import CoreImage

struct Point: Codable { let x: Double; let y: Double }
struct Request: Decodable {
    let video_path: String
    let start_seconds: Double
    let left: Point
    let right: Point
}
struct Candidate: Encodable {
    var x: Double?
    var y: Double?
    var confidence: Double?
    var missing_reason: String?
    let provenance = "inferred"
}
struct Frame: Encodable {
    let frame_index: Int
    let t_seconds: Double
    var left: Candidate
    var right: Candidate
}
struct ClipError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}
func fail(_ message: String) -> ClipError { ClipError(message: message) }
func emit(_ object: [String: Any]) throws {
    let data = try JSONSerialization.data(withJSONObject: object, options: [.sortedKeys])
    FileHandle.standardOutput.write(data)
    FileHandle.standardOutput.write(Data([10]))
}

func analyze(_ request: Request) throws {
    guard request.start_seconds.isFinite, request.start_seconds >= 0,
          [request.left, request.right].allSatisfy({ $0.x.isFinite && $0.y.isFinite && (0...1).contains($0.x) && (0...1).contains($0.y) }) else {
        throw fail("Choose two points inside the video and a finite start time.")
    }
    let asset = AVURLAsset(url: URL(fileURLWithPath: request.video_path))
    guard let track = asset.tracks(withMediaType: .video).first else { throw fail("No readable video track.") }
    let duration = CMTimeGetSeconds(asset.duration)
    guard duration.isFinite, duration > 0, duration <= 120, request.start_seconds < duration else {
        throw fail("Use a video no longer than two minutes and select a frame before its end.")
    }
    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    output.alwaysCopiesSampleData = false
    guard reader.canAdd(output) else { throw fail("This video format cannot be decoded.") }
    reader.add(output)
    guard reader.startReading() else { throw fail("Video decoding could not start.") }
    let context = CIContext(options: [.cacheIntermediates: false])
    var trackers = ["left": TemplateTracker(), "right": TemplateTracker()]
    var frames = [Frame]()
    var sourceIndex = 0, priorTime: Double?, gaps = 0
    var width = 0, height = 0
    var targetBuffer: CVPixelBuffer?
    let nominalFPS = Double(track.nominalFrameRate)
    let displayTransform = track.preferredTransform
    let gapLimit = max(0.1, nominalFPS > 0 ? 3 / nominalFPS : 0.1)
    let started = Date()
    var lastProgress = Date.distantPast
    while reader.status == .reading {
        var reachedEnd = false
        try autoreleasepool {
            guard let sample = output.copyNextSampleBuffer() else { reachedEnd = true; return }
            sourceIndex += 1
            guard sourceIndex <= 30000 else { throw fail("This experiment is limited to 30,000 source frames.") }
            let t = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sample))
            guard t.isFinite, t >= 0 else { throw fail("The source has invalid frame timestamps.") }
            if let previous = priorTime, t <= previous { throw fail("The source has duplicate or regressing frame timestamps.") }
            let gap = priorTime.map { t - $0 > gapLimit } ?? false
            priorTime = t
            if t < request.start_seconds { return }
            guard let buffer = CMSampleBufferGetImageBuffer(sample) else { throw fail("A decoded frame has no pixels.") }
            // Movie display matrices use top-left coordinates; Core Image uses bottom-left.
            // Convert both sides of the matrix so portrait rotations match browser playback.
            let source = CIImage(cvPixelBuffer: buffer)
            let topLeft = source.transformed(by: CGAffineTransform(a: 1, b: 0, c: 0, d: -1, tx: 0, ty: source.extent.height))
                .transformed(by: displayTransform)
            let displayBounds = topLeft.extent
            let oriented = topLeft.transformed(by: CGAffineTransform(translationX: -displayBounds.minX, y: -displayBounds.minY))
                .transformed(by: CGAffineTransform(a: 1, b: 0, c: 0, d: -1, tx: 0, ty: displayBounds.height))
            let bounds = oriented.extent
            guard bounds.width > 0, bounds.height > 0 else { throw fail("Invalid image dimensions.") }
            if targetBuffer == nil {
                let scale = 256 / max(bounds.width, bounds.height)
                width = max(8, Int((bounds.width * scale).rounded()))
                height = max(8, Int((bounds.height * scale).rounded()))
                guard CVPixelBufferCreate(kCFAllocatorDefault, width, height, kCVPixelFormatType_32BGRA, nil, &targetBuffer) == kCVReturnSuccess else {
                    throw fail("Could not allocate the tracking image.")
                }
            }
            let normalized = oriented.transformed(by: CGAffineTransform(translationX: -bounds.minX, y: -bounds.minY))
                .transformed(by: CGAffineTransform(scaleX: CGFloat(width) / bounds.width, y: CGFloat(height) / bounds.height))
            let target = targetBuffer!
            context.render(normalized, to: target)
            CVPixelBufferLockBaseAddress(target, .readOnly)
            guard let address = CVPixelBufferGetBaseAddress(target) else {
                CVPixelBufferUnlockBaseAddress(target, .readOnly); throw fail("Could not read the tracking image.")
            }
            let bytes = address.assumingMemoryBound(to: UInt8.self)
            let stride = CVPixelBufferGetBytesPerRow(target)
            var pixels = [UInt8](repeating: 0, count: width * height)
            for y in 0..<height { for x in 0..<width {
                let i = y * stride + x * 4
                pixels[y * width + x] = UInt8((Int(bytes[i]) * 29 + Int(bytes[i + 1]) * 150 + Int(bytes[i + 2]) * 77) >> 8)
            } }
            CVPixelBufferUnlockBaseAddress(target, .readOnly)
            var candidates = [String: Candidate]()
            if frames.isEmpty {
                for (hand, point) in [("left", request.left), ("right", request.right)] {
                    let seeded = trackers[hand]!.seed(x: point.x, y: point.y, pixels: pixels, width: width, height: height)
                    if !seeded { throw fail("The \(hand) seed is too flat or near the edge. Choose a visible tip with contrast.") }
                }
            } else if gap {
                gaps += 1
                for hand in ["left", "right"] { trackers[hand]!.reset() }
            }
            for hand in ["left", "right"] {
                if let match = trackers[hand]!.track(pixels: pixels, width: width, height: height) {
                    candidates[hand] = Candidate(x: match.x, y: match.y, confidence: match.similarity)
                } else {
                    candidates[hand] = Candidate(missing_reason: gap ? "timestamp_gap" : "tracking_lost_or_ambiguous")
                }
            }
            if let left = candidates["left"], let right = candidates["right"],
               let lx = left.x, let ly = left.y, let rx = right.x, let ry = right.y,
               hypot((lx - rx) * Double(width - 1), (ly - ry) * Double(height - 1)) < 6 {
                for hand in ["left", "right"] {
                    trackers[hand]!.reset()
                    candidates[hand] = Candidate(missing_reason: "overlapping_candidates")
                }
            }
            frames.append(Frame(frame_index: sourceIndex - 1, t_seconds: t, left: candidates["left"]!, right: candidates["right"]!))
            if Date().timeIntervalSince(lastProgress) > 0.5 {
                try emit(["type": "progress", "source_time": t, "duration": duration, "frames": frames.count])
                lastProgress = Date()
            }
        }
        if reachedEnd { break }
    }
    guard reader.status == .completed else {
        throw fail("Video decoding stopped before completion: \(reader.error?.localizedDescription ?? String(reader.status.rawValue)).")
    }
    guard !frames.isEmpty else { throw fail("No frames were decoded after the selected time.") }
    let frameJSON = try JSONSerialization.jsonObject(with: JSONEncoder().encode(frames))
    var summary = [String: Any]()
    for hand in ["left", "right"] {
        let present = frames.filter { (hand == "left" ? $0.left : $0.right).x != nil }.count
        let counts: [String: Any] = ["samples": frames.count, "candidate_count": present, "missing_count": frames.count - present,
                                    "candidate_coverage": Double(present) / Double(frames.count)]
        summary[hand] = counts
    }
    try emit(["type": "result", "algorithm_version": "template-baseline-0.1", "validation_status": "experimental",
              "duration_seconds": duration, "requested_start_seconds": request.start_seconds,
              "seed_time_seconds": frames[0].t_seconds, "processed_width": width, "processed_height": height,
              "source_frames_decoded": sourceIndex, "timestamp_gaps": gaps,
              "nominal_fps": nominalFPS, "analysis_seconds": Date().timeIntervalSince(started),
              "confidence_semantics": "uncalibrated template similarity, not probability",
              "physical_height": NSNull(), "strike_timing": NSNull(), "summary": summary, "frames": frameJSON])
}

do {
    guard CommandLine.arguments.count == 2 else { throw fail("Expected a local request JSON file.") }
    let data = try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))
    try analyze(JSONDecoder().decode(Request.self, from: data))
} catch {
    try? emit(["type": "error", "message": error.localizedDescription])
    exit(1)
}
