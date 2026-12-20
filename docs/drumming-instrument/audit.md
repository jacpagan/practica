# Práctica drumming instrument: audit and delivery plan

Status: repository audit and proposed validation plan; implementation authorized by the owner's subsequent “do it . implement!” instruction. Production deployment remains unauthorized. Physical measurement acceptance has not been demonstrated.

## Evidence and boundaries

This audit inspects local `main` at `6fc27e3` and the additive implementation on `codex/drumming-instrument`. The original checkout was on `codex/remove-broken-links` at `7800a76` with unrelated uncommitted changes. Those changes were not used as a baseline or overwritten. The implementation is isolated in a separate worktree. Local main includes Drums work missing from the original checkout; the earlier preliminary audit's apparent absence of a Drums experiment was therefore incomplete.

**Confirmed** means a repository file or local tool result supports the statement. **Owner-reported** means supplied by the owner without hardware inspection. **Proposed** means an engineering decision awaiting experiment or review. **Unknown** means not established here. Repository configuration is not evidence that a resource currently exists or behaves as configured in production.

Owner-reported target: iPhone 17, iOS 27.2.1. Exact model identifier, OS build, supported camera formats, available storage, and sustained performance are unknown. Local tools report Swift 5.8.1 and Command Line Tools; `xcodebuild -version` fails because full Xcode is unavailable. No physical reference dataset, device run, or accuracy benchmark was supplied or produced by this audit.

## 1. Current architecture inventory

| Layer | Confirmed repository evidence | Implication |
| --- | --- | --- |
| Web client | React 18 SPA, Vite 6, `apps/frontend/src/App.jsx`, `routing.js` | Reuse archive, authentication, session detail, playback and navigation |
| API | Django + Django REST Framework, `apps/backend/practica/urls.py` | Add a small authenticated resource within the existing application |
| Ownership | `Session.user`, owner-scoped `visible_sessions_qs`, token authentication | Measurement access must use the same member ownership |
| Persistence | `settings.py`: SQLite default, PostgreSQL through database environment configuration | Local experiments need no new managed database |
| Media | Session original file; `SessionAsset`; multipart APIs; local ffmpeg and optional MediaConvert | Preserve upload/retry/playback pipeline; live analysis belongs on device |
| Object storage | Optional S3 via django-storages with signed URLs | Reuse private media storage only when recording retention is chosen |
| Cache | Redis dependencies and Compose service | No new cache is required for instrument ingestion |
| Delivery | Single backend container builds/serves frontend; GitHub Actions, ECR, SSM/EC2 path | No microservice or separate commercial analytics platform is justified |
| Operations | Health, readiness, version; backup/health/maintenance workflows | Existing mechanisms are reusable; their live state was not verified |
| Existing drumming experiment | `DrumLibrary.jsx`, `StickHeightTest.jsx`, `drumTracking.js` | Preserve it; colored marker tracking does not satisfy unmodified-stick V1 |
| Native capture | New `apps/ios` in the implementation branch | Source and pure Swift tests are distinct from an installed or validated app |

## 2. Repository and dependency map

```mermaid
flowchart LR
  I[iPhone capture and local measurements] -->|existing token auth; measurement sync| A[Django API]
  W[React archive and replay] --> A
  A --> D[(Existing SQLite or PostgreSQL)]
  A -->|optional recording| S[Existing local media or S3]
  A --> P[Existing ffmpeg or MediaConvert processing]
  P --> S
  G[GitHub Actions] --> E[ECR and SSM deployment path]
  E --> A
```

| Repository area | Responsibility and dependencies |
| --- | --- |
| `apps/backend/practica/` | Settings, middleware, auth/router wiring, health/version responses |
| `apps/backend/videos/models.py` | Accounts/profile, Session/SessionAsset, tags, proof results, routines/journal, legacy review, ML metadata |
| `videos/library/`, `videos/media/` | Owner archive, metadata, upload identity, multipart recovery, private media and processing |
| `videos/reviews/` | Legacy invite, sharing, feedback, reviewer connections and roster behavior |
| `videos/services/` | Media pipeline, notifications, loop metrics and ML-related suggestions/consent |
| `apps/frontend/src/` | React UI, recorder/metronome, route/state hooks, archive/detail, local marker experiment |
| `apps/ios/` | Additive SwiftUI/AVFoundation client and dependency-free Swift measurement core |
| `scripts/`, `.github/workflows/` | Regression gates, release guardrails, SSM deployments, backups; separate songwriting static-site tooling |
| `infra/terraform/` | GitHub OIDC/SSM role and backend instance profile; not a full discovered resource inventory |

