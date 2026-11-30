# How a Lighthouse Lens Works (working source, checkpoint 1)
Static site: app/index.html, styles.css, main.js. No build step.
Serve: cd app && python3 -m http.server 8970
Tools (Node 22, google-chrome headless, no npm deps): tools/cdp.mjs (screenshot + eval), tools/shot.sh (W H STEP TAP WAITMS OUT), tools/walk.mjs (real-touch walk: node walk.mjs W H)
