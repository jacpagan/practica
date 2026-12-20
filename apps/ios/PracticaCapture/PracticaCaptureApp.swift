import SwiftUI

@main @MainActor struct PracticaCaptureApp: App {
    @StateObject private var store = SessionStore()
    var body: some Scene { WindowGroup { CaptureScreen().environmentObject(store).preferredColorScheme(.dark) } }
}
