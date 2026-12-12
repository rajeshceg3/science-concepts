# Updating an app in this repo

Fleet rule: edit the app folder in this category repo first. This repo's main always equals what is live. Never edit a live site directly.

Cue rule (fleet-wide): **the cue's wait comes from the sentence, and the floor belongs to the pattern.** Dwell-only apps use `clamp(1000 + 38.5 * length, 2200, 4600)` ms from the moment the sentence lands; idle-escalation apps use `max(3500, computed)`, with the glow at the floor, the ring 5.5 s later and an immediate ring on a wrong tap. Reduced motion gets a still version, never nothing; no cue over an answered step; never hide the sentence. Read the console as well as the pixels, because a cue that never arrived and one that has not arrived yet are the same screenshot. Before a scan calls something absent it names the forms it searched for, and any instrument states the state it left the app in. Full text and the per-app verification list: `science-concepts/KIDS-APP-STANDARDS.md` § The cue standard.

Update loop for any app:

1. Pull this repo. Re-verify the folder still equals live before editing: `scripts/verify-live.sh <folder> <live-url>` (catches drift if someone touched the live site or a bound mirror repo).
2. Edit the folder. Gate the change (the fleet's two independent design gates).
3. Deploy from the folder by the app's binding (table below).
4. Verify live bytes match the folder: `scripts/verify-live.sh <folder> <live-url>`. If anything mismatches, redeploy; do not commit until live == folder.
5. Commit and push this repo.

## Deploy bindings

| Folder | App | Live URL | Host | Project | Deploy method |
| --- | --- | --- | --- | --- | --- |
| fallingsatellite/ | Falling Satellite | https://fallingsatellite.pages.dev/ | Cloudflare Pages (main account) | fallingsatellite | git-bound: sync folder into rajeshceg3/FallingSatellite main, push |
| skyclockdetective/ | Sky Clock Detective | https://skyclockdetective.pages.dev/ | Cloudflare Pages (main) | skyclockdetective | git-bound: sync into rajeshceg3/SkyClockDetective |
| blackholeobservatory/ | Black-Hole Observatory | https://blackholeobservatory.pages.dev/ | Cloudflare Pages (main) | blackholeobservatory | git-bound: sync into rajeshceg3/BlackHoleObservatory |
| lightmessenger/ | The Light Messenger | https://lightmessenger.pages.dev/ | Cloudflare Pages (main) | lightmessenger | git-bound: sync into rajeshceg3/LightMessenger |
| moonstwoviews/ | Moon's Two Views | https://moonstwoviews.pages.dev/ | Cloudflare Pages (main) | moonstwoviews | git-bound: sync into rajeshceg3/MoonsTwoViews |
| rocketpushesback/ | The Rocket That Pushes Back | https://rocketpushesback.pages.dev/ | Cloudflare Pages (main) | rocketpushesback | git-bound: sync into rajeshceg3/RocketPushesBack |
| curvedpathlab/ | The Curved-Path Lab | https://curvedpathlab.pages.dev/ | Cloudflare Pages (main) | curvedpathlab | git-bound: sync into rajeshceg3/CurvedPathLab |
| hiddenplanetobservatory/ | The Hidden-Planet Observatory | https://hiddenplanetobservatory.pages.dev/ | Cloudflare Pages (main) | hiddenplanetobservatory | git-bound: sync into rajeshceg3/HiddenPlanetObservatory |
| movingclocklab/ | The Moving-Clock Lab | https://movingclocklab.pages.dev/ | Cloudflare Pages (main) | movingclocklab | git-bound: sync into rajeshceg3/MovingClockLab |
| satelliteclocklab/ | The Satellite-Clock Lab | https://satelliteclocklab.pages.dev/ | Cloudflare Pages (main) | satelliteclocklab | git-bound: sync into rajeshceg3/SatelliteClockLab |
| spacerippledetector/ | The Space Ripple Detector | https://spacerippledetector.pages.dev/ | Cloudflare Pages (main) | spacerippledetector | git-bound: sync into rajeshceg3/SpaceRippleDetector |
| capacitor-lab/ | Capacitor | https://capacitor-lab.pages.dev/ | Cloudflare Pages (Overflow account) | capacitor-lab | direct upload via dashboard |
| generator-lab/ | Generator | https://generator-lab.pages.dev/ | Cloudflare Pages (Overflow) | generator-lab | direct upload via dashboard |
| static-spark-lab/ | Static Spark | https://static-spark-lab.pages.dev/ | Cloudflare Pages (Overflow) | static-spark-lab | direct upload via dashboard |
| solar-cell-lab/ | Solar Cell | https://solar-cell-lab.pages.dev/ | Cloudflare Pages (Overflow) | solar-cell-lab | direct upload via dashboard |
| led-lab-app/ | LED Lab | https://led-lab-app.pages.dev/ | Cloudflare Pages (Overflow) | led-lab-app | wrangler deploy 2026-12-01; r23. led-lab-4x2.pages.dev is a frozen legacy URL on an inaccessible account, still serving r22 |
| flash-bucket/ | The Flash Bucket | https://flash-bucket.pages.dev/ | Cloudflare Pages (Overflow) | flash-bucket | direct upload (wrangler API deploy to Overflow, proven 2026-11-29) |
| sound-string-lab/ | Seeing Sound | https://sound-string-lab.netlify.app/ | Netlify | sound-string-lab | upload only (Netlify drop of the folder) |
| stored-energy-lab/ | The Stored-Energy Lab | https://stored-energy-lab.netlify.app/ | Netlify | stored-energy-lab | upload only (Netlify drop) |
| tallest-mountain-lab/ | The Tallest Mountain? | https://tallest-mountain-lab.netlify.app/ | Netlify | tallest-mountain-lab | upload only (Netlify drop) |
| motor/ | How Motors Turn | https://how-motors-turn.pages.dev/ | Cloudflare Pages (Overflow account 14649c9afd436f61380d473180dc6461, live-confirmed 2026-11-30) | how-motors-turn | direct upload, no git binding (live-confirmed 2026-11-30). Folder is the sound-off-fix snapshot deployed 2026-11-30, verified by full served-file readback; supersedes the earlier unverified live snapshot |
| make-it-move/ | Make It Move | https://make-it-move-app.pages.dev/ | Cloudflare Pages (Overflow) | make-it-move-app | wrangler deploy 2026-12-01; v1 r6 first ship. make-it-move.pages.dev was taken globally by an unrelated app, so the project is make-it-move-app |
| conductors-insulators/ | Conductors and Insulators | https://conductors-insulators.pages.dev/ | Cloudflare Pages (Overflow) | conductors-insulators | wrangler deploy 2026-12-01; cond19 first ship (HEAD 46785a1). Never previously deployed - new project |
| power-loop-ac-dc/ | The Power Loop (AC to DC) | https://power-loop-ac-dc.pages.dev/ | Cloudflare Pages (Overflow) | power-loop-ac-dc | wrangler deploy 2026-12-01; fix2 first ship. New project (main acct at Pages limit) |
| sunspot-collision/ | When Sunspots Collide | https://sunspot-collision.pages.dev/ | Cloudflare Pages (Overflow) | sunspot-collision | wrangler deploy 2026-12-02; v3 first ship. New project (main acct at Pages limit). scripts/ holds the test harness, not deployed |
| star-distance/ | How Do You Measure the Distance to a Star? | https://star-distance.pages.dev/ | Cloudflare Pages (Overflow) | star-distance | wrangler deploy 2026-12-04; v4 first ship. New project (main acct at Pages limit). |

## Method details

Git-bound Pages projects (the 11 older apps): the Pages project rebuilds from its bound repo on every push to main. Copy the updated folder's files into the bound repo's root (the bound repo also holds docs/tests; only the served files get replaced), push, wait for the Pages build (about a minute), then verify-live. The bound repos stay unarchived for this reason; this repo remains the code home where edits start.

Direct-upload Pages projects (main account): `npx wrangler pages deploy <folder> --project-name=<project> --branch=main` with the fleet Cloudflare token, then verify-live. Proven 2026-11-28 on bundle-shop (math-workshop): deploy took seconds, 7/7 live files identical to the folder.

Direct-upload Pages projects (Overflow account): `npx -y wrangler@4 pages deploy <folder> --project-name=<project> --branch=main --commit-dirty=true` with env CLOUDFLARE_API_TOKEN (vault: "Cloudflare API token (pages-overflow)") and CLOUDFLARE_ACCOUNT_ID=14649c9afd436f61380d473180dc6461. Proven 2026-11-30 on how-motors-turn, bicycle-stays-up and capacitor-lab. When packaging, crawl ES-module imports (not just index.html assets): capacitor-lab's main.js imports ./learning.js and ./model.js, and a deploy that misses them leaves the app dead.

Netlify projects: upload-only sites, not linked to any repo. Zip the folder's contents and drop it on the site's Deploys page, then verify-live.

> Fleet-level: **what actually deploys a Pages app, and why a 200 is not evidence** is in [DEPLOY-PATHS.md](DEPLOY-PATHS.md). Read it before adding a file to any Pages project.
