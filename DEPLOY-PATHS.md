# What actually deploys a Pages app, and why a 200 is not evidence

Written 2026-12-12 by the source-capture lane. This is a fleet-level fact, not a
science-concepts fact, but it is recorded here because this is the repo whose
UPDATING.md every lane reads before shipping.

## Rule zero: an ad_hoc deploy starts from the live deployment, never from your folder

An upload ships exactly the files in the folder you hand it. Every file that is live
and not in that folder is **deleted** by the upload, and the app looks fine to the
lane that made it, because that lane only checks the thing it changed. The damage
shows up an hour later as a font reverting to Georgia or a module graph dying.

So before any upload:

1. Fetch the live deployment's file set (the API returns it: `files` on the
deployment, a path-to-hash map).
2. Add your changes to **that** set, not to your working folder.
3. Print the two-sided count - paths added, paths removed - and expect the second
   number to be zero unless the removal is the point.
4. After the upload, verify each path with a cache-buster (below), not with a 200.

This applies to all 55 direct-upload projects. It is how jet-engine lost its fonts
twice in one day: a lane fixed a script, uploaded its own five files, and the three
font paths that were not in that folder stopped existing.

## Two mechanisms, and only one of them carries a directory

**Direct uploads** (`source` is null on the Cloudflare project) are deployed by

    npx wrangler pages deploy <folder> --project-name=<project> --branch=main

That takes a **directory** and is recursive. It carries whatever is in the folder,
which is why a hand-built package is the dangerous way to use it: the package, not
the folder, decides what ships.

**Git-bound projects** (`source.type` is `github`) are deployed by Cloudflare
itself on every push to the production branch. What ships is decided by the
project's `build_config.build_command`, which is a shell one-liner stored **in the
Cloudflare project settings**. It is in no repo, no workflow and no CI file. That
is why nobody in the fleet could name it.

    GET https://api.cloudflare.com/client/v4/accounts/<account>/pages/projects/<project>
    -> result.build_config.build_command, result.build_config.destination_dir

State of the 100 main-account projects on 2026-12-12:

- 45 git-sourced. Of those: 19 run a real build (`npm run build`, `pnpm build`,
  `node scripts/build-static.mjs`), 19 have no build command at all (Pages
  publishes the repo root or `destination_dir` as-is), and **7 run a hardcoded
  `cp` file list**.
- 55 direct uploads.

### The seven with a hardcoded file list

| Project | build_command |
| --- | --- |
| sahara | `mkdir -p dist && cp index.html sahara.js dist/` |
| japanesevillage | `mkdir -p dist/src dist/fonts && cp index.html dist/ && cp src/*.js src/*.css dist/src/ && cp fonts/*.woff2 dist/fonts/` |
| siwaoasis | `mkdir -p dist/src dist/soundscape dist/fonts dist/vendor/addons/{objects,postprocessing,shaders} && cp index.html boot.js game.js world.js traveler.js finish-art.js styles.css dist/ && cp src/*.js dist/src/ && cp soundscape/*.js dist/soundscape/ && cp vendor/*.js dist/vendor/ && cp vendor/addons/*/*.js dist/vendor/addons/*/ && cp fonts/*.woff2 dist/fonts/` |
| fallingsatellite | `mkdir -p dist && cp index.html fall.js learning.js main.js orbit.js styles.css dist/` |
| moroccandays | `mkdir -p dist/src && cp index.html dist/ && cp src/*.js src/*.css dist/src/` |
| severe-air | `mkdir -p dist/vendor && cp index.html app.js styles.css dist/ && cp vendor/leaflet.css vendor/leaflet.js dist/vendor/` |
| request-journey | `mkdir -p dist && cp index.html app.js lesson.js style.css dist/` |

Two rules follow, and they are not the same rule:

1. **A `cp` list is a frozen file set.** No new asset can ship on those projects -
   a model, a texture, a second stylesheet, a subdirectory - without someone
   editing the build command. `cp src/*.js` does not recurse, so a whole
   subdirectory (`src/vendor/`) silently never ships.
2. **No build command publishes everything in the repo.** That is the opposite
   risk: `REVIEW.md`, `tests/`, `.agents/` go public on the next push.

