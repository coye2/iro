# Handoff: Iro (for ChatGPT / Codex / any agent picking this up)

Read this first. It covers what Iro is, how the code fits together, how deploys work through kinako, what's done, what's left, and the rules.

## 1. What Iro is

Kids' drawing and coloring PWA. Formerly Scribble Spark (a free-drawing app on Cloudflare Pages). Rebranded to Iro (いろ, "color"), tagline "Your little art buddy". Mascot: rainbow paint blob with a purple beret and a paintbrush (public/icons/mascot.png). Do not redraw, restyle or replace the mascot.

- Live: https://iro.pwr97pnmkn.workers.dev (Cloudflare Worker named `iro`)
- Repo: coye2/iro, branch `main`
- Also listed in the owner's own PWA store, Bento.

## 2. How deploys work: the kinako workflow

The owner works from an iPhone with no PC. kinako is their terminal PWA, itself a Cloudflare Worker (`cfterm`) holding their Cloudflare API token and a GitHub token. It runs Cloudflare and GitHub commands from the phone.

**The loop for every change:**
1. You (the agent) edit `public/`, run `node build.mjs`, commit, and push to `main` on coye2/iro.
2. You give the owner this command on its own short line to copy:
   ```
   gh-deploy coye2/iro
   ```
3. kinako reads the repo from GitHub, takes `wrangler.jsonc` (name `iro`, main `worker.js`) and uploads `worker.js` as the Worker. Live in seconds.

To deploy a branch instead of main: `gh-deploy coye2/iro@branch-name`.

**What gh-deploy supports and doesn't:**
- Relative imports, `node:` / `cloudflare:` imports and Node built-ins only. No npm packages.
- No `assets` binding, hyperdrive, vectorize, browser, workflows, or `wrangler.toml` (use `wrangler.jsonc`).
- That's why `build.mjs` exists: it packs every file in `public/` into `worker.js` as base64, so the Worker serves the whole app with no assets binding. **Always run `node build.mjs` and commit `worker.js`**, or the deploy ships the old app.
- Anything gh-deploy can't do: write a `.sh` file the owner runs in a GitHub Codespace with `bash file.sh`.

**Other kinako commands you might ask the owner to run:**
- `gh <METHOD> <path> [json]`: any GitHub API call. Example (create a repo): `gh POST /user/repos {"name":"new-repo","private":true}`. Example (make Iro public): `gh PATCH /repos/coye2/iro {"private":false}`.
- `workers`, `cat <worker>`, `secrets <worker>`, `api <METHOD> <path> [json]` for raw Cloudflare API.

kinako cannot update Cloudflare **Pages** projects. The old `scribble-spark.pages.dev` is a Pages site, and only a dashboard upload can change it (see section 7).

## 3. Code map

Plain HTML/CSS/JS, no framework, no build step besides packing.

- `public/index.html`: layout. Canvas stack inside `#canvasFrame` (bottom to top): `#backgroundCanvas`, `#drawingCanvas` (paint, gets pointer events), `#strokeCanvas` (live stroke layer), `#lineCanvas` (coloring page line art). Plus sheets (palette, colors, backgrounds, symmetry, stamps), panels (gallery, grown-ups, pages), splash, mascot cheer card.
- `public/app.js`: one IIFE. The original Scribble Spark engine plus Iro additions, marked with section comments:
  - **Iro additions**: splash, storage migration, service worker registration with one-time reload on update, backup export/import.
  - **Coloring pages**: page model, `setPage`, `renderLines`, `buildRegions` (labels every closed area of the line art), `fillRegion` (exact tap-to-fill), region clipping that keeps brush strokes inside the area they started in, finish detection plus mascot cheer, page picker (picture categories, Little ones, Surprise me, search).
  - **Smart bucket** (`floodFill`): free-drawing fill with gap closing (square dilation), fills under soft line edges, recolors.
  - **Smooth strokes**: input easing plus midpoint quadratic curves (`beginSmooth`, `smoothPoint`, `strokeTo`, `endSmooth`). Pencil, marker and brush paint on `#strokeCanvas` at full strength, shown at tool opacity, and get committed on pointer up (no darker beads where pieces overlap).
