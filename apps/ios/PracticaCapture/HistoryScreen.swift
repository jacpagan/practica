import SwiftUI
import AVKit

@MainActor struct HistoryScreen: View {
    @EnvironmentObject private var store: SessionStore
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            List {
                Text("Device archive · retained measurements are experimental. Synced practices use the existing Práctica session history.").font(.caption).foregroundStyle(.secondary)
                ForEach(store.visiblePractices) { practice in
                    NavigationLink {
                        PracticeDetail(practice: practice, recordingURL: store.recordingURL(for: practice))
                    } label: {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(practice.payload.startedAt)
                            Text("\(Int(practice.payload.durationSeconds))s · \(practice.payload.bpm) BPM · \(practice.syncedSessionID == nil ? "On this iPhone" : "Synced")")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                    }
                }
                if store.visiblePractices.isEmpty { Text("Your practices will appear here after you press Stop.") }
            }.navigationTitle("History").toolbar { Button("Done") { dismiss() } }
        }
    }
}

@MainActor final class PlaybackClock: ObservableObject {
    let player: AVPlayer?
    @Published var seconds = 0.0
    private var observer: Any?
    init(url: URL?) {
        player = url.map(AVPlayer.init(url:))
        observer = player?.addPeriodicTimeObserver(forInterval: CMTime(seconds: 0.1, preferredTimescale: 600), queue: .main) { [weak self] time in
            let value = CMTimeGetSeconds(time)
            if value.isFinite { self?.seconds = value }
        }
    }
    func seek(_ seconds: Double) {
        self.seconds = seconds
        player?.seek(to: CMTime(seconds: seconds, preferredTimescale: 600), toleranceBefore: .zero, toleranceAfter: .zero)
    }
    deinit { if let observer = observer { player?.removeTimeObserver(observer) } }
}

@MainActor struct PracticeDetail: View {
    @EnvironmentObject private var store: SessionStore
    let practice: LocalPractice
    @StateObject private var clock: PlaybackClock
    init(practice: LocalPractice, recordingURL: URL?) {
        self.practice = practice
        _clock = StateObject(wrappedValue: PlaybackClock(url: recordingURL))
    }
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if let player = clock.player {
                    VideoPlayer(player: player).frame(height: 210)
                    HStack {
                        Button("Pause") { player.pause() }
                        ForEach([0.25, 0.5, 1.0], id: \.self) { speed in Button("\(speed, specifier: "%g")×") { player.rate = Float(speed) } }
                    }
                } else { Text("Full recording was not preserved. Image observations remain available.").font(.caption) }
                Text("Inferred tip image position · normalized y").font(.headline)
                graph.frame(height: 150).background(.gray.opacity(0.12))
                Slider(value: Binding(get: { clock.seconds }, set: { clock.seek($0) }), in: 0...max(0.01, practice.payload.durationSeconds))
                Text("\(clock.seconds, specifier: "%.2f") / \(practice.payload.durationSeconds, specifier: "%.2f") seconds").monospacedDigit()
                if let coverage = MeasurementMath.sampledCoverage(practice.payload.observations) {
                    Text("Stored observation coverage: \(coverage * 100, specifier: "%.1f")%")
                } else { Text("No stored observations.") }
                Text("Cyan: user-assigned left · orange: user-assigned right. Gaps mean missing observations. Raw template similarity is not a calibrated probability. Physical heights, strike timing, symmetry, fluidity and endurance scores are unavailable until validated.").font(.caption)
                Text("Calibration: \(calibrationStatus)").font(.caption)
                if case .string(let reason) = practice.payload.captureMetadata["stop_reason"] {
                    Text("Capture ended: \(reason)").font(.caption)
                }
                if case .string(let outcome) = practice.payload.captureMetadata["recording_outcome"] {
                    Text("Recording: \(outcome)").font(.caption)
                }
                if case .string(let failure) = practice.payload.captureMetadata["recording_error"] {
                    Text(failure).font(.caption).foregroundStyle(.orange)
                }
                Button(practice.ownerKey == nil ? "Assign to signed-in account and sync" : "Sync to Práctica") {
                    Task { await store.sync(practice) }
                }.buttonStyle(.borderedProminent).disabled(store.busy || store.account == nil)
                if let message = store.message { Text(message).font(.caption) }
            }.padding()
        }.navigationTitle("Practice evidence").onDisappear { clock.player?.pause() }
    }
    private var calibrationStatus: String {
        if case .string(let status) = practice.payload.calibration["status"] { return status }
        return "unknown"
    }
    private var graph: some View {
        Canvas { context, size in
            let duration = max(0.01, practice.payload.durationSeconds)
            for hand in ["left", "right"] {
                var path = Path(), previousTime: Double?
                for observation in practice.payload.observations where observation.hand == hand {
                    guard let y = observation.y else { previousTime = nil; continue }
                    let point = CGPoint(x: observation.tSeconds / duration * size.width, y: y * size.height)
                    if let previous = previousTime, observation.tSeconds - previous <= 0.3 { path.addLine(to: point) }
                    else { path.move(to: point) }
                    previousTime = observation.tSeconds
                }
                context.stroke(path, with: .color(hand == "left" ? .cyan : .orange), lineWidth: 1.5)
            }
            var cursor = Path(); let x = clock.seconds / duration * size.width
            cursor.move(to: CGPoint(x: x, y: 0)); cursor.addLine(to: CGPoint(x: x, y: size.height))
            context.stroke(cursor, with: .color(.white), lineWidth: 1)
        }
    }
}

@MainActor struct AccountScreen: View {
    @EnvironmentObject private var store: SessionStore
    @Environment(\.dismiss) private var dismiss
    @State private var server = ""
    @State private var username = ""
    @State private var password = ""
    var body: some View {
        NavigationStack {
            Form {
                if let account = store.account {
                    Text("Signed in as \(account.username)")
                    Text(account.baseURL.absoluteString).font(.caption)
                    Button("Sign out", role: .destructive) { store.signOut() }
                } else {
                    TextField("Development server · https://…", text: $server).keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                    TextField("Username", text: $username).textContentType(.username).textInputAutocapitalization(.never).autocorrectionDisabled()
                    SecureField("Password", text: $password).textContentType(.password)
                    Button("Sign in") { Task { await store.signIn(server: server, username: username, password: password); password = "" } }
                        .disabled(store.busy || server.isEmpty || username.isEmpty || password.isEmpty)
                }
                Text("Use your existing Práctica account. The server's experimental drumming API must be enabled in the isolated development environment. Credentials use HTTPS and the token is stored in this iPhone's Keychain.").font(.caption)
                if let message = store.message { Text(message).font(.caption) }
            }.navigationTitle("Account").toolbar { Button("Done") { dismiss() } }
        }
    }
}
