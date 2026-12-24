import Foundation
import Security
import Combine

struct Account: Codable {
    var baseURL: URL
    var userID: Int
    var username: String
    var token: String
    var ownerKey: String { "\(baseURL.absoluteString)|\(userID)" }
}
struct LocalPractice: Codable, Identifiable {
    var payload: MeasurementPayload
    var ownerKey: String?
    var recordingFilename: String?
    var syncedSessionID: Int?
    var id: UUID { payload.id }
}

@MainActor final class SessionStore: ObservableObject {
    @Published private(set) var practices = [LocalPractice]()
    @Published private(set) var account: Account?
    @Published var message: String?
    @Published var busy = false
    private let directory: URL
    private let keychainService = "com.practica.capture.account"
    var visiblePractices: [LocalPractice] { practices.filter { $0.ownerKey == nil || $0.ownerKey == account?.ownerKey } }
    init() {
        directory = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("PracticaCapture", isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
                attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
            let files = try FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)
            var skipped = 0
            for url in files where url.pathExtension == "json" {
                do { practices.append(try JSONDecoder().decode(LocalPractice.self, from: Data(contentsOf: url))) }
                catch { skipped += 1 }
            }
            practices.sort { $0.payload.startedAt > $1.payload.startedAt }
            if skipped > 0 { message = "Loaded archive; \(skipped) unreadable record(s) were preserved on disk and skipped." }
        } catch { message = "Local archive could not be fully read: \(error.localizedDescription)" }
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService, kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne]
        var item: CFTypeRef?
        if SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess, let data = item as? Data {
            account = try? JSONDecoder().decode(Account.self, from: data)
        }
    }
    func save(_ result: CaptureResult) {
        do {
            var practice = LocalPractice(payload: result.payload, ownerKey: account?.ownerKey)
            if let url = result.recordingURL {
                let name = "\(practice.id.uuidString).mov"
                do {
                    try FileManager.default.moveItem(at: url, to: directory.appendingPathComponent(name))
                    try FileManager.default.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication],
                        ofItemAtPath: directory.appendingPathComponent(name).path)
                    practice.recordingFilename = name
                } catch {
                    practice.payload.captureMetadata["recording_error"] = .string("Local movie retention failed: \(error.localizedDescription)")
                }
            }
            try persist(practice)
            practices.insert(practice, at: 0)
            message = "Saved on this iPhone. Sync from History when ready."
        } catch { message = "Practice could not be saved: \(error.localizedDescription)" }
    }
    func recordingURL(for practice: LocalPractice) -> URL? {
        practice.recordingFilename.map { directory.appendingPathComponent($0) }
    }
    func signIn(server: String, username: String, password: String) async {
        guard !busy else { return }; busy = true; defer { busy = false }
        do {
            let url = try APIClient.baseURL(server)
            let login = try await APIClient.login(baseURL: url, username: username, password: password)
            let account = Account(baseURL: url, userID: login.user.id, username: login.user.username, token: login.token)
            let data = try JSONEncoder().encode(account)
            let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: keychainService]
            SecItemDelete(query as CFDictionary)
            var insert = query
            insert[kSecValueData as String] = data
            insert[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            guard SecItemAdd(insert as CFDictionary, nil) == errSecSuccess else { throw CaptureError.message("Could not save account in Keychain.") }
            self.account = account; message = "Signed in as \(account.username)."
        } catch { message = error.localizedDescription }
    }
    func signOut() {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: keychainService]
        let result = SecItemDelete(query as CFDictionary)
        guard result == errSecSuccess || result == errSecItemNotFound else {
            message = "Keychain sign out failed. Try again."; return
        }
        account = nil
    }
    func sync(_ source: LocalPractice) async {
        guard !busy else { return }
        // A detail view may hold an older value after a successful/partial sync.
        let practice = practices.first(where: { $0.id == source.id }) ?? source
        guard let account = account else { message = "Sign in to sync this device's practices."; return }
        guard practice.ownerKey == nil || practice.ownerKey == account.ownerKey else {
            message = "This practice belongs to another account."; return
        }
        guard (1...1800).contains(practice.payload.durationSeconds) else {
            message = "The server accepts captures between 1 second and 30 minutes. This capture remains on your iPhone."; return
        }
        busy = true; defer { busy = false }
        var updated = practice
        do {
            // Bind before any network mutation so switching accounts cannot retry an in-flight upload.
            updated.ownerKey = account.ownerKey
            try update(updated)
            // Gate check precedes the existing video upload endpoint, which is always available.
            try await APIClient.preflight(account: account)
            if let url = recordingURL(for: updated), updated.payload.recordingSession == nil {
                updated.payload.recordingSession = try await APIClient.uploadRecording(url: url, practice: updated, account: account)
                try update(updated)
            }
            let response = try await APIClient.sync(payload: updated.payload, account: account)
            updated.syncedSessionID = response.session
            try update(updated)
            message = "Synced to the shared Práctica archive. Measurements remain experimental."
        } catch { message = "Sync failed. Local measurements are retained. \(error.localizedDescription)" }
    }
    private func update(_ practice: LocalPractice) throws {
        try persist(practice)
        if let index = practices.firstIndex(where: { $0.id == practice.id }) { practices[index] = practice }
    }
    private func persist(_ practice: LocalPractice) throws {
        let data = try JSONEncoder().encode(practice)
        let url = directory.appendingPathComponent("\(practice.id.uuidString).json")
        try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
}

