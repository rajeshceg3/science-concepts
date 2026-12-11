# Kids app standards

Standing rules for every kids' learning app in this repo: new builds, fixes, and templates.
Enforced by the walker scripts in `kids-app-standards/` before any package is sent.
Not linked from any README, index page, or atlas.

## Teaching

- One idea per screen. Visual first: the visual teaches, text supports.
- Why-progression: every step answers the why raised by the last; beat titles in question form.
- No analogy framing. Define every term before use. Honesty line on simplifying cards ("The drawing is a simple diagram...").
- No text on the art itself.
- Sound off by default.
- Light first paint (night-art apps exempt).

## Typography

- **Uppercase is for labels, never for a sentence.** Caps read as a stamp, not a voice. Keep all-caps for a word or two that reads as a mark: a badge, a brand lockup, a silkscreen part name, an axis or diagram label, a one- or two-word control. Never for a question, an instruction, a caption, a step title or a lesson title, whichever way the caps arrive: a `text-transform` rule, a literal all-caps string, or `.toUpperCase()` on authored text.
- **Fix the mechanism, not the wording.** Delete the `text-transform` or the `.toUpperCase()` so the sentence renders as authored. Do not retype the sentence in Title Case; that quietly turns prose into a label.
- **Measured example (2026-12-11, 390x844).** `#workshop[data-zone="question"] #step-title { font-size: 15px; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.72 }` shouted "What can one beep tell us?" in Sky Clock Detective. Fixed to `26px / weight 780 / text-transform: none / opacity 1`. A step title is a sentence, so it carries itself at title size; a kicker style belongs only on a label.
- **Applies to every learning app in all four category repos** (science-concepts, math-workshop, tech-concepts, playground-lab), not only the kids apps in this repo.

## Cue timing and the question sentence

- **The wait scales with the sentence; never a flat dwell.** The cue ring marks the thing to touch, and the sentence that asks the question is the premise. A fixed dwell puts a pulsing ring next to a sentence nobody has finished reading: two invitations at once, and the eye takes the moving one, so the learner acts before reading why. The wait is `clamp(1000 + chars * 1000 / 26, 2200, 4600)` ms, and 1800 ms under reduced motion. Measured (2026-12-11): a 55-character question gets 3.12 s; a 150-character one gets 4.6 s.
- **The copy recedes while the ring is up, to .70 and no further.** .70 is where body text still clears AA in both themes. Measured on the rendered pixel, not the declared style, on gears-teeth (2026-12-11): the glyph core is 13.60:1 at opacity 1 and 5.74:1 at .70, both above the 4.5 body-text bar. The number is the reason, not "it looked fine", so the answer does not depend on anyone's judgement about a font size. Never hide the sentence. The fade is the second safeguard; the wait is the first.
- **Both clear on the first pointerdown.** Nothing stays dimmed once the learner is acting.
- **Two kinds of cue, two different fixes.** A cue that marks an answer belongs on the question phase, where it cannot arrive while the premise is unread; six apps in this fleet already work that way. A cue that marks a tap target has to exist during the premise, so its fix is the wait plus the fade, never relocation. Do not move a tap-target cue to the question phase.
- **The fade has to win on specificity or it never renders.** `#callout.show { opacity: 1 }` and `#callout.muted { opacity: .70 }` carry the same specificity, so `.muted` must sit after `.show` in the sheet. A rule that silently loses on specificity is a rule that never rendered. The transition may come from the app's own existing `#callout` rule rather than a fixed .45 s; gears-teeth already carries `transition: opacity .22s`, and the fade is correct at that speed. Check the rendered pixel, not the declared style: a computed opacity of .7 with unchanged glyph colour is the failure this line is about.
- **The old pattern, as searchable strings.** `CUE_DWELL`, `+ CUE_DWELL`, `performance.now() + (RM2 ? 900 : 1500)`. Five apps shipped it, all five from one pasted eight-line block (batteries, gears-teeth, magnets-compass, hot-and-cold-lab, levers-and-pulleys-lab). The pre-gate lint should fail a package carrying any of those strings, or one that dims `#callout` below .70.
- **Applies to every learning app in all four category repos** (science-concepts, math-workshop, tech-concepts, playground-lab), not only the kids apps in this repo.

## Interaction rules that have burned us (now impossible)

