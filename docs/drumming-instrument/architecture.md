# Práctica drumming: architecture specification

Status: implementation foundation plus proposed validated-engine design. Physical-height, strike-time, fluidity and interruption capabilities are gated by [acceptance-matrix.md](acceptance-matrix.md). A current source implementation is not evidence of camera or precision acceptance.

## Decisions

Keep native capture and live analysis on the iPhone. Reuse the existing token authentication, Django API, `Session` archive identity, database, optional video storage, media-processing pipeline and web playback. Add no processing service, message broker, cloud model API, recurring integration or external Swift dependency. Retain legacy users and workflows.

Use SwiftUI for the capture interface, AVFoundation for preview/sample delivery and optional recording, and a small pure Swift core for serialization, template-baseline experiments and deterministic math. Evaluate Vision for a demonstrated primitive, Core ML only against a documented conventional-CV failure with held-out data, and Metal only after profiling. Framework availability does not establish measurement feasibility.

## System boundaries

```mermaid
sequenceDiagram
  participant O as Owner
  participant I as iPhone
  participant A as Existing Django API
  participant D as Existing database
  participant M as Existing media pipeline
  participant W as Web archive
  O->>I: Choose tempo, setup, recording retention
  I->>I: Preview and experimental local observations
  O->>I: Stop
  I->>I: Persist measurements and chosen recording
  O->>I: Sign in and sync
  I->>A: Existing token login
  opt Recording chosen
    I->>A: Existing session upload with retry identity
    A->>D: Create ordinary Session
    A->>M: Process optional recording
    A-->>I: Existing session ID
  end
  I->>A: POST drumming-sessions, stable UUID
  A->>D: Attach measurement to existing Session or create measurements-only Session
  A-->>I: Measurement ID and shared session ID
  W->>A: Existing owner archive and session detail
  A-->>W: Summary and experimental evidence
```

A retained recording is uploaded before the measurement is attached, so the capture has one server `Session` identity. A measurements-only capture creates a `Session` with `processing_status='measurements'` and no video file. It must not enter transcoding, claim playback readiness, or produce a shareable phantom recording. A failed sync retains local data. The local archive is a recovery queue for the shared record, not a second independently edited product history.

The initial native uploader uses the existing session upload contract. Durable upload identity prevents duplicate recordings on retry. Long-file resumability through the existing multipart path remains an integration task if not implemented by the current client; its existence on the web does not imply native resumability. Background transfer, low-storage recovery and app termination during writing require physical tests.

## Data model

| Entity | Fields/relationship | Rules |
| --- | --- | --- |
| Existing `Session` | Owner, title/series, optional video path, duration, recording time, processing state | Remains the archive identity and ownership authority |
| New `DrummingMeasurement` | One-to-one `session`; stable client UUID; started time; precise duration; BPM; capture metadata; calibration; observations; strikes; immutable derived sample/candidate counts; payload digest; created time | Immutable ingestion; no client-controlled “validated” state; delete cascades with the owned Session |
| Existing `SessionAsset` | Original session FK, proxy/HLS/sprite/VTT references and metadata | Reuse optional-recording derivatives; never treat proxy timestamps as original sensor time without mapping |
| Proposed future validation artifact | Engine/configuration/version, operating envelope, reference dataset identity, protocol, analysis outputs and approval | Required before enabling precision claims; not a client assertion |
| Proposed future calibrated metric | Quantity, unit, provenance, time/hand, uncertainty, calibration and validation-artifact references | Null until supported; no reuse of subjective proof-result source/score fields |

The current migration adds the measurement table and a measurements-only processing-state choice. It does not rewrite existing recording paths or remove old data. JSON arrays are a bounded owner-pilot storage choice, not a reason to create a time-series service. Reconsider normalized rows or compressed versioned observation assets only after measured volume/query needs justify migration.

Capture metadata should retain algorithm version, actual device and OS build, camera/lens/format, image dimensions, requested and delivered frame rate, timestamp clock basis, receive/drop/discontinuity counts, decimation rate, exposure when available, thermal state, stop reason and recording outcome. Missing metadata must be explicit; initial instrumentation is incomplete. Preserve source observations or a reference subset when validating an algorithm change.

Calibration should retain status, method, manual selections, reference dimensions and uncertainties, orientation/camera geometry, creation time and invalidation reason. Current image-plane guides have `unvalidated` status and cannot convert a tip ray into trusted 3D inches. Camera movement, lens/orientation/format changes or a different pad setup must invalidate applicable geometry. A quick setup flow remains subordinate to a valid operating envelope.

## Observation contract

`POST /api/drumming-sessions/` uses the existing `Authorization: Token …` convention and is disabled unless `PRACTICA_DRUMMING_ENABLED=true` in the isolated environment. Owner-scoped `GET /api/drumming-sessions/` and `GET /api/drumming-sessions/{id}/` expose retained records. Session list/detail carry a small measurement summary. Immutable `sample_count` and `candidate_count` are derived from accepted observations at ingestion, never trusted from client input. The archive query joins the measurement relation while deferring raw `observations`, `strikes` and `capture_metadata` so archive cards do not load those large JSON arrays.

