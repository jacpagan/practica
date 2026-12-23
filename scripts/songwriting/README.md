# Songwriting static site updates

The live reader uses short, swipeable cards with purpose-based colors and locally generated MP3 narration for all 271 cards. The curriculum is organized into eight weekly challenge-and-lesson paths followed by an unnumbered Final Review. `site/` contains the published assets. The current card's exact text is checked against `card-audio.js` before playback, so a changed card cannot silently play an outdated recording.

Touchscreen gestures use native touch events with horizontal direction lock, vertical scrolling and pinch zoom preserved, browser edge swipes reserved, and compatibility-event suppression. Mouse and pen keep pointer-event handling. Narration uses standard HTML audio, highlights words as they are spoken, and advances through the current week. It pauses for practice and quizzes, stops on manual navigation, and has explicit loading/error states. Optional challenge prompts and examples have their own Listen controls.

The dedicated `songwriting-static.yml` workflow on this branch runs `update.py` using the existing production OIDC/SSM role. It downloads and verifies `activate_release.py` from the exact checked-out commit. That script stages only allowed site assets from the immutable public source archive, retains the existing site assets and previous release, switches only `/opt/songwriting/current`, verifies HTTPS content, audio byte ranges, and neighboring site health, and restores the previous link if verification fails. No DNS or nginx changes are made.

`deploy.py` and `install.sh` remain the historical first-install process; routine updates use `update.py`.

Validation before this release: weekly curriculum structure and bookmark-migration regressions, native-touch gesture regressions, recorded playback lifecycle/error tests, exact text-to-audio coverage for all 271 cards, successful MP3 decoding for every recording, and browser-observed audio playback plus stop-on-navigation. Physical iPhone testing remains a separate device check.

Word timings are matched to the exact spoken text and audio path in `site/card-word-timings.js`. Regenerate and review timings when the narration or text changes. Run `node scripts/songwriting/check-listen-along.cjs` to check timing data against the current cards and recordings. Background playback needs confirmation on the target phone.

## Languages

The visible English / Español / Français switcher translates the curriculum and all optional challenge prompts and examples. Switching preserves the semantic card, quiz answers and open challenge. The browser remembers the preference under `songwriting-language-v1`. Source document filenames retain their original language.

English uses the existing recordings and synchronized word timings. Spanish and French use hosted MP3 recordings (Paulina for Spanish and Thomas for French), so Listen does not depend on installed browser voices. They do not use recorded word timings. Background playback depends on the browser and device.

Translations are keyed by English source text in `site/translations.js`; UI and preference handling live in `site/language.js`. After changing English text, update both translations and run `node --test scripts/songwriting/tests/*.test.cjs` and `node scripts/songwriting/check-listen-along.cjs`. The release activator allows the two language scripts and verifies their deployed bytes before retaining the new release.

## Rebuild translated narration

Run `node scripts/songwriting/build-localized-audio.cjs` followed by `python3 scripts/songwriting/render-localized-audio.py` on macOS with the Paulina and Thomas voices and ffmpeg installed. The manifest resolves each recording by the exact translated text, including every quiz option, optional challenge and example. Changed text must be regenerated. Run `node scripts/songwriting/check-localized-audio.cjs` to check all 700 entries. Each release checks the manifest and HTTP byte-range delivery for both languages.
