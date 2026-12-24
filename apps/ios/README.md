# Práctica iPhone capture experiment

This is an implementation of the capture and evidence pipeline for the owner pilot. It is **experimental**, not a validated drumming instrument. No evidence establishes ±0.25 inch height accuracy, ±5 ms strike accuracy, or ≤100 ms end-to-end feedback latency.

## What is implemented

- SwiftUI camera preview as the primary interface, mounted in front of the drummer in landscape. Front camera is the default when available so the drummer can see the screen and live overlays. A before-practice choice enables the rear camera for capture experiments with the screen facing away.
- AVFoundation format enumeration, preferring supported 16:9 modes up to 1920 × 1080 and 120 fps. Modes are enumerated independently for the chosen front or rear camera, with exactly one active camera. Preview and captured buffers are unmirrored and use the same landscape orientation. The app reports requested and delivered frame rates separately. It does not assume an iPhone model guarantees a mode.
- Independently configurable tip candidates, image reference lines, trails, and visual metronome. Numerical heights and motion alert controls explain their validation gate rather than displaying invented results.
- A conventional grayscale template-matching baseline with manual left/right tip seeding. Flat seed patches, non-distinct matches, and occlusion/loss are rejected. Matching stops after loss; the member must seed again. Coordinates and hand identity are inferences. The raw similarity is **not a probability of correct tracking**.
- Three-tap image-plane reference calibration with measured reference length and pad-surface anchor. Status is always unvalidated, expired, or invalid. This does not solve monocular depth or perspective, and produces no inch measurements.
- Protected local measurement JSON after Stop. Stored observation snapshots are sampled at a maximum of 5 Hz per hand, independently of camera frame rate. Missing observations are stored explicitly. This sampling is for diagnostics/history and cannot validate 200 BPM strike trajectories or timing.
- Optional silent H.264 video recording, disabled by default. Writer frame counts, backpressure, errors, thermal-state changes, camera drops, timestamps, and device/OS metadata accompany evidence.
- Local history, slow-motion video replay, and synchronized normalized-image-position graphs. Graph gaps remain gaps.
- Existing Práctica token authentication through HTTPS; token held in Keychain. Explicit Sync reuses the existing video upload API and posts evidence to the development drumming API. Recording upload and measurement creation use the same UUID for safe retries. Once assigned, a local practice can sync only to the same server/account.

No microphone recording, strike detector, absolute-height engine, symmetry score, fluidity score, endurance score, Core ML model, Metal kernel, paid service, or new runtime package is introduced. Captures stop on camera interruption, backgrounding, invalid/regressing timestamps, gaps over one second, or the 30-minute bound. Measurements under one second remain local because the server rejects them.

## Build and run

