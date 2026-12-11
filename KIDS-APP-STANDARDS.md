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

## The cue standard

For every learning app that gates a step on the child doing something, where a cue points at the thing to act on. Written against hanging-satellite as the reference, verified on its served build at 390x844 and at 1440.

## 1. The wait comes from the sentence

`cueDelay = clamp(1000 + 38.5 * length, 2200, 4600)` ms, measured from the moment the sentence lands on screen. A timer is the one instrument that knows how long the sentence is. Fixed dwell values are the defect this replaces; the pair to hunt is `900 : 1500` and its compact form `?900:1500`.

The floor belongs to the pattern, not to the app family, and each pattern has exactly one minimum:

- **Dwell-only pattern** (the sentence, then one cue after the computed wait): floor 2200 ms. That is the lower bound of the clamp itself, so there is one number and not two; it exists so a very short sentence cannot produce a wait that reads as a flicker. Apps on this pattern today, from the sources I hold: hot-and-cold, levers, magnets-compass, rainbow-light, seasons-playground, gears-teeth, day-and-night, hot-mountain, little-pump, seeing-sound-five.
- **Idle-escalation pattern** (glow at the floor, ring after a further 5.5 s of stillness, immediate ring on a wrong tap): floor 3500 ms, applied as `max(3500, computed)`. The glow is the first signal in this pattern, so it must not arrive before the sentence has had its time. Apps on this pattern today: hanging-satellite, where the glow lands at 6.0 s and the ring at 10.0 s, both far above the floor.

Measured: hot-and-cold, 32-character step, computed 2231 ms, observed 2307 ms.

## 2. Idle sits on top of the floor, never instead of it

Glow at the floor. Ring after a further 5.5 s of stillness. A child reading is also not touching the screen, so idle alone reproduces the mid-read problem it was meant to solve. A timer alone guesses; the two together are the pattern.

## 3. A wrong tap escalates immediately

A tap that is not on the target goes straight to the ring, whatever the clock says. The tap is evidence the child is trying and stuck, and making them wait out another timer punishes exactly the behaviour you want.

## 4. Reduced motion gets a still version, never nothing

Hard rule. Still glow at the floor, still ring at floor plus 5.5, no breathing, no pulse, no travel. Verified by pixel, not by reading the branch: two frames 1.5 s apart are identical (0 changed pixels) while the same two frames with motion on differ by about 3,800 pixels at the target.

## 5. No cue over an answer state

When the step's gate is done, nothing points at anything. That covers the scene cue and the dial knob, and it must hold when the step is re-entered by Back, by replay, or by `?gates=1`. Arm the cue only when the gate is open, and clear it in the update path as well, because the two paths get out of step.

## 6. The ring carries location, not gesture

It sits on the thing to act on. It does not draw a path, an arrow, or a motion.

## 7. Never hide the sentence

The copy stays on screen. It recedes only where the cue shares its visual field: opacity .70, measured on rendered glyph cores (13.60:1 to 5.74:1, clears AA in both themes). Where the cue is spatial and off-text, the copy stays at full strength; hanging-satellite is that case and its sentence measures opacity 1 with the ring up.

## 8. The anti-pattern grep is on the pair of numbers

Search the source for the values, not the constant name. Six apps shared one pasted block and two more carried it by adaptation with renamed identifiers (`ue?900:1500`, `ring3`). A grep on `CUE_DWELL` finds neither of those.

## 9. A gate reports what it could not determine

Every automated check prints its coverage: how many apps were in scope, how many it read, and which ones it could not decide, by name. A count that silently drops the ones it failed on reads as complete when it is not.

## 10. Three checks that are not the property check

- A check has to be the change that ships, or it is evidence about a different thing. Deleting a rule and rewriting its selector are different changes; describing them as one let a sans-serif sentence through a review that was looking straight at it.
- The check after a cascade fix is the rendered element against its design, not the one property you were chasing. The callout had the right opacity and the wrong face.
- A deploy is not verified until a browser has painted it at the size a child holds. The right bytes with `content-type: text/plain` are a page of source code.

## 11. A measurement can be right and still be silent about whether the thing should exist

The floor on hanging-satellite computed correctly for as long as it shipped, from the text of a sentence no child could see, because the element kept its slot, announced itself to a screen reader, and painted nothing. The timing check passed on an app whose premise was absent. So the first check is not the cue; it is that the sentence paints, by pixel, at phone size.

## 12. Read the console, not only the pixels

A cue that never arrives and a cue that has not arrived yet are the same screenshot at 1.2 s; the error in the console is the only thing that tells them apart. Read the console on every walk, on the first walk of an app rather than after the third.

## 13. A scan states the forms it looked for, and an instrument states the state it left

Before a scan decides that something is absent, it names the forms it searched for. A word list can only find what it has words for: the cue scan that produced the C bucket searched for `cueRing|__cue|cue.hidden|cue.visible|CUE_DWELL|cueDelay|id="cue"|hintRing|cue-pulse|pulse-once|dial-pulse|glowRing`, and it had no term for a positioned hotspot button, which is how the first app examined cues. What such a scan answers is "not in these forms", never "not there". The same rule holds one layer down: absence of a ring is not absence of a cue, so a frame is read for any change on the target itself, brightness, outline, lift, scale, or one tile lit among its neighbours, and never for the thing the previous scan expected to find.
 And an instrument states the state it left the app in. A `?step=N` deep link that lands on an already-settled step shows the answered state, where a cue is legitimately gone; seven of fourteen frames in the rescan were void for exactly that reason. Anything that can pre-answer the thing you are measuring cannot measure it.

## Verification, per app, before it is called done

