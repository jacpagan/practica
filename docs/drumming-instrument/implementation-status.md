# Drumming instrument: implementation and readiness

Status: experimental foundation on `codex/drumming-instrument`, based on inspected local main `6fc27e3`. Production deployment is not authorized. The original checkout and its unrelated edits remain separate.

## Implemented foundation

- Native SwiftUI/AVFoundation capture source with camera preview, experimental tip initialization/tracking, configurable live guides/trails/metronome, optional video recording, local measurement retention and authenticated sync. Front camera defaults for visible live feedback; rear camera remains available for capture experiments. Switching clears calibration/tracking and is blocked during capture. Physical-height numbers and motion interruption alerts remain gated. The arm64 device build has now passed hosted Xcode 27.1 compilation; signing and iPhone execution remain pending.
- Dependency-free Swift measurement/template baseline core and deterministic tests. The current sampled observation history is approximately 5 Hz per hand and cannot establish continuous high-speed trajectory or strike accuracy.
- Feature-gated `POST/GET /api/drumming-sessions/` using existing accounts and archive ownership. A measurements-only capture creates one existing `Session`; a preserved recording receives its measurement relation without a second history entry.
- Globally unique capture UUID, immutable normalized-payload retry identity, transaction rollback on collision, and post-lock retry recheck for retained recordings. Finite coordinate/time validation, explicit missingness, unsupported-height rejection, 8 MiB JSON limit, sample-count bounds and metadata bounds.
- Additive `0047_drumming_measurement` migration. Server-derived immutable `sample_count`/`candidate_count` support small archive summaries while large observation/strike/capture JSON fields are deferred in archive queries. Neither summary counts nor candidate coverage prove correct-tip tracking.
- Web observation detail with experimental provenance, missing-sample coverage, image-coordinate graphs, optional slow replay and time-cursor mapping only when a capture offset is supplied. Existing recording detail/edit/share/retry controls remain accessible, and the owner can delete a session. Disabled mode explains unavailability while retaining owned archive records and deletion; raw instrument endpoints remain disabled.
- Offline descriptive CSV evaluator and the audit, PRD, architecture and acceptance protocol documents.

The source and software checks support review of this foundation. They do not establish a trustworthy physical instrument, successful device installation, or a completed V1.

## Software validation record

These are software checks on this branch, not physical measurement evidence. The core-loop run preceded the last owner-control and archive-summary fixes; the final focused backend and browser suites cover those fixes.

| Check | Result / evidence |
| --- | --- |
| Focused Django drumming ingestion/privacy/retry tests | PASS: `python manage.py test videos.tests.test_drumming -v 0`, 14 tests on final API/summary code |
| Existing core-loop regression gate and frontend unit/build checks | PASS: `bash scripts/test-core-loop.sh`, 126 backend tests, 38 frontend unit tests, Vite production build |
| Focused browser drumming/retention/disabled-mode checks | PASS: `npm run test:e2e -- drumming.spec.ts`, 4 tests on final owner-control/disabled-mode code. Earlier combined run also passed all 3 existing `drums.spec.ts` tests |
| Changed Python lint and migration consistency | PASS: Ruff on all changed Python; `python manage.py makemigrations --check --dry-run` reports no changes |
| Pure Swift core tests | PASS: `bash apps/ios/scripts/test-core.sh`, 5 compiled core behavior tests using portable assertions locally; all 5 also passed hosted XCTest |
| Offline CSV evaluator tests | PASS: `python -m unittest discover -s scripts/drumming -p 'test_*.py'`, 3 tests with synthetic calculator inputs only |
| Native iOS SDK compilation | PASS: hosted Xcode 27.1 arm64 device build and all 5 Swift core tests; [run 50590514471](https://github.com/jacpagan/practica/actions/runs/50590514471). Downloaded IPA checksum verified; minimum iOS 16.0 |
| Native signing and phone install | PENDING: notarized AltServer 1.8.7 installed and launched on the owner's Ventura Mac; device connection and personal Apple Account signing require owner interaction |
| Real iPhone capture, retention, sync and recovery | NOT RUN: owner-reported iPhone 17 / iOS 27.2.1 has not been inspected |
| Independent height, timing, tracking, latency and thermal validation | NOT RUN: no independent reference dataset or experimental report exists |

## Local recorded-clip milestone

The owner approved a local recorded-clip experiment while Apple signing is paused. `bash scripts/run-clip-replay.sh` now builds and runs the shared Swift tracker with a macOS AVFoundation decoder and a loopback review page. Original movie timing and display orientation are retained for replay; seed-time rounding is reported. The owner can seed both tips, replay inferred candidates, see missing observations, and save separate Correct/Wrong/Unclear source-frame checks.

Private clips, frames, run reports, logs and binaries are excluded from Git under `local-drumming/`. No real video is sent to Práctica, GitHub, ChatGPT or another analysis service. The page makes only loopback requests; code may be shared independently of recordings. This is a development dataset, not a second product archive.

Local verification passed: 6 Python integration/browser checks using generated video, including actual display-rotation metadata, loss of tracking, original retention, range playback, manual review persistence and origin/host refusal; 3 JavaScript timing/missingness checks; 5 existing compiled Swift core checks; changed Python lint and whitespace checks. The browser workflow also verified that all requests stayed on loopback. See [the local tool instructions](../../tools/clip-replay/README.md).

[Synthetic replay UI example](local-replay-synthetic-ui.png) uses generated textured patches, not owner footage. It demonstrates layout and missingness handling only.

Real owner footage and physical accuracy remain **NOT RUN** until the new practice clip is recorded, transferred locally and reviewed by the owner. Synthetic test results verify plumbing; they do not establish accurate tracking of unmodified sticks or any numerical precision target.

## Reference evaluator usage

The [observation display screenshot](observation-display-fixture.png) uses synthetic UI fixture values. It is a layout example, not evidence of tracking or physical measurement accuracy.

From the repository root, use an independently paired CSV with columns `session_id,event_id,reference,observed,reference_uncertainty`. Include every reference event, including missed predictions; leave `observed` empty when no prediction exists. Use inches for height and milliseconds for timing/latency, with a separately retained manifest proving reference calibration, clock mapping and pairing rules.

```bash
python scripts/drumming/evaluate.py reference.csv --metric height_inches
```

The evaluator describes aggregate and per-session counts, missingness, coverage, signed bias, MAE, RMSE, p95 absolute error and matched-reference uncertainty. It deliberately reports `production_ready: false`. Its statistics do not implement the complete acceptance protocol's independent reference validation, confidence intervals, per-hand/time-window coverage, false-positive matching, reference uncertainty budget or physical-device trials. Synthetic fixture tests only verify calculation behavior.

## Remaining readiness gates

1. Complete personal signing and install the successfully compiled native package; inspect actual phone/OS identifiers and runtime camera formats. Confirm capture, permission failures, storage errors, interruption/relaunch recovery, account switching, retry and replay on that device.
2. Establish and calibrate independent spatial/contact-time references; acquire a separate development dataset and locked held-out owner dataset using unmodified sticks and the approved single frontal runtime camera.
3. Prove or reject the ±0.25 inch, ±5 ms and ≤100 ms requirements together with the per-hand/time-window coverage gates in [acceptance-matrix.md](acceptance-matrix.md). No algorithm or UI label can waive those experiments.
4. Implement validated numerical heights, strike detection, symmetry, fluidity descriptors, interruption alerts and endurance analysis only from evidence that supports their definitions. Preserve unavailable values and failed observations.
5. Review the acceptance report and production protection plan with the owner. A draft PR is review material; merging or deploying still requires explicit production authorization.
