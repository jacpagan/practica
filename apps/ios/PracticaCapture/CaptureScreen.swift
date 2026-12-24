import SwiftUI
import AVFoundation

@MainActor struct CaptureScreen: View {
    @EnvironmentObject private var store: SessionStore
    @Environment(\.scenePhase) private var scenePhase
    @StateObject private var camera = CameraController()
    @State private var showSettings = false
    @State private var showHistory = false
    @State private var showAccount = false
    @State private var bpm = 80
    @State private var preserve = false
    @State private var seedHand: String?
    @State private var calibrating = false
    @State private var calibrationPoints = [CGPoint]()
    @State private var calibrationDate: Date?
    @State private var referenceInches = 6.0
    @AppStorage("overlay.tracking") private var showTracking = true
    @AppStorage("overlay.reference") private var showReference = true
    @AppStorage("overlay.height") private var showHeight = false
    @AppStorage("overlay.trails") private var showTrails = false
    @AppStorage("overlay.metronome") private var showMetronome = true
    @AppStorage("overlay.alerts") private var showAlerts = false
    @State private var metronomeStart = Date()

    var body: some View {
        VStack(spacing: 8) {
            HStack {
                Text("Práctica").font(.headline)
                Text("Experimental instrument").font(.caption).foregroundStyle(.orange)
                Spacer()
                Text(camera.formatDescription).font(.caption2)
                Text(trackingLabel).font(.caption2).foregroundStyle(.secondary)
                Button { showHistory = true } label: { Image(systemName: "clock.arrow.circlepath") }.accessibilityLabel("History")
                Button { showAccount = true } label: { Image(systemName: "person.crop.circle") }.accessibilityLabel("Account")
                Button { showSettings = true } label: { Image(systemName: "slider.horizontal.3") }.accessibilityLabel("Overlays")
            }
            GeometryReader { geometry in
                let size = fit(in: geometry.size, aspect: camera.imageAspect)
                ZStack {
                    Color.black
                    ZStack(alignment: .topLeading) {
                        CameraPreview(session: camera.session)
                        overlay(size: size)
                        Color.clear.contentShape(Rectangle()).gesture(SpatialTapGesture().onEnded { value in tapped(value.location, size: size) })
                        VStack(alignment: .leading, spacing: 4) {
                            if let hand = seedHand { Text("Tap the \(hand) stick tip. Candidates can lose identity.") }
                            if calibrating { Text(calibrationInstruction) }
                            if showHeight { Text("Physical heights unavailable · calibration unvalidated") }
                            if showAlerts { Text("Motion alerts unavailable · validation required") }
                        }.font(.caption).padding(8).background(.black.opacity(0.65)).allowsHitTesting(false)
                    }.frame(width: size.width, height: size.height)
                }.frame(width: geometry.size.width, height: geometry.size.height)
            }
            HStack(spacing: 14) {
                Button("Seed L") { seedHand = "left"; calibrating = false }
                Button("Seed R") { seedHand = "right"; calibrating = false }
                Button("Calibrate") { calibrating = true; seedHand = nil; calibrationPoints = []; calibrationDate = nil }
                    .disabled(camera.recording)
                Button("Reset") { camera.resetTracking(); seedHand = nil }.disabled(camera.recording)
                Spacer()
                Text("\(Int(camera.elapsed))s").monospacedDigit()
                Text("Analysis \(camera.processingMS, specifier: "%.1f") ms").font(.caption2)
                Button(camera.recording ? "Stop" : "Practice") {
                    if camera.recording { camera.finish() }
                    else {
                        metronomeStart = Date()
                        camera.begin(bpm: bpm, calibration: calibration, preserve: preserve) { store.save($0) }
                    }
                }.buttonStyle(.borderedProminent).tint(camera.recording ? .red : .blue).disabled(!camera.cameraReady)
            }.font(.callout)
        }
        .padding(10)
        .background(.black)
        .onAppear { camera.startCamera() }
        .onChange(of: scenePhase) { phase in
            if phase == .active { camera.startCamera() }
            else { camera.stopCamera(); calibrationDate = nil; camera.resetTracking() }
        }
        .sheet(isPresented: $showSettings) { settings }
        .sheet(isPresented: $showHistory) { HistoryScreen() }
        .sheet(isPresented: $showAccount) { AccountScreen() }
        .alert("Práctica", isPresented: Binding(get: { camera.errorMessage != nil || store.message != nil },
            set: { if !$0 { camera.errorMessage = nil; store.message = nil } })) {
            Button("OK") { camera.errorMessage = nil; store.message = nil }
        } message: { Text(camera.errorMessage ?? store.message ?? "") }
    }
    private var settings: some View {
        NavigationStack {
            Form {
                Section("Overlays") {
                    Toggle("Tip candidates", isOn: $showTracking)
                    Toggle("Image reference lines", isOn: $showReference)
                    Toggle("Numerical heights", isOn: $showHeight)
                    Toggle("Motion trails", isOn: $showTrails)
                    Toggle("Visual metronome", isOn: $showMetronome)
                    Toggle("Validated motion alerts", isOn: $showAlerts)
                    Text("Height measurements and motion alerts remain unavailable until independently validated. Tip positions and trails are experimental inferences.").font(.caption)
                }
                Section("Camera") {
                    Picker("Camera", selection: Binding(get: { camera.cameraFacing }, set: { facing in
                        calibrationPoints = []; calibrationDate = nil; calibrating = false; seedHand = nil
                        camera.selectCamera(facing)
                    })) {
                        ForEach(CaptureCamera.allCases) { camera in Text(camera.title).tag(camera) }
                    }.disabled(camera.recording)
                    Text("Front camera keeps the screen and live overlays visible while the phone faces you. Rear camera is available for capture experiments with the screen facing away. Modes and frame rates are enumerated separately; front-camera performance is unproven. Switching clears calibration and tracking.").font(.caption)
                }
                Section("Practice") {
                    Stepper("\(bpm) BPM · sixteenth notes", value: $bpm, in: 30...200, step: 5)
                    Toggle("Preserve full recording", isOn: $preserve)
                    Text("Measurements stay on this iPhone by default. Sync uploads them to your existing archive. Preserved recordings are silent video and upload when you choose Sync.").font(.caption)
                    Stepper("Vertical reference: \(referenceInches, specifier: "%.2f") inches", value: $referenceInches, in: 1...24, step: 0.25)
                }.disabled(camera.recording)
                Section("Setup") {
                    Text("Place the iPhone in landscape in front of you. Use the front camera to see live feedback, or choose the rear camera for capture experiments. Include both unmodified sticks and the pad. Use bright light and a fixed mount. Seed each tip while still. Re-seed after tracking loss or crossing; hand labels are user-assigned and not verified.")
                    Text("Quick calibration: place a measured vertical reference in the stick motion plane. Tap its top, its bottom, then the pad surface. This establishes image references only. Monocular depth and perspective remain unvalidated. Recalibrate whenever the camera or pad moves.")
                    Text("The visual metronome uses the display clock. Analysis time excludes capture and display latency; it is not an end-to-end latency measurement. No strike timing, symmetry, fluidity, or physical-height result is generated by this baseline.").font(.caption)
                }
            }.navigationTitle("Capture setup").toolbar { Button("Done") { showSettings = false } }
        }
    }
    @ViewBuilder private func overlay(size: CGSize) -> some View {
        Canvas { context, _ in
            if showReference, calibrationPoints.count == 3 {
                for point in calibrationPoints {
                    var path = Path(); path.move(to: CGPoint(x: 0, y: point.y * size.height)); path.addLine(to: CGPoint(x: size.width, y: point.y * size.height))
                    context.stroke(path, with: .color(.yellow.opacity(0.7)), style: StrokeStyle(lineWidth: 1, dash: [6, 5]))
                }
            }
            for hand in ["left", "right"] {
                let color = hand == "left" ? Color.cyan : Color.orange
                if showTrails, let points = camera.trails[hand], points.count > 1 {
                    var path = Path(); path.move(to: CGPoint(x: points[0].x * size.width, y: points[0].y * size.height))
                    for p in points.dropFirst() { path.addLine(to: CGPoint(x: p.x * size.width, y: p.y * size.height)) }
                    context.stroke(path, with: .color(color.opacity(0.6)), lineWidth: 2)
                }
                if showTracking, let tip = camera.tips.first(where: { $0.hand == hand }), let x = tip.x, let y = tip.y {
                    let rect = CGRect(x: x * size.width - 7, y: y * size.height - 7, width: 14, height: 14)
                    context.stroke(Path(ellipseIn: rect), with: .color(color), lineWidth: 2)
                }
            }
        }.allowsHitTesting(false)
        if showMetronome {
            TimelineView(.animation(minimumInterval: 1.0 / 60)) { timeline in
                let phase = MeasurementMath.beatPhase(elapsed: max(0, timeline.date.timeIntervalSince(metronomeStart)), bpm: bpm)
                HStack {
                    ForEach(0..<4) { index in Circle().fill(Int(phase * 4) == index ? Color.green : Color.gray.opacity(0.5)).frame(width: 12, height: 12) }
                    Text("\(bpm)").font(.caption)
                }.padding(8).background(.black.opacity(0.65))
            }.frame(width: size.width, height: size.height, alignment: .bottomTrailing).allowsHitTesting(false)
        }
    }
    private var trackingLabel: String {
        ["left", "right"].map { hand in
            let label = hand == "left" ? "L" : "R"
            guard let score = camera.tips.first(where: { $0.hand == hand })?.confidence else { return "\(label): missing" }
            return "\(label): raw \(String(format: "%.2f", score))"
        }.joined(separator: " · ")
    }
    private var calibrationInstruction: String {
        ["Tap the top of the measured vertical reference.", "Tap the bottom of the reference.", "Tap the pad surface."][min(2, calibrationPoints.count)]
    }
    private var calibration: [String: JSONValue] {
        guard let date = calibrationDate, calibrationPoints.count == 3 else {
            return ["status": .string("invalid"), "method": .string("vertical_reference_image_plane"), "reason": .string("not_calibrated")]
        }
        return ["status": .string(Date().timeIntervalSince(date) > 300 ? "expired" : "unvalidated"),
                "method": .string("vertical_reference_image_plane"),
                "created_at": .string(ISO8601DateFormatter().string(from: date)),
                "reference_inches": .number(referenceInches),
                "points": .array(calibrationPoints.map { .object(["x": .number($0.x), "y": .number($0.y)]) }),
                "uncertainty_inches": .null]
    }
    private func tapped(_ location: CGPoint, size: CGSize) {
        guard camera.cameraReady, size.width > 0, size.height > 0 else { return }
        let point = CGPoint(x: min(1, max(0, location.x / size.width)), y: min(1, max(0, location.y / size.height)))
        if let hand = seedHand { camera.seed(hand: hand, at: point); seedHand = nil }
        else if calibrating {
            calibrationPoints.append(point)
            if calibrationPoints.count == 2, abs(calibrationPoints[0].y - point.y) < 0.05 {
                calibrationPoints = []; camera.errorMessage = "Reference endpoints are too close. Use a larger visible vertical reference."; return
            }
            if calibrationPoints.count == 3 { calibrationDate = Date(); calibrating = false }
        }
    }
    private func fit(in available: CGSize, aspect: Double) -> CGSize {
        let width = min(available.width, available.height * aspect)
        return CGSize(width: width, height: width / aspect)
    }
}

struct CameraPreview: UIViewRepresentable {
    let session: AVCaptureSession
    final class Preview: UIView {
        override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
        var previewLayer: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
        override func layoutSubviews() {
            super.layoutSubviews()
            if let connection = previewLayer.connection {
                if connection.isVideoOrientationSupported { connection.videoOrientation = .landscapeRight }
                if connection.isVideoMirroringSupported {
                    connection.automaticallyAdjustsVideoMirroring = false
                    connection.isVideoMirrored = false
                }
            }
        }
    }
    func makeUIView(context: Context) -> Preview {
        let view = Preview(); view.previewLayer.session = session; view.previewLayer.videoGravity = .resizeAspect
        return view
    }
    func updateUIView(_ view: Preview, context: Context) { view.setNeedsLayout() }
}
