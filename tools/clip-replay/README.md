# Local recorded-clip experiment

This development tool reuses `apps/ios/Sources/DrummingCore/TemplateTracker.swift`. The local Swift reader decodes the original video using AVFoundation, applies its display orientation, and sends every analyzed frame's timestamp and inferred candidates to a small loopback review page. It does not create another practice archive, change the backend, or deploy anything.

## Start

On the existing Mac, run from the repository root:

```sh
bash scripts/run-clip-replay.sh
```

The launcher compiles the shared tracker locally with the installed Command Line Tools, starts `http://127.0.0.1:8784`, and opens the page. No full Xcode, Apple Account, Python package install, model, or paid service is needed. Python 3 and the existing macOS SDK are required. Use `--no-open` to start without opening a browser or `--port 8785` to choose another local port. Press Control-C in the terminal to stop.

The first build can take a few minutes on the owner's Intel Mac. Analysis is offline and may run slower than playback; the displayed analysis time is not live feedback latency. Synchronous AVFoundation reader APIs retain compatibility with the installed macOS SDK; its deprecation warnings do not establish compatibility with future SDKs.

## Record and review

1. Use the iPhone's ordinary Camera app, a fixed front-facing stand/tripod position and steady bright light. Record about 20 seconds of matched-grip alternating single strokes. Keep the pad and both unmodified stick tips visible throughout the motion. Include a brief still pose once your hands are in position. Use normal Video mode, preferably 1080p/60 fps if offered; keep the original file, audio and timestamps.
2. Transfer the original MOV/MP4 to this Mac using USB import or AirDrop. Do not upload it to ChatGPT, GitHub, the Práctica archive or a cloud video service for this local experiment.
3. Choose the file on the local page. This makes a retained working copy in the private dataset folder on this same Mac. The original is not altered or removed. The first experiment accepts clips up to two minutes and 600 MiB. If the browser cannot play the original iPhone MOV, try the same local address in Safari.
4. Pause on a clear still frame, mark the actual left tip, then the actual right tip without changing the frame. Click **Track from this frame**. The decoder chooses the first source frame at or after the requested time and records both times; small seed-time differences remain visible.
5. Replay slowly. Cyan and pink marks are inferred template candidates, not established tip identities. Tracking loss and ambiguous overlap remain missing; the tool does not fill the path or silently reacquire a different object. Choose a new starting frame and new seeds for a fresh run if needed.
6. Pause at selected source frames and mark each hand's result **Correct**, **Wrong** or **Unclear**. These owner checks are stored separately from raw detections. They describe selected hand/frame checks and are not a whole-clip accuracy score.

## Privacy and evidence

All imported originals, working copies, reports, requests, manual checks, logs and binaries live under repository-root `local-drumming/`, excluded by `.gitignore`. Inputs use opaque IDs; filenames are not used as filesystem paths. Do not force-add this folder or publish real clips or extracted frames. The tool makes no outbound requests. Its server binds only to `127.0.0.1`, rejects foreign Host/Origin mutation requests, and sends a same-origin content policy. It is a development tool for a trusted personal Mac, not a multi-user or internet-facing service.

Reports preserve source presentation timestamps, requested/actual seed time, image dimensions, algorithm version, candidate and missing counts, timestamp gaps and processing duration. Frames before initialization are not counted as analyzed. Candidate coverage includes wrong matches and cannot substitute for correct-tip tracking coverage. Similarity is uncalibrated detector evidence, not a probability. Owner reviews are a selected sample; no confidence interval or full acceptance result is inferred from them.

This tool does not measure physical stick height, strike-time accuracy, symmetry, fluidity, endurance or end-to-end live latency. Source video timestamps and visible dots are not independent spatial/contact-time references. Physical acceptance still requires the approved reference protocol and eventual iPhone tests. Real owner footage has not been analyzed until a clip is supplied and locally checked.

## Verification

```sh
# Build locally with the normal launcher first, then stop the server.
python3 -m unittest discover -s tools/clip-replay/tests -p 'test_*.py' -v
node --test tools/clip-replay/tests/helpers.test.mjs
bash apps/ios/scripts/test-core.sh
```

The integration fixture generator uses the already installed `ffmpeg` only for tests. It creates synthetic moving textured patches and deliberate occlusion. The tests verify decoding, orientation, gaps, local range playback, retention, manual-review storage and cross-origin refusal; they do not benchmark real unmodified sticks.

The opt-in browser test additionally needs the repository's existing Playwright installation available to Node (for example through `NODE_PATH`). Set `PRACTICA_BROWSER_TEST=1` for that test. It uses only generated fixtures, checks the full local workflow, and asserts that browser requests stay on loopback. Never use the automated screenshot fixture path with a personal clip.