Backend declared dependencies: Django, djangorestframework, django-cors-headers, dj-database-url, psycopg2-binary, boto3, django-storages, Pillow, redis, django-redis, python-decouple, gunicorn, whitenoise, django-ratelimit; development tools pytest, pytest-django and Ruff. `requirements.txt` deliberately does not pin versions. Docker uses Python 3.11 and installs ffmpeg and PostgreSQL client libraries; a local environment can therefore differ from a production image.

Frontend runtime dependencies: React, React DOM and Axios. Tooling: Vite, React Vite plugin, Tailwind/PostCSS/Autoprefixer, Terser, Madge, Playwright and React types. `package-lock.json` supplies resolved npm versions. Native work introduces no external Swift package, paid model API, or hosted processing service. SwiftUI and AVFoundation meet the immediate capture/preview requirement; Vision, Core ML and Metal remain candidates requiring evidence, not default dependencies.

## 3. Existing functionality inventory

Confirmed code paths include invite-based account registration and token login; private recording/upload; resumable multipart upload; processing status/retry; original and derived playback assets; session metadata/tags; archive/detail and slow playback controls; web metronome; a Drums-filtered library; private proof/skill sharing; legacy reviewer/invite/feedback/roster workflows; journal/routine/proof-result models and APIs; internal product metrics; ML-training consent and suggestion metadata. Some models and screens are legacy or dormant in the current primary flow. Presence in source does not prove use or current production behavior.

The existing Drums experiment selects local video, detects pink/lime markers, and scales image positions using a manually selected pad/reference. It is useful as a calibration/overlay example. It cannot establish accuracy for unmodified sticks, resolve monocular depth, or validate fluidity. Existing history and workflows remain protected.

## 4. Redundancy analysis

| Candidate | Dependency analysis needed before removal | Proposed treatment and rollback |
| --- | --- | --- |
| Marker experiment alongside native tracker | Drums route, lazy component, tests, user reliance, local-only processing | Preserve; label experimental. Any later removal must restore route/component from prior commit and retain original clips |
| Legacy routines/journal/reviewer surfaces | Model FKs, APIs, links/invites, existing users, migrations, notifications | Leave dormant; propose deactivation only after endpoint/use audit; revert UI switch without dropping tables |
| ffmpeg and MediaConvert alternatives | Production mode, callbacks, jobs in flight, derived asset compatibility | Retain both until live configuration and fallback dependency are known |
| ML-related consent/suggestion code | Existing consent records, management commands, calls from archive endpoints | Do not use for objective instrument scores; do not delete existing data |
| Multiple operational workflows | IAM trust, schedules, recovery dependencies, environment approvals | Inventory live usage separately; never delete as part of drumming work |
| Songwriting static-site tooling in this repo | Hosting pipeline, shared EC2 and IAM dependencies | Preserve; do not mistake unrelated deployed content for disposable code |

No redundancy candidate is approved for removal. “Not needed for V1” is not evidence of redundancy or a deletion authorization.

## 5. Technical feasibility

At 200 BPM, sixteenth notes occur every `60 / (200 × 4) = 75 ms`: 13.33 strikes/second, alternating hands at about 6.67 strikes/second each. The event rate is manageable; optical ambiguity and temporal resolution are the hard constraints.

| Requirement | Assessment | Evidence required |
| --- | --- | --- |
| Native capture and existing archive | Feasible architectural reuse; device integration unverified | Signed device build; permission, capture, sync and playback exercise |
| ±0.25 inch height | Unproven with one frontal monocular camera | Independent 3D/reference measurements across the allowed depth and height envelope |
| ±5 ms strike time | Unproven, especially from video alone | Timestamp reference with bounded uncertainty; missed/extra event analysis |
| ≤100 ms feedback | Plausible target, unmeasured | External end-to-end latency measurement during sustained use |
| All six live overlays | UI controls are straightforward; scientific content is gated | Independent validation for numerical heights and interruption alerts |
| Symmetry/fluidity/endurance | Definitions and reliable input are prerequisites | Verified hand identity and event/trajectory coverage; no blur-based quality claims |

A single image location constrains a viewing ray rather than a unique 3D point. A planar image calibration can correct coordinates in its plane, but the tip moves outside that plane. Known stick length adds constraints but does not remove all depth/occlusion ambiguity, and matched grip does not fix the stick's depth. This is a geometric limitation to test, not something to hide with a model. If the approved setup cannot meet the height target, report failure and ask the owner to review a concrete requirement change; do not quietly add stick markers, a second camera, or a depth sensor.

Video frame intervals are 16.67 ms at 60 fps, 8.33 ms at 120 fps, and 4.17 ms at 240 fps. Half-frame sampling intervals alone are not complete error bounds: exposure, rolling shutter, event definition, blur, dropped frames and interpolation add uncertainty. Audio-assisted detection may improve timing but must account for onset definition, acoustic travel, echoes, microphone processing, and clock synchronization. The initial client does not establish that solution.

