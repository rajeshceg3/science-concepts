# Phone view: the pattern another lane follows

Written 2026-12-12 for the Feynman learning apps, after Space Ripple Detector
(phone-view-redesign). Read this before touching a phone layout. The app folder
next to this file is the reference implementation; when this text and the code
disagree, the code wins and this file gets fixed.

Everything here is the phone view, `max-width: 760px`. Desktop is untouched by
the v2.0 block and keeps its own layout and voids.

## 1. The phone layout

One column, top to bottom, and nothing floats in between:

    header        56px (52px under 640px tall). Wordmark at 15-17px, tools 44px.
    trail         8 stones on one hairline water line, padding 0 22px 10px.
    plate         flex: 1 1 auto, min-height clamp(112px, 19svh, 152px),
                  margin 0 16px, radius 26px.
    read          one block, its own height, never scrolls, overflow hidden.
    action        full-width primary on the floor, back arrow beside it.

The rule that makes it work: **the plate claims every pixel the read does not
need.** The read is `flex: 0 0 auto`; the plate is `flex: 1 1 auto`. So a beat
with two lines of copy gives the plate 550px, and a beat with a stem and three
cards gives it whatever is left. No beat can open a void, because the only
element that can grow is the drawing.

Corollaries:

- `#guide` and `#sheet` are `flex: 0 0 auto`. If you make the sheet grow, the
  void reappears between the read and the action.
- The read never scrolls on a phone. If a beat does not fit, shrink the card art
  (never the caption below 15px, never the tap target below 44px), then the
  plate, in that order.
- The fold / align / no-slice machinery in the app was written for the scrolling
  desktop port. On a phone it must not run: `alignPreTapSheet()` returns early
  and the zone-settle block is skipped. Left on, it hides the step title and
  shrinks the sheet once a run has been through a few steps.
- The trail is the same `#progress` node on both viewports, moved by
  `placeProgress()` on a `matchMedia` change. One source of truth for the walk:
  hollow ahead, inked behind (`.done`), coral and larger at `.here`.
- No gated button leaves a hole: `#next.gone` keeps its slot on a phone
  (`display: block; visibility: hidden`), so the action never jumps between
  beats.

## 2. The answer state

- The takeaway sits at the TOP of the plate as a full sentence, drawn on the
  canvas: "Peaks add, peaks and valleys cancel." Never a two- or three-word
  label. His ruling, 2026-12-12.
- The question state stays bare: no takeaway on the plate until the child has
  answered.
- The answered screen keeps the question. It reappears as a quiet italic echo
  above the receipt card (14-16px, opacity .62). A returning child must be able
  to read what was asked, not only the chip they tapped.
- The two cards not taken are not rendered. The chosen one stays as a receipt
  marker: solid coral for right, dashed coral for wrong. Never a disabled
  button.
- The step title is hidden in both answering beats. The stem is the read; a
  title above it says the same thing twice.

## 3. The transitions

Nothing snaps. Two easing tokens, both in `:root`:

    --ease       cubic-bezier(0.22, 1, 0.36, 1)   things that arrive
    --ease-soft  cubic-bezier(0.33, 0, 0.2, 1)    things that change state

- **The plate moves.** Changing the plate's flex size is a snap, so the beat
  change is a FLIP: measure the plate before the rebuild, let the new beat lay
  out, then play height from A to B over 420ms `--ease` (`morphStage()` in
  main.js). Clear the inline height when it lands so the flex rule owns it again.
- **The read rises in**: `#guide-content.beat-in`, 380ms, 10px up, `--ease`.
  Re-triggered per zone change only, never on a same-zone re-render.
- **The cards deal in**: 420ms `--ease`, 60ms apart (`--i` per card), 14px up
  and a 1.5% scale.
- **The receipt lands**: 460ms spring, 0.97 -> 1.012 -> 1.
- **The verdict follows**: 420ms `--ease`, 90ms delay.
- Reduced motion gets the still version, never nothing: all of the above are
  disabled and every state renders complete in one frame.