Required capture fields are `client_session_id` (UUID), `started_at` (ISO 8601), `duration_seconds` (1–1800), `bpm` (20–200), `capture_metadata` (object), `calibration` (object), `observations` (array), and `strikes` (array). Optional `recording_session` references an existing recording owned by the current member. Current bounds are 20,000 observations and 25,000 strike records; metadata objects are limited to 16,000 serialized characters each. The measurement endpoint bounds the whole JSON request at 8 MiB independently of the legacy video-upload limit; `started_at` more than ten minutes in the future is rejected.

Each observation carries `t_seconds`, `hand` (`left`, `right`, `unknown`), nullable normalized `x`/`y` in image coordinates, nullable `confidence`, a `missing_reason` when coordinates are absent, and `provenance` (`observed` or `inferred`). Current client candidate coordinates are inferred. A `confidence` value is raw template similarity, not a calibrated probability. Coordinates must be jointly present or absent, finite and within [0,1]; timestamps must be ordered, unique per hand/time, and inside the capture duration.

`height_inches` and `uncertainty_inches` must currently be null or absent. Calibration status is restricted to `unvalidated`, `invalid`, or `expired`. The server reports `validation_status='experimental'` and unavailable precision metrics regardless of client claims. A supplied `strikes` entry names source (`audio`, `video`, or `reference`), time, hand and uncertainty in milliseconds, but ingestion alone never certifies it. The native baseline sends an empty strike array until a validated detector exists.

A globally unique stable UUID plus immutable normalized payload supports idempotent retries. The same member retrying identical data receives the existing resource; changed observations with an existing identity must return conflict rather than overwrite evidence. Concurrency must not create two records for one UUID, including when referencing existing recordings. The retained-recording path locks the owned Session and rechecks UUID/payload identity after acquiring the lock so an identical concurrent retry returns the original resource. Other members' resources must not be disclosed or attached, even when guessed IDs or UUIDs are supplied.

## Time and measurement semantics

Use sample presentation timestamps relative to the first captured frame for trajectories and media. Wall-clock start time is for archive ordering, not millisecond strike comparison. Record the capture-to-metronome time mapping before computing phase errors. An animated visual metronome may guide practice without being precise enough to validate timing.

The initial native baseline downsamples images for template tracking and stores snapshots at about 5 Hz per hand. Those stored snapshots support inspection and missingness examples; they cannot reconstruct 200 BPM stick trajectories, true peak height, continuous fluidity or ±5 ms strike timing. Candidate coverage is the fraction of stored snapshots with candidate coordinates. It is not full-frame tracking coverage, nor evidence that the candidate is the true tip. Full-rate coverage and independent correctness labels are required by the production gate.

A graph must label normalized image position as such, preserve gaps, and identify whether a displayed quantity was observed or inferred. Never display normalized vertical position as inches. Any replay time cursor uses the documented source-media offset and rate; processed proxies can introduce a mapping error that must be tested. Native recording currently captures video without establishing a synchronized audio onset detector.

## Retention and privacy

Measurements are saved locally on stop and retained by default. Full recording retention is chosen independently. Credentials belong in Keychain; measurement/video files use iOS file protection. Bind the local sync record to the authenticated server/account before network mutation so an account switch cannot attach pending evidence to another member. Explain local-only, pending, failed and synced states.

A server failure, timeout or retry must not delete local measurements or silently create an extra history item. A recording failure must not erase useful observations or claim a recording was retained. Local file deletion, recording-only removal on server, background transfer and crash recovery must be validated explicitly before promising those lifecycle guarantees. Existing whole-Session deletion should continue to remove that Session's measurement relation according to owner permission rules.

## Release and compatibility

Use the existing core-loop gate and new permission/ingestion tests. The offline `scripts/drumming/evaluate.py` reference-CSV evaluator is an initial analysis aid (for example, `python scripts/drumming/evaluate.py reference.csv --metric height_inches`); it must not label synthetic data or a small convenience dataset as independent production evidence. The complete reference, session clustering, uncertainty and stratum protocol remains in the acceptance matrix. Keep the feature default off. When disabled after observations exist, raw measurement endpoints return 404 while owner-only archive summaries expose `{id, available: false, validation_status: "experimental"}`. The web detail explains that the instrument is disabled, preserves owner deletion and links to the existing recording detail controls when a recording exists; it must not render a phantom video for measurement-only rows. Build the native target with a compatible Xcode environment and run it on the owner's actual device before calling the client usable. Pure Swift tests validate deterministic behavior only. Physical calibration, strike precision, latency, confidence, thermal and reference gates remain independent.

Do not merge to `main` or invoke the production deployment workflow without explicit authorization; main pushes deploy automatically. Rollback should disable the feature and retain additive measurement data. Test old-client behavior against new measurements-only archive rows before reverting application images. See [audit.md](audit.md) for the full protection and recovery plan.