## The 200-with-the-index trap

These hosts have **no 404**. Every unknown path returns `200` with `index.html`.
So a missing asset looks exactly like a present one to any check that reads the
status code, and `scripts/verify-live.sh` - which hashes the live response against
the folder - passes on a missing file too, because a cached copy of the real file
is still being served.

Two consequences that cost hours to find:

- **An asset can be in no deployment and still answer correctly** because the edge
  cache still holds it from an older deploy. `cf-cache-status: HIT` and a large
  `age` are the tell. When the entry expires or is purged, the path falls back to
  `index.html` and the app breaks with no deploy in between.
- **A module import that is missing fails as a MIME error, not a 404.** The browser
  reports "Expected a JavaScript-or-Wasm module script but the server responded
  with a MIME type of text/html" and the app never starts.

### The check that settles it

Request the path **with a cache-busting query** and compare the bytes:

    curl -s "https://<host>/<path>?cb=1" | sha256sum      # vs the file's hash
    curl -sI "https://<host>/<path>"                      # cf-cache-status / age

If the busted response is the size of `index.html`, the file is not in the
deployment, whatever the plain request returned. Also probe a path that has never
existed (`/definitely-not-here-9f3a`): if it answers 200, the host is a
catch-all and a 200 means nothing on its own.

## The audit, in numbers

Two-deployment comparison across all 100 main-account Pages projects: 32 have a
newest production deployment that dropped files against the one before. Most of
those 32 are **not** defects - Next.js rebuilds that swap content-hashed chunks,
and repo scaffolding that stopped being published (`.cursor/`, docs, package.json).
Only a handful are real, and they are the ones listed below. Do not read 32 and
panic; read the list.

## What this found on 2026-12-12

- **japanesevillage: broken live.** `src/vendor/three.module.js` and
  `BufferGeometryUtils.js` are not in the deployment (`cp src/*.js` does not
  recurse), so `src/main.js`'s import fails on a MIME error and the app never
  starts. Not on cache either - no deployment has ever carried them.
- **sahara: running on borrowed cache.** The deployment holds 2 files
  (`index.html`, `sahara.js`); `three.module.min.js` and `soundscape/*` are edge
  cache with an age of about 26 hours; `addons/*` were never deployed at all.
  A cache purge breaks the app.
- **hanging-satellite and diesel-engine-playground** (direct uploads) lost files
  to a later upload and are serving them from cache: four files and one file
  respectively.
- `fallingsatellite`, `moroccandays`, `severe-air`, `request-journey` were checked
  against their repos by import scan: their `cp` lists already cover every
  reachable file. No change needed.

## Before adding a file to any of these projects

1. Read `build_command` for the project. If it is a `cp` list, the file will not
   ship until the list names it (or the whole directory).
2. After deploying, request the new path with `?cb=` and compare bytes. A plain
   200 proves nothing.
3. If the app is a module graph, scan the served JS for import specifiers as well
   as the page for `src`/`href` - a module import is a third way an asset hides,
   after lazily loaded and after loaded on a later beat.
## The two-file pattern, and the thing it cannot fix

Sahara is the worked example (2026-12-12). Its build command copies `index.html`
and `sahara.js` and nothing else, so the app was made to fit in those two files:
the module graph (three, the addons, the soundscape files) is bundled into
`sahara.js`, and the fonts are inlined into `index.html` as data URIs. Both root
files are generated from `src/`, and `scripts/check-bundle.mjs` fails the build
when either has gone stale against its inputs.

What that fixes: the app no longer depends on the edge cache for anything. Before
the merge the origin held 2 files and the edge served 8; a purge would have left a
blank page. After it, the page requests exactly two files and nothing else.

What it cannot fix: **new binary assets**. A model, a texture, an audio file - the
camel in the caravan is a GLB - has no route to a build command that copies two
text files. Base64-inlining one GLB is about a megabyte of payload for a single
animal and does not scale to a world with several. So a project whose build command
is a two-file `cp` list can ship code and fonts forever and still cannot ship a new
model. That needs the build command widened (a dashboard change) or a bundled
artefact that already contains the asset.

Do not read "the bundle solved the deploy" and then add a model. Check which of the
two problems you are solving first.
