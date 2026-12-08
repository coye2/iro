# Iro いろ

Your little art buddy.

Iro is a free drawing and coloring app for kids. It runs in the browser and installs to the home screen like a normal app (it's a PWA). No ads, no accounts, no tracking, no chat. Pictures stay on the device.

**Try it:** https://iro.pwr97pnmkn.workers.dev
On iPhone or iPad open it in Safari, tap Share, then Add to Home Screen. On Android open it in Chrome and tap Install app.

## What it does

- 295 coloring pages across animals, ocean, dinos, space, vehicles, food, nature and more
- Tap a shape to fill it. The fill never goes outside the lines
- Brushes stay inside the shape you started in while coloring a page
- Free drawing with 20+ brushes: pencil, marker, paint, watercolor, rainbow, galaxy, neon, crayon, chalk, spray and more
- Smart paint bucket that closes small gaps in hand-drawn lines so paint doesn't leak
- 130 stamps in themed sets
- Backgrounds, kaleidoscope drawing, undo and redo, animated replay
- Gallery of everything you made, saved on the device and working offline
- Grown-ups area behind a press-and-hold lock: sound, haptics, backups, delete

Built for small hands: big buttons, picture categories for kids who can't read yet, a "Little ones" filter and a Surprise me button.

## Coloring pages

The pages come from [Openclipart](https://openclipart.org), where everything is public domain (CC0). Each page was checked by hand before going in. Iro streams them through its own Worker when a page is opened, so the app stays small. Pages you've opened keep working offline.

## Running it

There's no build tool and no npm. The app is plain HTML, CSS and JavaScript in `public/`.

```
cd public
python3 -m http.server 8000
```

Then open http://localhost:8000. Streamed coloring pages need the Worker (below), so locally only the free drawing side works fully.

## How it's deployed

Iro runs as one Cloudflare Worker. `build.mjs` packs everything in `public/` into `worker.js`:

```
node build.mjs
```

Commit `worker.js` along with your changes. `wrangler.jsonc` names the Worker `iro`. You can deploy with Wrangler, or the way I do it, from my phone with kinako (see HANDOFF.md).

## Project layout

```
public/            the app (index.html, app.js, styles.css, sw.js, manifest, icons)
public/library.js  list of vetted Openclipart pages (id, title, category, level)
build.mjs          packs public/ into worker.js
worker.js          generated, this is what gets deployed
tools/library/     scripts used to find, check and list coloring pages
```

## License

Code is MIT, see LICENSE. The Iro name and the mascot artwork are not covered by the MIT license, please don't reuse them for your own app. Coloring pages are public domain from Openclipart.

Iro used to be called Scribble Spark.