Frame-rate support must be enumerated from the active camera format; Apple requires supported frame durations and configuration locking. Never infer capture capability from the product name alone. [Apple capture frame duration documentation](https://developer.apple.com/documentation/avfoundation/avcapturedevice/activevideominframeduration)

## 6. Computer vision experiment plan

1. Establish the owner's actual device/OS/build and camera lens, available formats, orientation, mounting distance, pad dimensions and lighting. Specify a repeatable frontal setup and record its geometry.
2. Capture a reference dataset before automation: isolated stationary heights, controlled lifts, slow strokes, and continuous alternating sixteenths at 40/80/120/160/200 BPM. Use unmodified sticks and matched grip. Include hand crossover/occlusion, pad reflections, sleeves, background motion, low light, deliberate interruptions and camera movement.
3. Use independent side/stereo/high-speed reference instrumentation during experiments only. It must not become a hidden runtime requirement. Benchmark reference error and synchronization before evaluating the app.
4. Evaluate conventional segmentation/edges, line/stick geometry, seeded patch tracking, optical flow and temporal association. Retain raw image observations separately from inferred tips/hand identity. Compare against a simple baseline on held-out recordings.
5. Quantify failure modes by frame, strike, hand, depth and lighting. Template similarity is a heuristic until empirically calibrated; it is not an accuracy probability. Reacquisition must not fill an occlusion with invented points.
6. Profile frame processing, display, dropped samples, memory, recording I/O and thermal state. Keep preview responsive and record why frames were lost. Apple describes dropped-frame callbacks and bounded processing queues; these support instrumentation, not a precision guarantee. [Apple TN2445](https://developer.apple.com/library/archive/technotes/tn2445/_index.html)
7. Introduce Vision only for a measured useful primitive; introduce Core ML only after CV failure is documented and a labeled dataset exists. Evaluate Metal only when profiling identifies a relevant CPU bottleneck. Re-run held-out validation after any algorithm, camera-mode or model change.

## 7. Measurement validation methodology

The proposed protocol to preregister before data collection is in [the acceptance matrix](acceptance-matrix.md). Requirements retain their numerical targets; the engine is not production-ready until held-out evidence satisfies both error and coverage gates. Proposed sample sizes and criteria below are engineering decisions for review, not published standards.

Use separate tuning and test sessions, different capture days, blinded annotation, reference uncertainty estimates, and session-cluster confidence intervals. Report all attempts and unsupported conditions. A null result means unavailable; zero means a measured zero. Never exclude difficult frames and then call the remaining success rate total coverage. Report per-hand and per-time-window coverage alongside conditional errors and missed/extra strikes. A trial fails if coverage is inadequate, even when surviving measurements are accurate.

## 8. Proposed architecture and data model

See [architecture.md](architecture.md) for the API and lifecycle. Keep `Session` as the shared archive identity and attach one `DrummingMeasurement`. Retain measurement observations, provenance, setup and algorithm version by default. Full recording retention is an independent choice. An experimental measurement-only session must not masquerade as a playback-ready video. Native capture/feedback stays local; the existing API/database stores history and the existing media pipeline handles optional recordings.

## 9. Prioritized implementation backlog

| Priority | Deliverable | Exit condition |
| --- | --- | --- |
| P0 | Isolated branch, audit/specs, data definitions and feature gate | Reviewable artifacts; no production mutation |
| P0 | Finite, owner-scoped, idempotent measurement ingestion into shared history | Regression tests cover retries, ownership, missing data and unsupported claims |
| P0 | Native camera preview, explicit setup, overlay controls, local retention and sync | iOS compilation plus actual device capture/sync; pure Swift tests alone are insufficient |
| P0 | Reference rig and annotated owner dataset | Reference uncertainty and synchronization validated independently |
| P1 | Conventional CV benchmarks and calibration operating envelope | Held-out height and tracking coverage gates met or explicit feasibility failure |
| P1 | Audio/video timing experiment | Strike matching, false detections and ±5 ms evidence |
| P1 | Synchronized replay and confidence/coverage graphs | Correct media time mapping; no graph interpolation across missing intervals |
| P1 | Sustained thermal/latency/endurance evaluation | 30-minute trials pass within declared operating envelope |
| P2 | Validated symmetry and interruption alerts | Hand identity and false-alert protocol pass |
| P2 | Defined fluidity descriptors and owner practice benefit study | Repeatable objective metrics plus useful owner decision, no subjective AI score |

## 10. Infrastructure cost estimate

No new recurring infrastructure is needed for local experiments. Incremental new-service cost is **$0 for the local-only implementation**; existing hosting, developer hardware, electricity, and any reference equipment are excluded. Existing AWS charges, instance size, storage volumes, discounts and taxes were not inspected. Do not interpret this as the application's total monthly bill.

Planning example, not a measured bitrate or quoted price: one 30-minute session/day at 10–30 Mbps creates 2.25–6.75 decimal GB/session, or 67.5–202.5 GB of originals per 30 days if all recordings are preserved. A 10% preservation choice reduces original growth to 6.75–20.25 GB/month. Proxies, thumbnails, backups and old recordings add to that. At a hypothetical measured payload size of 5 MB/session, measurements add 0.15 GB/month before database/index/backup overhead. Measure real encoded sizes before provisioning.

Let `S` be average stored GB-month including originals/derivatives/backups, `pS` the region/storage-class unit rate, `G` downloaded GB, `pG` its applicable rate, `R` request cost, `M` media-processing cost and `C` incremental compute cost. Estimate `monthly incremental cost = S×pS + G×pG + R + M + C`. At constant retained growth `V` GB/month with no deletions, end-of-month storage after `n` months is roughly `nV`, and that month's average is approximately `(n−0.5)V`. Full recordings dominate growth.

Use current region-specific rates and actual request/egress patterns before enabling uploads at scale. S3 charges have several components, including storage, requests and data transfer. [AWS S3 pricing](https://aws.amazon.com/s3/pricing/)

No paid API, cloud CV worker, new database, or Apple developer subscription is assumed approved. Development signing/distribution choices, hardware compatibility with required Xcode, reference-equipment availability, and any one-time expenditure remain unresolved. Prefer borrowing reference equipment and an Xcode-capable Mac before buying anything.

## 11. Risk register

| Risk | Likelihood / impact before experiments | Detection and mitigation | Owner |
| --- | --- | --- | --- |
| Depth/perspective biases height | High / critical | Vary depth against independent reference; restrict claims or fail target | CV lead |
| Blur/occlusion/hand swaps | High / critical | Include deliberate failures; preserve missingness and identity uncertainty | CV/QA |
| Timing clock or acoustic bias | High / critical | Common reference pulse; drift/acoustic-distance tests | Measurement lead |
| Thermal/format changes | Medium / high | Long trials; frame interval/drop/thermal logs; invalidate calibration after geometry changes | Native lead |
| Uncalibrated confidence mistaken for probability | High / high | Label heuristic; reliability testing before probability language | Product/QA |
| Old branch removes newer work | Medium / high | Base on inspected local main; preserve original dirty checkout; review current remote before merge | Release lead |
| Recording upload/retention failure | Medium / high | Durable local queue, explicit choice, retry identity, playback gate; retain local evidence on failure | Platform lead |
| Schema/authorization regression | Medium / critical | Feature flag, owner-only queries, negative tests, additive migration | Platform/QA |
| No compatible Xcode environment | Confirmed local gap / high | Obtain compatible existing environment; do not call source-only native build verified | Native lead |
| Storage/processing cost creep | Medium / medium | Default to measurements, measure size, owner recording choice, existing billing review | Owner |
| Attractive metrics without practice benefit | Medium / high | Define one correction per session; compare owner decisions and retention over repeated use | Product/owner |

## 12. Production protection and rollback

The directive overrides the repository's usual automatic production delivery expectation. A draft PR is review material; merging into `main` is a production-affecting step because `.github/workflows/deploy-ssm.yml` deploys code pushes to main. Do not merge or trigger a deployment without explicit owner authorization. Do not apply Terraform, run operational mutation workflows, or migrate the production database during implementation.

Work locally with an isolated SQLite database or isolated local containers and the drumming feature flag enabled only there. Preserve the existing branch's uncommitted files. Review the current remote diff before any future merge; local main is not proof of current production. Run focused new tests and the repository core-loop gate. iPhone compile/device/precision gates are separate and must remain recorded as not run until executed.

For a future authorized release: record previous image/SHA, export and verify a database backup, verify media recovery procedures, review migration SQL and compatibility, and confirm a known-good rollback image. Apply additive schema only, keep feature disabled, then exercise the owner's capture/sync/replay path before enabling a wider envelope. No existing media or measurement data should be destroyed to roll back code.

If the feature malfunctions, stop native sync and disable `PRACTICA_DRUMMING_ENABLED`, then roll forward a fix or deploy the recorded previous image through the existing guarded path. Leave additive tables/rows in place. Old code may not understand measurement-only rows: review and test its archive/detail behavior before image rollback; prefer a compatibility patch or hiding only those rows over database deletion. Restore a database backup only for actual corruption with explicit authorization and a plan for writes made after the backup. Confirm health/readiness/version and one legacy upload/playback/privacy workflow after recovery. A migration reversal that drops the measurement table is not a safe default rollback because it loses retained observations.
