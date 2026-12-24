import Foundation

public enum JSONValue: Codable, Equatable {
    case string(String), number(Double), bool(Bool), object([String: JSONValue]), array([JSONValue]), null
    public init(from decoder: Decoder) throws {
        let value = try decoder.singleValueContainer()
        if value.decodeNil() { self = .null }
        else if let b = try? value.decode(Bool.self) { self = .bool(b) }
        else if let n = try? value.decode(Double.self) { self = .number(n) }
        else if let s = try? value.decode(String.self) { self = .string(s) }
        else if let a = try? value.decode([JSONValue].self) { self = .array(a) }
        else { self = .object(try value.decode([String: JSONValue].self)) }
    }
    public func encode(to encoder: Encoder) throws {
        var value = encoder.singleValueContainer()
        switch self {
        case .string(let s): try value.encode(s)
        case .number(let n): try value.encode(n)
        case .bool(let b): try value.encode(b)
        case .object(let o): try value.encode(o)
        case .array(let a): try value.encode(a)
        case .null: try value.encodeNil()
        }
    }
}

public struct TipObservation: Codable, Equatable {
    public var tSeconds: Double
    public var hand: String
    public var x: Double?
    public var y: Double?
    /// Raw template similarity, NOT a calibrated probability of correctness.
    public var confidence: Double?
    public var missingReason: String?
    public var provenance = "inferred"
    public init(tSeconds: Double, hand: String, x: Double? = nil, y: Double? = nil,
                confidence: Double? = nil, missingReason: String? = nil) {
        self.tSeconds = tSeconds; self.hand = hand; self.x = x; self.y = y
        self.confidence = confidence; self.missingReason = missingReason
    }
    enum CodingKeys: String, CodingKey {
        case tSeconds = "t_seconds", hand, x, y, confidence, provenance
        case missingReason = "missing_reason"
    }
}

public struct MeasurementPayload: Codable, Equatable, Identifiable {
    public var clientSessionID: UUID
    public var startedAt: String
    public var durationSeconds: Double
    public var bpm: Int
    public var captureMetadata: [String: JSONValue]
    public var calibration: [String: JSONValue]
    public var observations: [TipObservation]
    // Empty until an independently validated strike detector exists.
    public var strikes: [JSONValue] = []
    public var recordingSession: Int?
    public var id: UUID { clientSessionID }
    public init(clientSessionID: UUID = UUID(), startedAt: Date, durationSeconds: Double, bpm: Int,
                captureMetadata: [String: JSONValue], calibration: [String: JSONValue],
                observations: [TipObservation]) {
        self.clientSessionID = clientSessionID
        self.startedAt = ISO8601DateFormatter().string(from: startedAt)
        self.durationSeconds = durationSeconds; self.bpm = bpm
        self.captureMetadata = captureMetadata; self.calibration = calibration
        self.observations = observations
    }
    enum CodingKeys: String, CodingKey {
        case clientSessionID = "client_session_id", startedAt = "started_at"
        case durationSeconds = "duration_seconds", bpm, captureMetadata = "capture_metadata"
        case calibration, observations, strikes, recordingSession = "recording_session"
    }
}

public enum MeasurementMath {
    /// Fraction of stored observations with image coordinates. Never substitutes for full frame coverage.
    public static func sampledCoverage(_ observations: [TipObservation]) -> Double? {
        guard !observations.isEmpty else { return nil }
        return Double(observations.filter { $0.x != nil && $0.y != nil }.count) / Double(observations.count)
    }
    public static func sixteenthInterval(bpm: Int) -> Double? {
        guard (1...200).contains(bpm) else { return nil }
        return 60 / Double(bpm) / 4
    }
    public static func beatPhase(elapsed: Double, bpm: Int) -> Double {
        guard elapsed.isFinite, elapsed >= 0, bpm > 0 else { return 0 }
        return (elapsed * Double(bpm) / 60).truncatingRemainder(dividingBy: 1)
    }
}