- `public/styles.css`: original styles plus an "Iro design" section appended at the end that overrides them (clean white, violet accent `#7b5cf0`). Edit the Iro section, not the old rules.
- `public/sw.js`: precaches the app shell (bump `CACHE` on every release, e.g. `iro-v5-6` to `iro-v5-7`). Requests to `/oc/` go to `iro-library-v1`, cache-first, so opened pages work offline.
- `public/library.js`: `window.IRO_LIBRARY`, the vetted Openclipart pages: `[id, title, category, level 1-3, aspect ratio, useSvg]`.
- `public/pages.js`: the 35 original hand-drawn pages. **Hidden** from the picker (the owner didn't like them) but kept so saved pictures made on them still open. Don't delete.
- `build.mjs`: packs `public/` into `worker.js`, and adds the Openclipart streaming route.
- `worker.js`: generated. Serves the app plus `/oc/thumb/<id>` and `/oc/art/<id>`.


## 3b. Added Dec 8 (afternoon)

- **564 coloring pages** (second Openclipart batch, same checks and eye review; rejects appended to `tools/library/rejected_ids.txt`).
- **7 new brushes**: glitter, ribbon (calligraphy nib), dots, stars, vine, paws, puffy (body on the picture, shine on `#strokeCanvas` so it can't be covered).
- **Brush spacing fix**: `interpolate()` now carries leftover distance between segments (`state.spaceCarry`). Smoothing splits strokes into tiny pieces, and without the carry, spaced brushes (hearts, flowers, snow...) were drawing a shape on every piece.
- **Fill effects** for the paint bucket (both coloring pages and free drawing): plain, stripes, dots, checks, rainbow, glitter, fade. `fillPainter()` returns a color per pixel; the row replaces the size buttons while the bucket is picked.
- **Stamps**: 15 sets now (added Farm, Jungle, Faces, Play).
- **Open a picture** (grown-ups area): a parent picks a coloring page they already have (a download or a phone photo of a printed page). `toLineArt()` uses adaptive thresholding against the local average (so shadows don't become ink), drops ink touching the photo edge and small specks, and thickens lines by 1px so tap-to-fill doesn't leak. Saved on the device only in IndexedDB `iro-my-pages`, shown under the "My pages" category. This is how families can color pages of characters Iro can't legally ship (Disney etc.). Iro never stores or shares those pages; don't add any upload or sharing of them.

## 3c. Learning (Dec 8)

Owner request: lots of simple, fun learning for ages 2 to 7 (spelling, colors, animals).
- **Talking**: `say()` uses the device's built-in speech (`speechSynthesis`, offline on iOS). Grown-ups toggle 🗣️ (`state.settings.talk`, saved in prefs). Says color names when a swatch is picked, stamp names (animals say their sound), and page intros.
- **Word card** (`#wordCard`, `showWord()`): big letter tiles that pop in one by one, a line of text, and a 🔊 replay button. Sits at the top of the canvas with `pointer-events: none` except the button.
- **Learn pages** (`public/learn.js`, `window.IRO_LEARN`): 26 ABC pages ("A is for Apple": outlined Aa plus the word) and 10 counting pages (outlined number, that many shapes, the number word). Opening one spells the word / counts out loud. New picker category 🎓 Learn = these + every animal page Iro has a fact for.
- **Animal facts**: `ANIMALS` (sound + one simple true fact, ~60 animals), `SYN` (kitty→cat, pony→horse...), `animalFor(page)` matches page titles. Keep facts simple and true; check any new ones.
- **Color game** (🎯 side button, only on coloring pages): highlights a part on `#hintCanvas` and asks for a color by name. Right color = cheer and next round; wrong = "That's red. Can you find pink?". 5 rounds. Color names come from `colorName(hex)` (hue/lightness buckets).
- Tested with a stubbed `speechSynthesis` (headless browsers have no voice): exact phrases checked, game played through 5 rounds. Not yet heard on a real iPhone.

## 3d. Iro the buddy (Dec 8)

An interactive mascot in the bottom-left corner of the canvas (`#buddy`, about 64px, 76px on tablets). **It uses the supplied mascot PNG only and is never redrawn**: everything is movement (CSS transforms: breathing, hop, party spin, nod, wiggle, think tilt, pet squish, talking bounce, sleep sway), little emoji particles, a "Zzz", and a speech bubble.
- Tap: a context tip (`buddyTip`). Hold: a hug ("That tickles!"). Tapping it while asleep: "Oh! Hi again!".
- Reacts to: color picked (hop), each fill (nod), page finished / game win (party), wrong game color (think), undo and clear (kind words, only sometimes), every 6th stroke a rare compliment. `remark()` rate-limits comments (9s minimum, plus random chance) so it never nags.
- Leans toward the finger and goes see-through (pointer-events off) while the child draws, so it never blocks drawing.
- Sleeps after 45s with no input.
- `cheer()` now speaks through the buddy's bubble.
- Voice: pitch 1.65, rate .92, prefers any voice named Junior/Child/Kid, else Samantha/Ava. A truly childlike voice would need recorded audio (not done).
- Grown-ups toggle (mascot icon), saved as `buddy` in prefs.

## 3e. Iro 5.7 (Dec 12): white canvas, voice on iPhone, small word card
- **Canvas always starts white.** `backgroundCanvas` now uses `alpha: true` (an `alpha: false` canvas is black until painted, and iPhones wipe canvases when the app is in the background or low on memory). The repaint now happens on return (`visibilitychange`). `loadPreferences` no longer restores `backgroundId`, so new pictures are always paper. A saved artwork keeps its own background.
- **Iro's voice plays through one `<audio>` element** (`voiceEl`, `playClipChain`), not Web Audio: iPhones mute Web Audio when the ring/silent switch is on. The first clip starts synchronously inside the tap. A `NotAllowedError` (no tap yet, e.g. the hello at launch) is kept in `pendingSay` and spoken on the first tap (within 15 s), not sent to the device voice. `unlockAudio` also does a muted play to unlock the element. Sound effects stay on Web Audio.
- **Service worker answers Range requests for voice clips** (`rangeOf` in sw.js): `<audio>` on iPhone asks for byte ranges and refuses a whole file in reply. Whole clips are cached by URL.
- **Word card** is a small pill at the bottom of the picture (18 px letters, no extra line), shown 3.5 s.
- Tested (WebKit, iPhone UA, `/tmp/iro-test.mjs` style): a saved `backgroundId: night` still starts white; the brush draws; bucket fills the "A" of "A is for Apple"; taps on the surrounding paper intentionally don't fill (hint toast); clips play with user activation; the launch hello replays on the first tap. **Not yet checked on a real iPhone: ask the owner.**

## 3f. Iro 5.8 (Dec 12): Android black canvas, one-time reset
- Owner: still black on Android and no voice after 5.7. Removed `desynchronized: true` from the drawing canvas context (known to render black on many Android GPUs). `resetOnce()` (flag `iro-reset-58`) runs once per device: drops a saved `backgroundId`, turns sound and voice on, and forgets the picture to reopen (`iro-current-id`), so the app opens on a fresh white page. Pictures stay in the gallery.
- Tested in Chromium (Android UA, service worker controlling, seeded with talk/sound off + night + an old current id): prefs reset to talk/sound on, background white, the voice clip played to its end (0.77 s) through the SW range path. Not yet confirmed on the owner's Android phone.

## 3g. Voice clips were silent (Dec 12) — the real reason Iro never talked
- 376 of the 397 MP3s in `voice/` were digital silence (−91 dB mean) and 12 more were barely audible, though the source WAVs were fine (−5 dB peaks). The app played them correctly, so there was nothing to hear. All 397 were re-encoded from the WAVs (`ffmpeg -ac 1 -ar 24000 -c:a libmp3lame -b:a 48k`) and every one measured (max volume above −20 dB). Commit e8e3e86. `voice.js` and `tools/voice/manifest.mjs` now point jsDelivr at that commit, and `VOICE_CACHE` is `iro-voice-v2`, so phones drop the silent copies.
- **Check loudness after any voice regeneration:** `ffmpeg -i clip.mp3 -af volumedetect -f null -` should show max_volume above −20 dB. "It played" in a browser test proves nothing about whether it can be heard.

## 3h. Iro 6.0 (Dec 12): 152 new pages, instant save, Make my own
- **152 new pages** (59 dinosaurs, plus animals, fantasy, food, holidays, space, ocean, vehicles) in `public/library2.js` (`IRO_LIBRARY2 = {base, rows}`). Most are colored CC0 Openclipart cartoons turned into line art by keeping dark shapes black and making colored fills white (`/home/claude/lib/outline.js` in the session, same idea), then rendered to 1600 px PNG plus 240 px thumbs and reduced to 8 gray levels. They're in `pages/` (`oc<id>.png`, `t/oc<id>.png`), streamed from jsDelivr at commit 030bd29. Every page was looked at by eye on contact sheets. Rejects included cards, logos, text, nudity, angry or scary art, heavy black shading and duplicates. App: `hosted` pages use `crossOrigin='anonymous'` (pixels are read for fill areas). The SW caches `cdn.jsdelivr.net/.../pages/` in LIBRARY_CACHE. There's a "✨ New" chip (`p.fresh`).
- **Save is one tap:** the picture goes into the gallery immediately, flies into the gallery button, Iro cheers, and the share sheet (or a download on desktop) opens in the same tap. The PNG is made synchronously with `toDataURL` so the share keeps the tap. Closing the sheet loses nothing. The save button glows (`#saveButton.is-ready`) when a page is finished.
- **"📷 Make my own"** card at the front of the page picker (`#makePageInput`, accept image/* so phones offer camera or photos) runs the existing `importPage`, which opens the new page right away. The parent-panel import still works.
- **Page placement:** `pageBoxFor` keeps the page square clear of the right-hand button column.
- Tested in Chromium (Android UA): chips New 152 / Dinos 64, a hosted dino loads and fills, save gives a gallery entry plus download, a photo becomes a page and opens. WebKit (iPhone UA): white canvas, brush, bucket, voice. Not yet checked on the owner's phones.

## 3i. Iro talks less (Dec 12, owner's rule)
- **Owner's rule:** Iro says hi when the app starts and otherwise talks only when teaching (letters and spelling, counting, animal names and sounds on stamps, the color game's questions and "Yes! That is red.", how-to tips when Iro is tapped). No praise or filler: no "so creative", "wow", "magic", "great job", "color champion", "hi again", hug lines, color names on every pick, or comments while drawing.
- `sayColor` only bounces Iro. `buddyReact` only moves Iro. `remark` is gone. The praise tips are out of `buddyTip`. Save, page finished and game end now show confetti only. The startup hello always plays (on phones, on the first tap).
- Tested (Chromium): startup said the hello; 4 colors + 14 strokes + undo + save said nothing; opening "A is for Apple" spelled it out.

## 3j. Iro 6.2 (Dec 12): downloaded pages keep their lines, pages fill the canvas, smart lines, Saved tab
- **Imported pages:** `cleanLineArt()` runs first. If the picture is already line art (mostly white, little mid-gray, little color), every line is kept with smooth edges at up to 2400 px and the margins are trimmed. The old photo path (local contrast, ink touching the edge removed) only runs for real photos of paper. It used to delete a downloaded page's border and every line joined to it.
- **Pages fill the canvas:** `trimBox()` finds the drawing inside a remote or own page image (blank margins skipped, cached in `cropCache`). `pageBoxFor` sizes the box so the trimmed page is as large as the free area beside the button column allows (tall pages use the full height). The box is re-fit after the first load if the canvas is still empty.
- **Smart lines:** `buildRegions` finds areas with the lines thickened by about 1.6×dpr px (closes hairline gaps), then grows each area back to the real line. Brushes were already clipped to the area a stroke starts in, and strokes starting on a line snap to the nearest area.
- **Easier adding:** a 📷 button on the canvas's button column (a label for `#makePageInput`), the "Make my own" card, and a **💾 Saved** tab (second chip, always shown) listing every added page, newest first, named "My page N". Pages stay saved after reopening the app.
- **Grown-ups:** a labeled "🔒 Grown-ups" button in the gallery header and the page picker header (still opens the hold gate).
- **App feel:** no long-press "Save image / Open in new tab" (CSS touch-callout none + a document-level `contextmenu` preventDefault, except in inputs), no image dragging or text selection.
- Tested (Chromium, Android UA): a 1600×2100 downloaded-style page with a border touching the edge keeps all lines; a 3 px gap doesn't leak; the Saved tab shows 2 added pages after a reload; library dino and iPhone regression tests still pass.

## 3k. Iro 6.3 (Dec 12): smarter paint bucket
- `computeRegions(alpha, W, H, grow)`: areas found with lines thickened by `grow`, grown back to the real lines. Tiny shapes swallowed by the thickening come back as their own areas (specks smaller than about 1.2 css px stay part of the line). `under` maps each line pixel within about 2.2×grow of an area to the nearest area, and fills and brush masks paint `labels==L || under==L`, so color slides under soft line edges with no white rim.
- `pickRegion`: on a line, takes the nearest area, preferring the smallest at that distance and a real shape over the paper. **Fat fingers:** an unpainted small shape (at least (1.6·dpr)² px and under 0.4% of the page) within 4 css px of the tap wins over the big area the tap landed in.
- **Leak repair:** if a tap's area leaks to the paper around the picture, `strongRegions()` (made once per page, grow about 4.5·dpr) is tried at the tap, and its real shape is filled.
- Tested on a hard page (Chromium, dpr 2.6): 7 px eyes and a 3 px dot fill alone, a tap just outside an eye fills the eye, a square with a 26 px break fills only its inside, and the face fills around the eyes. 81% of soft line edges beside paint have paint under them. The busiest library page (dpr 3) is ready in about 1.5 s including download, and a tap takes about 80 ms.

## 3l. Iro 6.4 (Dec 12): line-art fill like GIMP's, pages not zoomed in
- Research: GIMP's "Fill by line art detection" (Fourey, Tschumperlé, Revoy 2018) does three steps: detect the line art, close gaps with segments at line ends, then fill and flood under the lines. Delaunay Painting adds spreading color into small leftover areas like hatching. Trapped-ball segmentation is the classic earlier method.
- `closeGaps()`: works on a 1-px skeleton at about 1 css px resolution (Zhang-Suen thinning). For each line end (after a walk of at least 3 px, and not part of a short separate stroke, so hatching is never closed), it looks for line ahead within `max(6, min(26, 4.5% of page))` css px in a forward cone (cos ≥ .35), preferring a facing end, and draws an invisible segment (1.6·dpr px). The segments are added to the wall for area finding only; they're painted with the fill via `under`.
- `computeRegions(wall, …, closed)`: wall = line alpha ≥ 70 (faint edges count, so sharp points have no pin-holes the outside could creep in through). Grow-back is unlimited through free pixels, so thin tails and star points stay with their shape. Merges: specks enclosed by one area join it; pockets pinched off where lines meet join the smallest neighbor that surrounds them; slivers a closed gap cut off (≤ (8·dpr)² px, neighbor at least 30× bigger) go back to that neighbor.
- Pages get a comfortable border (84% of the free area, 6% trim margin) instead of edge-to-edge zoom. Pinch-zoom gestures are blocked on iPhone.
- Tests: `/tmp/gappy-page.png`-style page (outline with two 7 px breaks, thin star, hatched circle): fills stay in, the star fills to every point, and the gaps between hatches fill. The earlier hard page, library dino, speed (busy page ready in about 0.4 s cached, tap about 70 ms) and iPhone tests all pass.

## 3m. Iro 6.5 (Dec 12): no more white blotches from gap closing
- Owner: the bucket left white blotches. On real sketch-style pages (e.g. "Dinosaur sideview"), 6.4's gap closer joined every shading stroke's loose end to the next stroke, cutting open body into straight-edged pieces. Now `closeGaps` only closes at the end of a **long unbranched line** (junction found with the crossing-number test within `1.5·R` = a shading or fur spur, skipped). Reach is the full R only between two **facing line ends**, at most `.45·R` onto the side of another line, in a cone of cos ≥ .55.
- Cells walled in by a single area merge up to `max(4·speck, (3.5·dpr)²)` px (dense hatching), so eyes stay separate.
- `outlineWalls()`: where a page's texture strokes are much thinner than its outlines (distance transform; core radius 0.62 × the 90th percentile), `outlineRegions()` gives whole outlined shapes. A bucket tap also paints the still-white pixels of that shape, and brushes are clipped to it. It does nothing when all lines are alike. It's computed in the background 350 ms after a page opens.
- Checked by eye on real library pages: Dinosaur sideview (head, neck and body in one tap, no straight cuts), Baby stegosaurus, Dalmatian, Baby T-rex. The synthetic gap, hard and iPhone tests pass, and a tap takes about 70 ms.

## 3n. Iro 6.6 (Dec 12): pages not zoomed in, even brush coloring
- **Zoomed-in pages:** iPhone Safari reports many Openclipart SVGs as 0×0 (or odd sizes), and `trimBox` cropped a wrong, tiny corner. `rasterPage()` now draws every remote or own page into a 2400 px canvas first (falling back to the catalog aspect ratio when the image has no size), then trims and places that. Tested in WebKit (iPhone UA, live `/oc/` via route, **serviceWorkers: 'block'** or the SW answers first): owl, lion, castle, butterfly and octopus SVGs plus a hosted PNG all fit about 263 px wide in the 313 px free area.
- **Patchy brush coloring** (owner's photo: an AI-style T-rex with scale and wrinkle lines; strokes stayed in the piece they started in): `joinPieceAt()` in `trackClip` adds each piece the brush tip really moves into (at least 5 css px inside it) to the stroke's mask. An area more than 4× the biggest piece so far (like the background) never joins, unless it's inside the same outline shape. Test: one stroke across a body cut into 6 pieces paints all 6, and a stroke running off the shape leaves the background clean.

## 4. Coloring page streaming (important)

Pages are not stored in Iro. The Worker route `/oc/(thumb|art)/<id>` fetches from Openclipart (`/image/200px/<id>` for thumbs, `/download/<id>` for SVG art, `/image/800px/<id>` if the SVG is huge), then caches at Cloudflare's edge for 30 days. Only IDs in `library.js` are allowed (it's not an open proxy).

**Why not load Openclipart directly from the app:** Openclipart sends `Access-Control-Allow-Origin` twice. Real browsers treat that as invalid CORS and block the image, so thumbnails and pages failed. Same-origin streaming through the Worker avoids it. Don't "simplify" this back to direct URLs.

When a page loads, `renderLines` fits the picture into the square page box and turns white into transparent (alpha from darkness), so only dark lines sit on top of the paint. `buildRegions` then labels the closed areas.

**Adding more pages:** use `tools/library/` (collect, analyze, review by eye, build_catalog), then `node build.mjs`. Every new page must be looked at by eye. Rules: public domain only (Openclipart CC0 is fine). No real people or portraits, no religious figures, no weapons or violence, no glamour or adult content, no trademarked characters, no text-heavy sheets, nothing cluttered or partly colored.

**Content rule from the owner discussion:** do not pull pages from Crayola or other "free to print" sites. Free to print at home isn't free to put in an app, and many are licensed characters.

## 5. Storage and migration (don't break existing users)

- Artwork: IndexedDB database `scribble-spark-v4`, store `artworks`. The name is intentionally unchanged from Scribble Spark. Don't rename it.
- localStorage: `iro-current-id`, `iro-prefs`, `iro-storage-migrated-v1`, `iro-welcomed`. Old `scribble-spark-*` keys are copied once and left in place.
- An artwork can carry `pageId` and `pageBox` (where the page sat on screen) so paint lines up with the lines after reload or rotation.
- Backups: grown-ups area, Save a backup / Open a backup. JSON format `{app:'iro', format:1, prefs, artworks}`.

## 6. Testing that's been done (repeat it after changes)

Playwright (Python) against `python3 -m http.server` in `public/`, at phone size (390x844, DPR 2-3) and tablet (1180x820):
- Old Scribble Spark build updated in place to Iro: art, current picture and prefs all carry over.
- Background bug: the canvas fills the frame after the frame resizes without a window resize. This was the "background cut in half, can't draw at the bottom on mobile" bug, now fixed.
- Offline reload after the service worker installs.
- Backup export, then import into a fresh copy.
- Coloring: tap-fill stays in one area. A brush stroke leaving its area gets trimmed back. The finish cheer fires only after the main pieces are colored. Paint stays aligned after reload and rotation.
- Smart bucket: a circle with a 4px gap fills inside only, no rim, recolor works, outside fill leaves the inside alone. About 0.2s at DPR 3.
- Streaming: tested by routing `/oc/*` to local copies **with the duplicate CORS header reproduced**. Not yet confirmed on a real phone after the latest deploy. Ask the owner.

Note for test browsers: navigator.vibrate warnings are expected (no real tap).

## 7. Open items / next steps

1. Confirm on the owner's iPhone that thumbnails and pages load after `gh-deploy coye2/iro`.
2. Difficulty levels in `library.js` are computer-guessed and some are wrong (e.g. the bald eagle is marked easy). Fix by hand.
3. Pinch to zoom and pan for small areas (don't scroll the page by accident; keep the coloring accurate).
4. Pattern and texture fills.
5. Done (2026-12-08): side action emoji replaced with outlined SVG illustrations matching the coloring-pages icon. Symmetry retains distinct mode artwork and now announces the selected mode. Visual confirmation on iPhone still needed.
6. Performance: move `buildRegions` and the smart bucket to a Web Worker with OffscreenCanvas where supported (with fallback). Undo stores full PNG snapshots (14 max). Consider a lighter undo.
7. Parental gate for Save/Share (export), external links.
8. The old address `scribble-spark.pages.dev` still runs the old app. A "Scribble Spark is now Iro" moving page exists (owner has `scribble-spark-moved.zip`, which links to the Worker URL). It needs a one-time upload in the Cloudflare dashboard (Workers & Pages, then scribble-spark, then Create deployment). Not done yet.
9. Bento store listing for Iro: update its description when features change.

## 8. Rules the owner cares about

- Be conservative with usage: small steps, don't run big exploratory jobs without asking.
- No "AI slop" in the UI: no generic gradients, filler text, decorative junk. Real app polish (look at iOS App Store / Material for reference).
- Don't claim something works unless it's been tested. Say what wasn't verified.
- Every push to main should be followed by the `gh-deploy coye2/iro` line for the owner.
- PowerShell on the owner's PC is run by their own assistant, Takumi. Hand PowerShell commands to Takumi, don't run them yourself.
- Keep the mascot exactly as supplied.

## Latest change — 2026-12-08

- Replaced gallery, background, replay and symmetry side-action emoji with flat outlined SVG artwork. Kept existing controls and mascot.
- Shell cache bumped to `iro-v5-7`; `worker.js` rebuilt.
- Verified JavaScript syntax, all six symmetry icon/label/active states, exact packing of all 13 public files, and all 13 generated Worker asset responses.
- Browser regression checks were attempted but could not run: installed Chromium executable missing; Playwright browser download blocked with HTTP 403. No new visual, drawing, offline, migration or real-iPhone verification claimed.