struct LoginResponse: Decodable {
    var token: String
    var user: User
    struct User: Decodable { var id: Int; var username: String }
}
struct SyncResponse: Decodable { var id: Int; var session: Int }
struct UploadResponse: Decodable { var id: Int }

private final class NoRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
}

enum APIClient {
    private static let session: URLSession = {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.urlCache = nil
        configuration.httpCookieStorage = nil
        configuration.urlCredentialStorage = nil
        configuration.timeoutIntervalForRequest = 60
        return URLSession(configuration: configuration, delegate: NoRedirects(), delegateQueue: nil)
    }()
    static func baseURL(_ input: String) throws -> URL {
        guard var components = URLComponents(string: input.trimmingCharacters(in: .whitespacesAndNewlines)),
              components.scheme == "https", let host = components.host, !host.isEmpty,
              components.user == nil, components.password == nil, components.query == nil,
              components.fragment == nil else {
            throw CaptureError.message("Enter an HTTPS server address without a username, password, query, or fragment.")
        }
        components.path = components.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        if !components.path.isEmpty { throw CaptureError.message("Enter the server origin, such as https://practice.example.com.") }
        components.path = "/"
        return components.url!
    }
    static func login(baseURL: URL, username: String, password: String) async throws -> LoginResponse {
        var request = URLRequest(url: baseURL.appendingPathComponent("api/auth/login/"))
        request.httpMethod = "POST"; request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(["username": username, "password": password])
        return try await send(request)
    }
    static func preflight(account: Account) async throws {
        var request = authenticated("api/drumming-sessions/", account: account)
        request.httpMethod = "HEAD"
        let (_, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            throw CaptureError.message("The development drumming API is unavailable. No video was uploaded.")
        }
    }
    static func sync(payload: MeasurementPayload, account: Account) async throws -> SyncResponse {
        var request = authenticated("api/drumming-sessions/", account: account)
        request.httpMethod = "POST"; request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(payload)
        return try await send(request)
    }
    static func uploadRecording(url: URL, practice: LocalPractice, account: Account) async throws -> Int {
        let boundary = "Practica-\(UUID().uuidString)"
        var request = authenticated("api/sessions/", account: account)
        request.httpMethod = "POST"; request.timeoutInterval = 600
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        let bodyURL = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).multipart")
        FileManager.default.createFile(atPath: bodyURL.path, contents: nil,
            attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        defer { try? FileManager.default.removeItem(at: bodyURL) }
        let body = try FileHandle(forWritingTo: bodyURL)
        defer { try? body.close() }
        func write(_ text: String) throws { try body.write(contentsOf: Data(text.utf8)) }
        let fields = ["title": "Drumming \(practice.payload.startedAt)", "practice_series": "Drums",
                      "client_upload_id": practice.id.uuidString,
                      "duration_seconds": String(Int(practice.payload.durationSeconds.rounded()))]
        for (name, value) in fields {
            try write("--\(boundary)\r\nContent-Disposition: form-data; name=\"\(name)\"\r\n\r\n\(value)\r\n")
        }
        try write("--\(boundary)\r\nContent-Disposition: form-data; name=\"video_file\"; filename=\"capture.mov\"\r\nContent-Type: video/quicktime\r\n\r\n")
        let source = try FileHandle(forReadingFrom: url)
        defer { try? source.close() }
        while let chunk = try source.read(upToCount: 1024 * 1024), !chunk.isEmpty { try body.write(contentsOf: chunk) }
        try write("\r\n--\(boundary)--\r\n")
        try body.synchronize()
        let (data, response) = try await session.upload(for: request, fromFile: bodyURL)
        return try decode(data, response: response, as: UploadResponse.self).id
    }
    private static func authenticated(_ path: String, account: Account) -> URLRequest {
        var request = URLRequest(url: account.baseURL.appendingPathComponent(path))
        request.setValue("Token \(account.token)", forHTTPHeaderField: "Authorization")
        return request
    }
    private static func send<T: Decodable>(_ request: URLRequest) async throws -> T {
        let (data, response) = try await session.data(for: request)
        return try decode(data, response: response, as: T.self)
    }
    private static func decode<T: Decodable>(_ data: Data, response: URLResponse, as type: T.Type) throws -> T {
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            let code = (response as? HTTPURLResponse)?.statusCode ?? 0
            throw CaptureError.message("Server returned HTTP \(code). Check your account and that the development instrument API is enabled.")
        }
        return try JSONDecoder().decode(type, from: data)
    }
}
