import AVFoundation
import Combine
import UIKit

enum CaptureCamera: String, CaseIterable, Identifiable {
    case front, rear
    var id: String { rawValue }
    var title: String { self == .front ? "Front · live feedback" : "Rear · capture experiment" }
    var position: AVCaptureDevice.Position { self == .front ? .front : .back }
}

struct CaptureResult {
    var payload: MeasurementPayload
    var recordingURL: URL?
}

/// All capture, tracking, and writer state is confined to captureQueue.
final class CameraController: NSObject, ObservableObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    let session = AVCaptureSession()
    private let captureQueue = DispatchQueue(label: "practica.capture", qos: .userInitiated)
    @Published var errorMessage: String?
    @Published var cameraReady = false
    @Published private(set) var cameraFacing: CaptureCamera = .front
    private var selectedFacing: CaptureCamera = .front
    private var finishing = false
    @Published var recording = false
    @Published var imageAspect = 16.0 / 9
    @Published var formatDescription = "Camera not started"
    @Published var tips: [TipObservation] = []
    @Published var trails: [String: [CGPoint]] = [:]
    @Published var elapsed = 0.0
    @Published var processingMS = 0.0
    private var trackers = ["left": TemplateTracker(), "right": TemplateTracker()]
    private var pendingSeeds: [String: CGPoint] = [:]
    private var pixels = [UInt8]()
    private var firstPTS: CMTime?
    private var lastPTS: CMTime?
    private var lastSample = -1.0
    private var lastPublishedPTS = -1.0
    private var frames = 0, dropped = 0
    private var observations = [TipObservation]()
    private var startedAt: Date?
    private var selectedBPM = 80
    private var calibration: [String: JSONValue] = [:]
    private var completion: ((CaptureResult) -> Void)?
    private var writer: AVAssetWriter?
    private var writerInput: AVAssetWriterInput?
    private var recordingURL: URL?
    private var preserve = false
    private var recordingFailure: String?
    private var writerDroppedFrames = 0, writerFrameCount = 0
    private var thermalStates = [JSONValue]()
    private var thermalChangesOmitted = 0
    private var lastThermalState: Int?
    private var activeFPS = 0.0
    private var dimensions = CMVideoDimensions(width: 1920, height: 1080)
    private var sessionID = UUID()
    private var history: [String: [CGPoint]] = [:]
    private var processingMaxMS = 0.0
    private var captureObserver: NSObjectProtocol?

    override init() {
        super.init()
        if AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .front) == nil {
            selectedFacing = .rear; cameraFacing = .rear
        }
        captureObserver = NotificationCenter.default.addObserver(forName: .AVCaptureSessionWasInterrupted,
            object: session, queue: .main) { [weak self] _ in self?.finish(reason: "capture_interrupted") }
    }
    deinit { if let captureObserver = captureObserver { NotificationCenter.default.removeObserver(captureObserver) } }

    func startCamera() {
        AVCaptureDevice.requestAccess(for: .video) { [weak self] granted in
            guard let self = self else { return }
            guard granted else { self.report("Allow camera access in Settings to capture practice."); return }
            self.captureQueue.async {
                do {
                    if self.session.inputs.isEmpty { try self.configure() }
                    self.session.startRunning()
                    DispatchQueue.main.async { self.cameraReady = true }
                } catch {
                    // A failed configuration must not leave an input that bypasses retry.
                    self.session.beginConfiguration()
                    for input in self.session.inputs { self.session.removeInput(input) }
                    for output in self.session.outputs { self.session.removeOutput(output) }
                    self.session.commitConfiguration()
                    DispatchQueue.main.async { self.cameraReady = false; self.formatDescription = "Camera unavailable" }
                    self.report("\(self.selectedFacing.title): \(error.localizedDescription)")
                }
            }
        }
    }
    func selectCamera(_ facing: CaptureCamera) {
        captureQueue.async {
            guard self.startedAt == nil, !self.finishing, self.selectedFacing != facing else { return }
            self.session.stopRunning()
            self.session.beginConfiguration()
            for input in self.session.inputs { self.session.removeInput(input) }
            for output in self.session.outputs { self.session.removeOutput(output) }
            self.session.commitConfiguration()
            self.selectedFacing = facing
            self.trackers = ["left": TemplateTracker(), "right": TemplateTracker()]
            self.pendingSeeds.removeAll(); self.history.removeAll(); self.lastPublishedPTS = -1
            DispatchQueue.main.async {
                self.cameraFacing = facing; self.cameraReady = false
                self.formatDescription = "Starting camera…"; self.tips = []; self.trails = [:]
                self.startCamera()
            }
        }
    }
    private func configure() throws {
        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: selectedFacing.position) else {
            throw CaptureError.message("The selected wide camera is unavailable on this device.")
        }
        session.beginConfiguration()
        defer { session.commitConfiguration() }
        session.sessionPreset = .inputPriority
        let input = try AVCaptureDeviceInput(device: device)
        guard session.canAddInput(input) else { throw CaptureError.message("Camera input unavailable.") }
        session.addInput(input)
        let output = AVCaptureVideoDataOutput()
        output.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
        output.alwaysDiscardsLateVideoFrames = true
        output.setSampleBufferDelegate(self, queue: captureQueue)
        guard session.canAddOutput(output) else { throw CaptureError.message("Video sample output unavailable.") }
        session.addOutput(output)
        if let connection = output.connection(with: .video), connection.isVideoOrientationSupported {
            connection.videoOrientation = .landscapeRight
            if connection.isVideoMirroringSupported {
                connection.automaticallyAdjustsVideoMirroring = false
                connection.isVideoMirrored = false
            }
        }
        // Enumerate hardware modes. Never infer capabilities from the phone model name.
        let candidates = device.formats.filter {
            let d = CMVideoFormatDescriptionGetDimensions($0.formatDescription)
            return d.width <= 1920 && d.width >= 640 && d.height <= 1080
                && abs(Double(d.width) / Double(d.height) - 16.0 / 9) < 0.02
                && $0.videoSupportedFrameRateRanges.contains { $0.minFrameRate <= 120 && $0.maxFrameRate >= 30 }
        }
        guard let format = candidates.max(by: { modeScore($0) < modeScore($1) }) else {
            throw CaptureError.message("No supported 16:9 camera mode is available.")
        }
        let ranges = format.videoSupportedFrameRateRanges.filter { $0.minFrameRate <= 120 && $0.maxFrameRate >= 30 }
        guard let range = ranges.max(by: { min(120, $0.maxFrameRate) < min(120, $1.maxFrameRate) }) else {
            throw CaptureError.message("Requested frame duration is not supported.")
        }
        let desiredFPS = min(120, range.maxFrameRate)
        // Preserve the device's rational frame duration for fractional rates such as 59.94.
        let frameDuration = desiredFPS == range.maxFrameRate ? range.minFrameDuration : CMTime(value: 1, timescale: 120)
        guard CMTimeCompare(frameDuration, range.minFrameDuration) >= 0,
              CMTimeCompare(frameDuration, range.maxFrameDuration) <= 0 else {
            throw CaptureError.message("Requested frame duration is outside the device's supported range.")
        }
        activeFPS = 1 / CMTimeGetSeconds(frameDuration)
        try device.lockForConfiguration()
        device.activeFormat = format
        device.activeVideoMinFrameDuration = frameDuration
        device.activeVideoMaxFrameDuration = frameDuration
        device.unlockForConfiguration()
        dimensions = CMVideoFormatDescriptionGetDimensions(format.formatDescription)
        let label = "\(selectedFacing.rawValue.capitalized) · \(dimensions.width) × \(dimensions.height), requested \(String(format: "%.2f", activeFPS)) fps"
        DispatchQueue.main.async { self.formatDescription = label; self.imageAspect = Double(self.dimensions.width) / Double(self.dimensions.height) }
    }
    private func modeScore(_ format: AVCaptureDevice.Format) -> Double {
        let d = CMVideoFormatDescriptionGetDimensions(format.formatDescription)
        let ranges = format.videoSupportedFrameRateRanges.filter { $0.minFrameRate <= 120 && $0.maxFrameRate >= 30 }
        return (ranges.map { min(120, $0.maxFrameRate) }.max() ?? 0) * 10000000 + Double(d.width * d.height)
    }
    func stopCamera() {
        finish(reason: "camera_stopped")
        captureQueue.async { self.session.stopRunning(); DispatchQueue.main.async { self.cameraReady = false } }
    }
    func seed(hand: String, at point: CGPoint) {
        captureQueue.async { self.pendingSeeds[hand] = point }
    }
    func resetTracking() {
        captureQueue.async {
            self.trackers = ["left": TemplateTracker(), "right": TemplateTracker()]
            self.pendingSeeds.removeAll(); self.history.removeAll()
            DispatchQueue.main.async { self.tips = []; self.trails = [:] }
        }
    }
    func begin(bpm: Int, calibration: [String: JSONValue], preserve: Bool,
               completion: @escaping (CaptureResult) -> Void) {
        captureQueue.async {
            guard self.startedAt == nil, !self.finishing, self.session.isRunning else { return }
            self.startedAt = Date(); self.firstPTS = nil; self.lastPTS = nil
            self.sessionID = UUID(); self.frames = 0; self.dropped = 0
            self.lastSample = -1; self.observations = []; self.selectedBPM = bpm
            self.calibration = calibration; self.preserve = preserve
            self.completion = completion; self.processingMaxMS = 0
            self.recordingFailure = nil; self.recordingURL = nil
            self.writerDroppedFrames = 0; self.writerFrameCount = 0
            self.thermalStates = []; self.lastThermalState = nil; self.thermalChangesOmitted = 0
            DispatchQueue.main.async { self.recording = true; self.elapsed = 0 }
        }
    }
    func finish(reason: String = "member_stopped") {
        captureQueue.async { self.finishOnQueue(reason: reason) }
    }
    private func finishOnQueue(reason: String) {
        guard let startedAt = startedAt, let completion = completion else { return }
        self.startedAt = nil; self.completion = nil; self.finishing = true
        let duration = firstPTS.flatMap { first in lastPTS.map { CMTimeGetSeconds(CMTimeSubtract($0, first)) } } ?? 0
        var metadata: [String: JSONValue] = [
            "algorithm_version": .string("template-baseline-0.1"),
            "camera_facing": .string(selectedFacing.rawValue), "video_mirrored": .bool(false), "clock_basis": .string("CMSampleBuffer.presentationTimeStamp"),
            "requested_fps": .number(activeFPS), "received_frames": .number(Double(frames)),
            "dropped_frames": .number(Double(dropped)), "sampled_observations": .number(Double(observations.count)),
            "observation_sample_hz_per_hand": .number(5), "stop_reason": .string(reason),
            "processing_max_ms": .number(processingMaxMS), "thermal_state_at_end": .number(Double(ProcessInfo.processInfo.thermalState.rawValue)),
            "device_model": .string(UIDevice.current.model), "os_version": .string(UIDevice.current.systemVersion),
            "width": .number(Double(dimensions.width)), "height": .number(Double(dimensions.height)),
            "confidence_semantics": .string("uncalibrated template similarity, not probability"),
            "strike_detection": .string("unavailable"), "physical_height": .string("unvalidated"),
            "audio_recorded": .bool(false), "preserve_recording": .bool(preserve),
            "writer_dropped_frames": .number(Double(writerDroppedFrames)),
            "writer_frame_count": .number(Double(writerFrameCount)),
            "thermal_state_changes": .array(thermalStates),
            "thermal_changes_omitted": .number(Double(thermalChangesOmitted)),
            "recording_time_origin_seconds": .number(0),
            "recording_alignment": .string("writer starts at first capture PTS; independently unvalidated")
        ]
        if duration > 0 { metadata["delivered_fps"] = .number(Double(max(0, frames - 1)) / duration) }
        if let failure = recordingFailure { metadata["recording_error"] = .string(failure) }
        let payload = MeasurementPayload(clientSessionID: sessionID, startedAt: startedAt,
            durationSeconds: duration, bpm: selectedBPM, captureMetadata: metadata,
            calibration: calibration, observations: observations)
        let writer = self.writer, url = recordingURL
        self.firstPTS = nil; self.lastPTS = nil
        self.writer = nil
        if writer?.status == .writing { writerInput?.markAsFinished() }
        self.writerInput = nil
        let deliver: (URL?, String, String?) -> Void = { recordingURL, outcome, failure in
            var finalPayload = payload
            finalPayload.captureMetadata["recording_outcome"] = .string(outcome)
            if let failure = failure { finalPayload.captureMetadata["recording_error"] = .string(failure) }
            if recordingURL == nil { finalPayload.captureMetadata.removeValue(forKey: "recording_time_origin_seconds") }
            self.captureQueue.async { self.finishing = false }
            DispatchQueue.main.async { self.recording = false; completion(CaptureResult(payload: finalPayload, recordingURL: recordingURL)) }
        }
        if let writer = writer, writer.status == .writing {
            writer.finishWriting {
                let success = writer.status == .completed
                deliver(success ? url : nil, success ? "completed" : "failed", writer.error?.localizedDescription)
            }
        } else { deliver(nil, preserve ? "failed" : "not_requested", writer?.error?.localizedDescription ?? recordingFailure) }
    }
    func captureOutput(_ output: AVCaptureOutput, didDrop sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        if startedAt != nil { dropped += 1 }
    }
    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        let workStart = CACurrentMediaTime()
        guard let image = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        let pts = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
        let ptsSeconds = CMTimeGetSeconds(pts)
        guard ptsSeconds.isFinite else {
            if startedAt != nil { finishOnQueue(reason: "invalid_capture_timestamp") }
            return
        }
        if startedAt != nil, let last = lastPTS {
            let gap = CMTimeGetSeconds(CMTimeSubtract(pts, last))
            if gap <= 0 || gap > 1 {
                finishOnQueue(reason: gap <= 0 ? "capture_timestamp_regression" : "capture_timestamp_gap")
                return
            }
        }
        let width = 256, height = 144
        CVPixelBufferLockBaseAddress(image, .readOnly)
        guard let base = CVPixelBufferGetBaseAddress(image) else { CVPixelBufferUnlockBaseAddress(image, .readOnly); return }
        let stride = CVPixelBufferGetBytesPerRow(image), sourceWidth = CVPixelBufferGetWidth(image), sourceHeight = CVPixelBufferGetHeight(image)
        let bytes = base.assumingMemoryBound(to: UInt8.self)
        pixels = [UInt8](repeating: 0, count: width * height)
        for y in 0..<height { for x in 0..<width {
            let i = (y * sourceHeight / height) * stride + (x * sourceWidth / width) * 4
            pixels[y * width + x] = UInt8((Int(bytes[i]) * 29 + Int(bytes[i + 1]) * 150 + Int(bytes[i + 2]) * 77) >> 8)
        } }
        CVPixelBufferUnlockBaseAddress(image, .readOnly)
        for (hand, point) in pendingSeeds {
            _ = trackers[hand]?.seed(x: point.x, y: point.y, pixels: pixels, width: width, height: height)
        }
        pendingSeeds.removeAll()
        if startedAt != nil {
            if firstPTS == nil { firstPTS = pts }
            lastPTS = pts; frames += 1
            if preserve { appendVideo(sampleBuffer, pts: pts) }
        }
        let t = firstPTS.map { CMTimeGetSeconds(CMTimeSubtract(pts, $0)) } ?? 0
        if startedAt != nil {
            let thermal = ProcessInfo.processInfo.thermalState.rawValue
            if thermal != lastThermalState {
                if thermalStates.count < 64 {
                    thermalStates.append(.object(["t_seconds": .number(t), "state": .number(Double(thermal))]))
                } else { thermalChangesOmitted += 1 }
                lastThermalState = thermal
            }
        }
        var current = [TipObservation]()
        for hand in ["left", "right"] {
            if let match = trackers[hand]?.track(pixels: pixels, width: width, height: height) {
                current.append(TipObservation(tSeconds: t, hand: hand, x: match.x, y: match.y, confidence: match.similarity))
                history[hand, default: []].append(CGPoint(x: match.x, y: match.y))
                if history[hand]!.count > 24 { history[hand]!.removeFirst() }
            } else {
                current.append(TipObservation(tSeconds: t, hand: hand, missingReason: "not_seeded_or_tracking_lost"))
                history[hand] = []
            }
        }
        if startedAt != nil, t - lastSample >= 0.2 {
            observations.append(contentsOf: current); lastSample = t
        }
        let ms = (CACurrentMediaTime() - workStart) * 1000
        if startedAt != nil { processingMaxMS = max(processingMaxMS, ms) }
        if ptsSeconds - lastPublishedPTS >= 0.05 {
            lastPublishedPTS = ptsSeconds
            let trailSnapshot = history, captureActive = startedAt != nil
            DispatchQueue.main.async {
                self.tips = current; self.trails = trailSnapshot
                if captureActive { self.elapsed = t }
                self.processingMS = ms
            }
        }
        if startedAt != nil && t >= 1799 { finishOnQueue(reason: "30_minute_limit") }
    }
    private func appendVideo(_ sample: CMSampleBuffer, pts: CMTime) {
        do {
            if writer == nil && recordingFailure == nil {
                let url = FileManager.default.temporaryDirectory.appendingPathComponent("\(sessionID.uuidString).mov")
                let writer = try AVAssetWriter(outputURL: url, fileType: .mov)
                let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
                    AVVideoCodecKey: AVVideoCodecType.h264,
                    AVVideoWidthKey: Int(dimensions.width), AVVideoHeightKey: Int(dimensions.height),
                    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 8_000_000,
                        AVVideoExpectedSourceFrameRateKey: activeFPS]
                ])
                input.expectsMediaDataInRealTime = true
                guard writer.canAdd(input) else { throw CaptureError.message("Recording format unavailable.") }
                writer.add(input)
                guard writer.startWriting() else { throw writer.error ?? CaptureError.message("Recording could not start.") }
                writer.startSession(atSourceTime: pts)
                self.writer = writer; writerInput = input; recordingURL = url
            }
            if let input = writerInput {
                if input.isReadyForMoreMediaData {
                    guard input.append(sample) else { throw writer?.error ?? CaptureError.message("Video frame could not be written.") }
                    writerFrameCount += 1
                } else { writerDroppedFrames += 1 }
            }
        } catch { recordingFailure = error.localizedDescription; report("Recording failed; measurements continue. \(error.localizedDescription)") }
    }
    private func report(_ message: String) { DispatchQueue.main.async { self.errorMessage = message } }
}

enum CaptureError: LocalizedError {
    case message(String)
    var errorDescription: String? { if case .message(let value) = self { return value }; return nil }
}
