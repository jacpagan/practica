import Foundation
#if canImport(XCTest)
import XCTest
#endif
@testable import DrummingCore

final class DrummingCoreTests: XCTestCase {
    func testSixteenthsAt200BPM() {
        XCTAssertEqual(MeasurementMath.sixteenthInterval(bpm: 200)!, 0.075, accuracy: 0.000001)
        XCTAssertNil(MeasurementMath.sixteenthInterval(bpm: 201))
    }
    func testMissingSamplesCountAgainstCoverage() {
        let values = [TipObservation(tSeconds: 0, hand: "left", x: 0.5, y: 0.5),
                      TipObservation(tSeconds: 0.2, hand: "left", missingReason: "occluded")]
        XCTAssertEqual(MeasurementMath.sampledCoverage(values), 0.5)
        XCTAssertNil(MeasurementMath.sampledCoverage([]))
    }
    func testPayloadDoesNotContainInventedHeightsOrStrikes() throws {
        let payload = MeasurementPayload(startedAt: Date(timeIntervalSince1970: 0), durationSeconds: 3, bpm: 80,
                                         captureMetadata: [:], calibration: ["status": .string("unvalidated")],
                                         observations: [TipObservation(tSeconds: 0, hand: "left", missingReason: "not_seeded")])
        let data = try JSONEncoder().encode(payload)
        let json = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
        XCTAssertNotNil(json["client_session_id"])
        XCTAssertNil(json["recording_session"])
        XCTAssertEqual((json["strikes"] as? [Any])?.count, 0)
        XCTAssertEqual(try JSONDecoder().decode(MeasurementPayload.self, from: data), payload)
    }
    func testTemplateTracksTranslationAndRejectsOcclusion() {
        func image(offset: Int) -> [UInt8] {
            var pixels = [UInt8](repeating: 20, count: 80 * 60)
            for y in 25...31 { for x in (30 + offset)...(36 + offset) {
                pixels[y * 80 + x] = (x - offset + y) % 2 == 0 ? 240 : 100
            } }
            return pixels
        }
        var tracker = TemplateTracker()
        XCTAssertTrue(tracker.seed(x: 33.0 / 79, y: 28.0 / 59, pixels: image(offset: 0), width: 80, height: 60))
        let match = tracker.track(pixels: image(offset: 5), width: 80, height: 60)
        XCTAssertNotNil(match)
        if let match = match { XCTAssertEqual(match.x, 38.0 / 79, accuracy: 0.000001) }
        XCTAssertNil(tracker.track(pixels: [UInt8](repeating: 20, count: 4800), width: 80, height: 60))
    }
    func testFlatPatchAndAmbiguousTemplatesAreRejected() {
        var tracker = TemplateTracker()
        XCTAssertFalse(tracker.seed(x: 0.5, y: 0.5, pixels: [UInt8](repeating: 100, count: 4800), width: 80, height: 60))
        let pixels = (0..<4800).map { UInt8($0 % 2 == 0 ? 0 : 255) }
        XCTAssertTrue(tracker.seed(x: 0.5, y: 0.5, pixels: pixels, width: 80, height: 60))
        XCTAssertNil(tracker.track(pixels: pixels, width: 80, height: 60))
    }
}
