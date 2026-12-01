# Make It Move (v1, build round 6)

Static site, no build step, no server, no model calls, no network requests. Open index.html or host the folder as-is.

- physics.js : one shared 2D physics core (circle bodies, polyline ground, rolling friction, string constraint). Fixed step, deterministic.
- scenes.js  : 7 scenes (ball-hill, drop-bounce, friction, pendulum, push-cart, ramp-launch, sketch). Each scene builds a world, records a run, measures it, and writes its lesson from the measurement. No number in any lesson is typed by hand.
- match.js   : phrase to scene (stems, synonyms, typo tolerance, phrase bonuses). No model.
- app.js     : UI, playback, drawing (sketch = draw the ground line, the ball rolls down it), Web Speech voice input with typing and chips as fallback, sound (off by default, choice remembered), theme (light default, remembered).

Deep links for checks: index.html#scene=pendulum&step=2 (&pick=right|wrong, &t=seconds, &theme=dark).

Notes
- Voice: the Web Speech API in Chrome sends audio to the browser vendor's recognizer. Nothing is sent by this app. The mic button is hidden when unsupported or denied.
- No child name or personal data anywhere. localStorage keys: mim.sound, mim.theme only.
