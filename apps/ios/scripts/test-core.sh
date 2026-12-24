#!/usr/bin/env bash
# Assertion-runner fallback for Macs with Command Line Tools but no Xcode / XCTest.
set -euo pipefail
TASK_ROOT=$(cd "$(dirname "$0")/.." && pwd)
TASK_BUILD=$(mktemp -d "${TMPDIR:-/tmp}/practica-swift.XXXXXX")
trap 'rm -rf "$TASK_BUILD"' EXIT
mkdir -p "$TASK_ROOT/.build/module-cache"
swiftc -module-cache-path "$TASK_ROOT/.build/module-cache" -enable-testing -emit-library -emit-module \
  -module-name DrummingCore "$TASK_ROOT"/Sources/DrummingCore/*.swift \
  -emit-module-path "$TASK_BUILD/DrummingCore.swiftmodule" -o "$TASK_BUILD/libDrummingCore.dylib"
cat > "$TASK_BUILD/Assertions.swift" <<'SWIFT'
import Foundation
class XCTestCase {}
private var failures = 0
func fail(_ message: String, file: StaticString, line: UInt) {
    failures += 1; print("FAIL \(file):\(line): \(message)")
}
func XCTAssertTrue(_ value: Bool, file: StaticString = #filePath, line: UInt = #line) {
    if !value { fail("Expected true", file: file, line: line) }
}
func XCTAssertFalse(_ value: Bool, file: StaticString = #filePath, line: UInt = #line) {
    if value { fail("Expected false", file: file, line: line) }
}
func XCTAssertNil<T>(_ value: T?, file: StaticString = #filePath, line: UInt = #line) {
    if value != nil { fail("Expected nil", file: file, line: line) }
}
func XCTAssertNotNil<T>(_ value: T?, file: StaticString = #filePath, line: UInt = #line) {
    if value == nil { fail("Expected non-nil", file: file, line: line) }
}
func XCTAssertEqual<T: Equatable>(_ a: T, _ b: T, file: StaticString = #filePath, line: UInt = #line) {
    if a != b { fail("Expected \(a) == \(b)", file: file, line: line) }
}
func XCTAssertEqual(_ a: Double, _ b: Double, accuracy: Double, file: StaticString = #filePath, line: UInt = #line) {
    if !a.isFinite || abs(a - b) > accuracy { fail("Expected \(a) ≈ \(b)", file: file, line: line) }
}
struct UnwrapFailure: Error {}
func XCTUnwrap<T>(_ value: T?) throws -> T { guard let value = value else { throw UnwrapFailure() }; return value }
func finishTests() {
    if failures > 0 { exit(1) }
    print("PASS: 5 DrummingCore behavior tests (portable assertions; no XCTest SDK installed)")
}
SWIFT
cat > "$TASK_BUILD/main.swift" <<'SWIFT'
let tests = DrummingCoreTests()
tests.testSixteenthsAt200BPM()
tests.testMissingSamplesCountAgainstCoverage()
try tests.testPayloadDoesNotContainInventedHeightsOrStrikes()
tests.testTemplateTracksTranslationAndRejectsOcclusion()
tests.testFlatPatchAndAmbiguousTemplatesAreRejected()
finishTests()
SWIFT
swiftc -module-cache-path "$TASK_ROOT/.build/module-cache" -I "$TASK_BUILD" -L "$TASK_BUILD" -lDrummingCore \
  -Xlinker -rpath -Xlinker "$TASK_BUILD" "$TASK_BUILD/Assertions.swift" "$TASK_ROOT"/Tests/DrummingCoreTests/*.swift "$TASK_BUILD/main.swift" \
  -o "$TASK_BUILD/core-tests"
"$TASK_BUILD/core-tests"