Measured on the pond question at 390x844 (device pixel ratio 2): plate height
612 -> 495 -> 373 -> 309 -> 279 -> 265 -> 259 -> 257 -> 256 over 420ms; card
opacity 0 -> 0.58 -> 0.89 -> 0.98 -> 1 over 400ms. Re-run the same trace before
you claim easing.

## 4. The type

The type is drawn for the paper, not the system's.

- One family: **Fraunces**, embedded in the app as `fonts.css` (base64 woff2,
  400 / 400 italic / 600), copied from `batteries/fonts.css` - the fleet's
  paper face. No second family, no Google Fonts call, no network dependency.
- Sizes: title `clamp(24px, 6.6vw, 28px)` at 600; body copy
  `clamp(16px, 4.3vw, 18px)` at 400, line-height 1.45; question stem
  `clamp(17px, 5vw, 20px)` at 600; card caption `clamp(16px, 4.4vw, 19px)` at
  600; primary button 19px at 600.
- The canvas draws in the same face. Canvas text does not re-flow when a font
  arrives, so the app waits on `document.fonts.load` and then re-measures
  (`fit(); draw();`). Any app that draws text on a canvas needs that step, or
  its first paint is measured in the fallback.
- 13px is the floor for canvas text; 15px for a card caption; nothing renders
  smaller.

## 5. How the plate is composed

The plate is a drawing for the frame it is given, not a fixed figure that is
scaled into it.

- The cover composes from the plate's own height: the crash in the upper third
  (0.23H), the ear in the lower third (0.72H), rings at 0.19H, the ear arm at
  0.74 of the width, and a field of space dots as the ground the ripple travels
  through. The teaser chip yields on phones (the title under the plate says it);
  desktop keeps it.
- The caption lane on a phone is 22px plus the line height. Reserving the old
  50px left a dead band under the art in the question beat.
- The answering beats do not dim the plate. It is the thing the question is
  about. (The old 0.78 peek-dim is gone on phones.)

## 6. Card art at the size it is shown

Card drawings are authored for the card's real box:

- the canvas backing store is `cssWidth * min(devicePixelRatio, 3)`, so a 78px
  card at 320 and a 138px card at 430 are both crisp, and a DPR-3 phone is not
  upscaling a fixed 300x200 bitmap;
- stroke weights and dot radii are written in display pixels (`L(v)` converts a
  display-pixel length into the 150x100 composition grid), so a hairline stays a
  hairline at every size;
- the art is painted after the card is in the document (a canvas measured before
  insertion has no box) and repainted on a `ResizeObserver` when the box changes.

## 7. What a reviewer checks

1. Every beat at 390x844 and at 320x568: no page scroll (`scrollHeight ===
   innerHeight`), no inner scroll, the action's bottom inside the viewport.
2. The plate's height changes between beats, and it moves rather than jumps:
   sample it every frame for 500ms and read the curve.
3. The three cards deal in one after the other, and the receipt lands after
   them.
4. The step title and its sentence are both present in the scene beat at 320.
5. The answered screen shows: full-sentence takeaway on the plate, the question
   as a quiet echo, the receipt card, the verdict.
6. The type is Fraunces everywhere, including canvas text, and no glyph is a
   fallback box.
7. Card art is crisp at DPR 2 and 3 (`canvas.width === cssWidth * dpr`).
8. Reduced motion: every state complete, nothing animated.
9. Desktop at 1280 is unchanged by the phone block.

## 8. Known at 320x568 (measured 2026-12-12, not yet fixed)

- The plate in the question beat is 126px: three cards at 78px of art plus a
  three-line stem take 296px of the 568. The scene figure inside that plate reads
  small (the pond's arcs come out about 60px wide). The fix is a short-plate
  composition per scene, drawn from the plate's own height rather than the tuned
  139px frame. It is not a CSS change, so do not try to close it by shrinking
  type or the tap targets.
- The cover plate is 298px at 320 and still carries air around the two lanes,
  though the ripple wavefronts hold it together.
- The last step (the far drum and its teach-back) was not walked at 320 in this
  pass. Treat that state as unverified at that size.
- Landscape and the TV band are untouched by this pass.