1. **State-based walker assertions only.** Never assert via button label text or visibility of text: a hidden button's textContent still reads "Play again". Assert completion via state (Next enabled flips, step id, model flags). A walker leg that cannot fail is a defect.
2. **Gate beats on events, never on decaying state.** A beat must never require a value that decays with time (amplitude, energy, a fading ring). If the child idles, every target must still respond. Walker: idle 10 s, then perform the input, at every gated step (`ssidle.cjs` pattern), plus a Back-then-forward rescue pass.
3. **No instruction strings anywhere.** No imperative "Tap X first" / "Drag the peg" / "Look at the scene" text in the DOM, scene copy, canvas text, or post-pick feedback hints. Layout carries it: Next absent with reserved space, emphasised chips, pulse cue on the target. Control labels are allowed. Remove strings from the DOM entirely, not just hide them; an emptied hint element needs `:empty{display:none}`.
4. **Cue ring on the correct target, every pick.** Resolve the target by its semantic id, never by slot or array index (a shuffled layout broke this once). Walker asserts cue projection 0-6 px from the true target at every pick, at every viewport, and the ring must be plainly visible on the smallest viewport at 568x320 and 320x568.
5. **Hit volumes must not ride animations.** A hit target parented to a bobbing or opening group moves under the child's finger. Keep hit volumes static, sized to the union of animated states; verify with repeated same-spot real taps.
6. **Drags need room to the screen edge.** A drag target near the edge cannot be dragged outward. Place targets inside and prove the full gesture from a fresh start at 320x568.
7. **Frame-rate independence.** Physics and gates advance by wall-clock dt with a clamp of at least 250 ms. On a software renderer at 1440x900 a beat must unlock in roughly the same wall time as on a phone.

## Floors, measured by script at every state

- DOM text 14 px minimum computed size, everywhere. SVG-only labels 13 px minimum.
- Tap targets 44 px minimum by real pointer scan, including picked/correct chip states (box-sizing border-box; min-height includes border and transform).
- No disabled controls, ever. Hide with reserved space instead.
- Reserved height so nothing shifts when the answer replaces the question or feedback appears.

## Keys

- ArrowRight/ArrowLeft step through; guard Shift/Ctrl/Alt/Meta and e.repeat.
- Arrows are ignored from focused utility buttons; Space from body never advances.
- Finale: ArrowRight is a no-op whenever Next is the restart ("Begin again" / "Play again" / "Light it again"). Check per app at touch time.
- Once a chapter is completed, Next stays visible when returning via Back.
- Next sits in one fixed slot; never auto-advance.

## Pre-send checklist (every package)

1. Grep the DOM of every step for pre-pick answer leaks, including scene captions and canvas text. Strings must never state or lean toward a chip's answer; numbers-only measurement lines are fine.
2. Cue ring visible by eye on the smallest target at 568x320 and 320x568, facing camera.
3. Probe every state at 320x568, 390x844, 568x320, 800x600, 1024x768, 1440x900 for inner scroll (scrollHeight <= clientHeight of every scroll container). Teach-back/finale is the tightest state; always probe it, pre-pick, post-pick and taught.
4. Reserved height: nothing shifts when answer replaces question.
5. No instruction strings in the DOM (rule 3).
Attach the walker's own frames for each.

## Package discipline

- tgz + md5 (in the note) + merged SHA256SUMS (tgz sha + per-file sha256), extract-verified.
- Every file the page loads is in the package.
- True-viewport frames from the walker.
- Report exact measured numbers, an itemized change list, judgment calls beyond the brief, and an "Unverified" line for anything not run. Bar is 9.5/10.
- Release note says: set the atlas url for the stop that shipped. Canonical hosts only.

## Walker scripts (`kids-app-standards/`)

- `sswalk.cjs W H` - Seeing Sound full real-gesture walk: per-step completion via state, cue 0-6 px per pick, finale keys, frames.
- `ssidle.cjs W H [ab]` - idle-10s-then-input at every gated step; pass b is the direct step-4 decay regression.
- `ssfont.cjs W H` - per-beat font-floor scan incl. the info sheet (?beat= apps).
- `skyfont.cjs DIR W H [steps]` - font-floor scan per step, pre/action/every pick (?step= apps: sky, black-hole).
- `dnk.cjs DIR TAG '[[W,H],...]' [light|dark]` - Day-and-Night full walk: fonts, disabled controls, scroll, finale ArrowRight hold.
- `fsw.cjs DIR TAG WxH [dark]` - Fair Shares full walk: fonts, 44 px taps, disabled, hscroll, finale ArrowRight no-op.
- `bt2.cjs DIR '[[W,H],...]'` - Batteries walk: per-step tap advance, fonts, dock bounds, scroll.

Playwright: `/tmp/ft/pw/node_modules/playwright-core`, chrome `/usr/bin/google-chrome`,
args `--no-sandbox --use-gl=swiftshader --enable-unsafe-swiftshader`. Max two browsers in parallel.