The unsigned arm64 device build and all five core tests passed on hosted Xcode 27.1: [build evidence](https://github.com/jacpagan/practica/actions/runs/50590514471). The downloaded package's checksum was verified locally. Signing, phone installation and physical measurement validation remain pending.

### Install using the existing Ventura Mac

The branch's `iPhone development package` workflow builds using GitHub's standard `xcode-27` runner. Compute is free for this existing public repository. The unsigned package artifact expires after one day; retain the downloaded copy locally. No Apple credentials are sent to GitHub. The package requires personal signing before iOS can install it.

AltServer 1.8.7 was downloaded from the official AltStore site, verified by `codesign` and Gatekeeper as a notarized application, installed in `/Applications`, and launched on the owner's Ventura Mac. AltServer's direct IPA installation uses an Apple-issued personal development certificate. Phone/OS compatibility and Apple authentication still require an actual installation attempt.

1. Connect and unlock the iPhone, accepting Trust if prompted.
2. Hold Option while opening AltServer's menu-bar menu, choose **Sideload .ipa**, and select the phone. Select the downloaded `PracticaCapture.ipa`.
3. Enter the Apple Account and any verification code directly in AltServer. Never put credentials into a chat, workflow, repository or build log.
4. Complete the personal developer trust and Developer Mode prompts on the phone, restart if requested, then open Práctica Capture and allow camera access.
5. Capture and replay can run locally without signing into the Práctica backend. Sync separately requires the existing authenticated development API; production has not been enabled or deployed.

Free personal signing has a seven-day refresh limit. Re-sign/reinstall over the same app identity to renew it; do not delete the app as a refresh step, because its local observations belong to that installation. Ongoing refresh and retention behavior remain part of device validation.

Sources: [AltServer installation guide](https://faq.altstore.io/altstore-classic/how-to-install-altstore-macos), [direct IPA menu implementation](https://github.com/altstoreio/AltStore/blob/main/AltServer/AppDelegate.swift), [free-signing limitations](https://faq.altstore.io/altstore-classic/your-altstore).

### Build using local Xcode on a compatible Mac

1. Use a Mac with full Xcode and an iOS SDK compatible with the target phone's installed OS. The owner's Ventura Mac has Command Line Tools only; the device build was performed on a hosted Mac instead.
2. Open `PracticaCapture.xcodeproj`. Select the `PracticaCapture` app target, your signing team, and a unique development bundle identifier if needed. The project declares iOS 16 as its deployment minimum; compatibility is pending an actual Xcode build.
3. Select the physical iPhone and run. Grant camera access. The owner's reported initial device is iPhone 17 on iOS 27.2.1; neither report was independently verified. Compatible Xcode availability is unresolved.
4. In the isolated backend environment, enable `PRACTICA_DRUMMING_ENABLED=true` and apply its additive migration. Enter the **development server's HTTPS origin** in Account. There is no production server default. HTTP addresses, embedded credentials, and redirects are refused; for device testing use a trusted HTTPS development origin.
5. Mount the phone in front of the drummer with the front camera and screen facing the pad/drummer for visible live feedback. Alternatively choose the rear camera in Capture setup for a capture experiment; the screen will face away. Camera switching is disabled during practice and clears calibration and tip seeds. Use bright light. Tap Calibrate, then the top and bottom of a measured vertical reference in the motion plane, then the pad surface. Seed each still stick tip. Practice and Stop. Open History to review evidence and explicitly Sync.

Front-camera frame rates, usable field of view, coordinate alignment, and sustained tracking performance are unproven until tested on the target phone. A missing camera or unsupported 16:9 mode produces a clear error rather than silently substituting a different mode. Changing the camera, mount, pad, depth, lens, or orientation requires new calibration and tip seeds. Calibration invalidates on app inactivity and expires after five minutes. Because calibration remains unvalidated, physical height is always unavailable. Image reference lines are not certified height boundaries.

## Local checks

On a full Xcode installation:

```sh
swift test --package-path apps/ios
xcodebuild -project apps/ios/PracticaCapture.xcodeproj -scheme PracticaCapture \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/practica-ios-build \
  CODE_SIGNING_ALLOWED=NO build
```

On Command Line Tools only, `swift test` can fail because `xcrun` cannot find the SDK `PlatformPath`, and XCTest may be absent. Run the same five core behavior test methods through portable assertions:

```sh
apps/ios/scripts/test-core.sh
```

The fallback compiles the actual core module with `swiftc`, checks sixteenth-note math, missingness coverage, JSON schema/no invented results, synthetic translation and occlusion, and ambiguous/uninformative patches. These are functional checks on synthetic inputs, not accuracy evidence on real sticks. The fallback requires Foundation and the installed Swift compiler, and writes ignored build cache under `.build`.

## Data and clock contract

`MeasurementPayload` encodes the backend's snake-case schema: UUID `client_session_id`, ISO8601 `started_at`, `duration_seconds`, `bpm`, `capture_metadata`, `calibration`, `observations`, empty `strikes`, and optional existing `recording_session`. Each observation has relative `t_seconds`, user-assigned hand, inferred normalized `x/y`, optional raw `confidence`, and an explicit `missing_reason` when unavailable. Heights and physical uncertainty are absent.

The capture clock uses `CMSampleBuffer` presentation timestamps. The first captured sample defines zero; wall-clock start time is informational. Video writer start uses that same PTS, with `recording_time_origin_seconds=0` and an explicit unvalidated alignment label only for completed recordings. Writer backpressure can create video gaps; replay synchronization is an implementation mapping awaiting reference validation. Analysis processing time covers grayscale extraction and tracking only, excluding exposure, camera delivery, main-queue delay, and display scanout.

Coverage is the fraction of **stored observation snapshots** with candidate image coordinates. Camera received/dropped frames are separate counters. Do not read sampled coverage as all-frame tracking coverage or identity accuracy. No calibration validity, confidence probability, physical measurement, or production readiness can be inferred from successful capture or sync.

## Remaining device acceptance work

- Compile/type-check/sign with the target iOS SDK; validate all permissions, screen geometry, preview/output coordinate mapping and unmirrored alignment on both front and rear cameras, camera switching/reset, unsupported front-camera modes, and Keychain behavior.
- Exercise missing hardware formats, denied camera access, interruption/backgrounding, writer failure/disk exhaustion, thermal changes, PTS discontinuities, failed upload and retry, wrong account, and corrupt local files.
- Prove the original upload and measurement API contract against an isolated server, including retries after each partial success; do not contact production for this experiment.
- Validate video and graph synchronization with independent reference events. Preserved video is silent; timing inference is unavailable.
- Evaluate real unmodified sticks, frontal occlusions/crossings, clothing/background changes, glare, defocus, low light, exposure, rolling shutter, and depth variation. Template matching is expected to fail in many of these conditions.
- Use independent high-speed motion/height and contact timing references before implementing any absolute measurement or motion interruption rule. No real drumming dataset or independent reference was used in the synthetic core tests.
- Measure sustained end-to-end latency and thermal behavior at every supported capture mode. Sampling at 5 Hz must not be used as a reference for the live tracker.

Local JSON is written on Stop; crash/power loss before Stop is an outstanding durability gap. Local video files and measurements are retained after sync. There is no local purge UI yet; owner-controlled retention/deletion across the server and device needs a separate tested lifecycle before everyday use. No production deployment is authorized by building this target.