At 390x844, on the served build, with frames:

1. The console is clean from the first paint through the cue. The cue's timer body runs here or nowhere.
2. The sentence paints at 1.2 s, in the app's own face, in the block the design asked for.
3. No cue at 1.2 s.
4. Glow at the floor, no ring.
5. Ring at floor plus 5.5 s.
6. A wrong tap at about 1 s puts the ring up before the floor.
7. An answered step shows no cue at 7 s, on both cue shapes.
8. With reduced motion forced, a still glow at the floor and a still ring at floor plus 5.5, and two frames 1.5 s apart identical.
9. The same sentence check at 1440.

## 1. The wait comes from the sentence

`cueDelay = clamp(1000 + 38.5 * length, 2200, 4600)` ms, measured from the moment the sentence lands on screen. A timer is the one instrument that knows how long the sentence is. Fixed dwell values are the defect this replaces; the pair to hunt is `900 : 1500` and its compact form `?900:1500`.

The floor belongs to the pattern, not to the app family, and each pattern has exactly one minimum:

- **Dwell-only pattern** (the sentence, then one cue after the computed wait): floor 2200 ms. That is the lower bound of the clamp itself, so there is one number and not two; it exists so a very short sentence cannot produce a wait that reads as a flicker. Apps on this pattern today, from the sources I hold: hot-and-cold, levers, magnets-compass, rainbow-light, seasons-playground, gears-teeth, day-and-night, hot-mountain, little-pump, seeing-sound-five.
- **Idle-escalation pattern** (glow at the floor, ring after a further 5.5 s of stillness, immediate ring on a wrong tap): floor 3500 ms, applied as `max(3500, computed)`. The glow is the first signal in this pattern, so it must not arrive before the sentence has had its time. Apps on this pattern today: hanging-satellite, where the glow lands at 6.0 s and the ring at 10.0 s, both far above the floor.

Measured: hot-and-cold, 32-character step, computed 2231 ms, observed 2307 ms.

## 2. Idle sits on top of the floor, never instead of it

Glow at the floor. Ring after a further 5.5 s of stillness. A child reading is also not touching the screen, so idle alone reproduces the mid-read problem it was meant to solve. A timer alone guesses; the two together are the pattern.

## 3. A wrong tap escalates immediately

A tap that is not on the target goes straight to the ring, whatever the clock says. The tap is evidence the child is trying and stuck, and making them wait out another timer punishes exactly the behaviour you want.

## 4. Reduced motion gets a still version, never nothing

Hard rule. Still glow at the floor, still ring at floor plus 5.5, no breathing, no pulse, no travel. Verified by pixel, not by reading the branch: two frames 1.5 s apart are identical (0 changed pixels) while the same two frames with motion on differ by about 3,800 pixels at the target.

## 5. No cue over an answer state

When the step's gate is done, nothing points at anything. That covers the scene cue and the dial knob, and it must hold when the step is re-entered by Back, by replay, or by `?gates=1`. Arm the cue only when the gate is open, and clear it in the update path as well, because the two paths get out of step.

## 6. The ring carries location, not gesture

It sits on the thing to act on. It does not draw a path, an arrow, or a motion.

## 7. Never hide the sentence

The copy stays on screen. It recedes only where the cue shares its visual field: opacity .70, measured on rendered glyph cores (13.60:1 to 5.74:1, clears AA in both themes). Where the cue is spatial and off-text, the copy stays at full strength; hanging-satellite is that case and its sentence measures opacity 1 with the ring up.

## 8. The anti-pattern grep is on the pair of numbers

Search the source for the values, not the constant name. Six apps shared one pasted block and two more carried it by adaptation with renamed identifiers (`ue?900:1500`, `ring3`). A grep on `CUE_DWELL` finds neither of those.

## 9. A gate reports what it could not determine

Every automated check prints its coverage: how many apps were in scope, how many it read, and which ones it could not decide, by name. A count that silently drops the ones it failed on reads as complete when it is not.

## 10. Three checks that are not the property check

- A check has to be the change that ships, or it is evidence about a different thing. Deleting a rule and rewriting its selector are different changes; describing them as one let a sans-serif sentence through a review that was looking straight at it.
- The check after a cascade fix is the rendered element against its design, not the one property you were chasing. The callout had the right opacity and the wrong face.
- A deploy is not verified until a browser has painted it at the size a child holds. The right bytes with `content-type: text/plain` are a page of source code.

## 11. A measurement can be right and still be silent about whether the thing should exist

The floor on hanging-satellite computed correctly for as long as it shipped, from the text of a sentence no child could see, because the element kept its slot, announced itself to a screen reader, and painted nothing. The timing check passed on an app whose premise was absent. So the first check is not the cue; it is that the sentence paints, by pixel, at phone size.

## 12. Read the console, not only the pixels

A cue that never arrives and a cue that has not arrived yet are the same screenshot at 1.2 s; the error in the console is the only thing that tells them apart. Read the console on every walk, on the first walk of an app rather than after the third.

## Verification, per app, before it is called done

At 390x844, on the served build, with frames:

1. The console is clean from the first paint through the cue. The cue's timer body runs here or nowhere.
2. The sentence paints at 1.2 s, in the app's own face, in the block the design asked for.
3. No cue at 1.2 s.
4. Glow at the floor, no ring.
5. Ring at floor plus 5.5 s.
6. A wrong tap at about 1 s puts the ring up before the floor.
7. An answered step shows no cue at 7 s, on both cue shapes.
8. With reduced motion forced, a still glow at the floor and a still ring at floor plus 5.5, and two frames 1.5 s apart identical.
9. The same sentence check at 1440.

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
