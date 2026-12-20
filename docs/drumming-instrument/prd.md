# Práctica precision drumming: proposed PRD

Status: owner-authorized implementation direction; numerical performance targets remain unvalidated. This document elaborates the current direction in `docs/practica-master-spec.md`; the master spec remains the product source of truth. No commercialization is planned for V1.

## Purpose and owner outcome

Help the owner see whether a single-stroke roll is consistent, identify a specific timing/height problem supported by evidence, and compare later practice using the same measurement definitions. Keep one private product and one shared session history. “More graphs” is not a success criterion; a useful correction backed by repeatable measurements is.

## Approved operating setup

One practice pad, two unmodified sticks, matched grip, one camera positioned in front of the drummer, and continuous sixteenth notes up to 200 BPM. The first validation device is owner-reported iPhone 17 running iOS 27.2.1. Verify exact device/OS and runtime camera capability before declaring support. Experimental reference equipment may be added during benchmarking; it is not part of the daily runtime setup.

Targets are stick-height error within ±0.25 inch, strike-time error within ±5 ms, and live feedback latency no greater than 100 ms. These are requirements to prove, not capabilities conferred by writing a client. The statistical interpretation and failure rules are proposed in [acceptance-matrix.md](acceptance-matrix.md).

## Primary practice flow

1. Open native capture; see the camera as the main surface. Choose tempo and whether to retain the full recording. Measurement retention is on by default.
2. Perform a quick guided setup: stable front-facing camera placement, pad/reference alignment, and tip initialization. Show calibration status and its limits. Current image-plane setup is not valid physical-height calibration.
3. Practice while the camera remains visible. Overlay settings are independently controlled and persist locally. Unavailable overlays have a clear explanation.
4. Stop; save timestamped observations and coverage/missingness locally before attempting sync. Preserve the full video only when chosen.
5. Reopen the session from the same web archive. Inspect available evidence, replay preserved video slowly, and use a shared time cursor for measurements when a validated media mapping exists.
6. Compare like-for-like sessions over time. A missing or invalid metric stays unavailable and must not improve an aggregate score.

## Live overlay requirements

| Overlay | Desired behavior | Scientific gate |
| --- | --- | --- |
| Tip tracking | Separate left/right positions, optional candidate marks | Candidate marks must say experimental; verified tip and hand identity require reference evidence |
| Height references | User-configured lines aligned with calibration | Image-plane guide lines cannot be labeled true inches |
| Numerical heights | Per-tip height with uncertainty | Disabled/unavailable until physical-height gate passes |
| Motion trails | Short recent path with gaps shown | Do not bridge missing observations or infer fluidity from blur |
| Visual metronome | Tempo reference through 200 BPM and sixteenth subdivision | Display animation is not a ±5 ms timing instrument without validation |
| Motion interruption alert | Alert for a defined, sustained, validated interruption | Off/unavailable until false-alert, coverage and latency gates pass |

Visual guides may be useful before measurement validation, but UI must not imply that a reference line or seeded template establishes a physical quantity. The owner can hide any optional overlay without disabling observation capture or changing measurement provenance.

## Post-practice requirements

Timing accuracy requires reference-aligned strike timestamps, event uncertainty, the target grid definition and its clock basis. Show early/late error only when grid synchronization is known; otherwise show explicitly named interval deviations. Height requires a validated physical calibration and valid hand/tip identity. Symmetry compares the same valid quantity between hands and reports the eligible sample count. Fluidity uses predeclared kinematic descriptors on sufficiently observed trajectories; it is not a subjective technique grade. Endurance reports changes over comparable elapsed windows and coverage, without inferring physiology or fatigue from appearance.

Slow replay requires a preserved recording; measurement-only sessions must explain its absence. Graphs use the recording/measurement clock mapping, show missing intervals, and carry units/provenance/uncertainty. History stores device, setup, calibration and algorithm versions so incompatible runs are not silently pooled. No overall AI technique score, leaderboard or public discovery is introduced.

## Measurement truth rules

Direct observations include received image samples, their timestamps, user choices and reference readings with known provenance. Inferred quantities include template candidate locations, hand assignment, physical height and strike events derived from image/audio. An algorithmic location is not ground truth even when measured in pixels.

Every result must expose validation status, calibration status, sample/eligible counts, missing reasons, uncertainty where established, and confidence semantics. Heuristic similarity is not a calibrated probability. Null represents unavailable data; zero is reserved for measured zero. No interpolation fills missing data for acceptance testing. Record unsupported operating conditions as failures or exclusions declared in advance.

## Scope and product safeguards

Reuse existing authentication, owner-scoped sessions, database, APIs, private storage and release mechanisms. Preserve recordings, members, legacy workflows and existing experiments. Do not change the approved hardware setup, purchase services, introduce ML, or remove components to make a target look feasible without a separate evidence-based proposal. Commercialization, marketplace features, teacher workflow expansion, new practice-plan systems and subjective scoring are outside V1.

A source-only native prototype is an implementation milestone. A device-tested instrument is a later milestone. Production readiness requires held-out independent evidence for the declared operating envelope and an owner-reviewed acceptance report. Deployment requires explicit authorization, even if a branch and draft PR exist.

## Release progression

**Foundation:** native preview/setup and optional recording, local observations, feature-gated authenticated sync, shared history, experimental provenance and gaps. Physical heights, strike timing and interruption alerts remain unavailable where unsupported.

**Measurement feasibility:** acquire references, compare conventional CV alternatives, prove/reject monocular height and timing feasibility, then define supported modes and operating envelope from results.

**Validated owner instrument:** meet all physical acceptance gates on the owner's device, sustain a long practice session, confirm retention/replay/privacy, and demonstrate that the owner can make and assess a useful practice correction. Retain every validation report alongside algorithm/calibration versions.
