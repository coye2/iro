<div align="center">
  <img src="public/icons/mascot.png" alt="Iro's rainbow paint mascot with a purple beret and paintbrush" width="160">
  <h1>Iro <sub>いろ</sub></h1>
  <p>Your little art buddy.</p>
  <p>A free drawing and coloring app for kids.</p>
  <p>
    <a href="https://iro.pwr97pnmkn.workers.dev"><strong>Open Iro ↗</strong></a>
    &nbsp; · &nbsp;
    <a href="#add-to-your-home-screen">Install</a>
    &nbsp; · &nbsp;
    <a href="https://github.com/coye2/iro/issues">Report a bug</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/No_ads-7b5cf0?style=flat-square" alt="No ads">
    <img src="https://img.shields.io/badge/No_accounts-d9447b?style=flat-square" alt="No accounts">
    <img src="https://img.shields.io/badge/Saved_on_your_device-287b66?style=flat-square" alt="Saved on your device">
  </p>
</div>

---

## A page to color. A place to draw.

Pick an animal, a dinosaur, a spaceship—or start with a blank page. Tap to fill, paint with a brush, or add a few stamps. Iro saves pictures in a gallery on your device.

| Color | Draw | Keep |
| :--- | :--- | :--- |
| Coloring pages grouped by picture categories | Pencil, paint, watercolor, rainbow and more | A gallery on your device |
| Tap-to-fill and brushes that stay inside the starting shape | Stamps, backgrounds and symmetry | Undo, redo and drawing replay |
| **Little ones** filter and **Surprise me** | A paint bucket that helps close small gaps | Backup export and import |

Big buttons, picture-led browsing, and space to make a mess. No ads, accounts, tracking or chat.

## Add to your home screen

Open [Iro](https://iro.pwr97pnmkn.workers.dev) in your browser. No app store needed.

- **iPhone & iPad:** Safari → Share → Add to Home Screen.
- **Android:** Chrome → menu → Install app or Add to Home Screen.
- **Desktop:** Use it in your browser, or choose Install if your browser offers it.

After the first load, the app works offline. Coloring pages need a connection the first time you open them; opened pages are cached for offline use.

## For grown-ups

Pictures stay in this browser on this device. Clearing browser data can remove them, so use **Save a backup** in the grown-ups area to keep a copy. **Open a backup** restores it.

The grown-ups area has a press-and-hold lock, sound and vibration settings, backups, and picture deletion.

Coloring pages come from [Openclipart](https://openclipart.org) and are public domain (CC0). The catalog is reviewed before pages are added. Pages load as needed through Iro's Cloudflare Worker.

## Working on Iro

Plain HTML, CSS and JavaScript. No framework or npm dependencies.

<details>
<summary><strong>Run locally</strong></summary>

```sh
cd public
python3 -m http.server 8000
```

Open <http://localhost:8000>. This serves the drawing app; streamed coloring pages require the Worker's `/oc/` routes.

</details>

<details>
<summary><strong>Build and deploy</strong></summary>

From the repository root:

```sh
node build.mjs
```

This packs `public/` into a single `worker.js`. Commit the generated file with app changes. Bump the shell cache in `public/sw.js` for app releases.

Deploy from **kinako**:

```text
gh-deploy coye2/iro
```

The Worker configuration is in [`wrangler.jsonc`](wrangler.jsonc). Read [`HANDOFF.md`](HANDOFF.md) before changing the app: it covers storage compatibility, coloring-page streaming, testing and the deploy workflow.

</details>

<details>
<summary><strong>Find your way around</strong></summary>

| Path | Purpose |
| :--- | :--- |
| [`public/`](public/) | App, styles, service worker and original mascot |
| [`public/library.js`](public/library.js) | Coloring-page catalog |
| [`build.mjs`](build.mjs) | Packs the app into one Worker |
| [`worker.js`](worker.js) | Generated deployment bundle |
| [`tools/library/`](tools/library/) | Page discovery and review scripts |
| [`HANDOFF.md`](HANDOFF.md) | Development notes and open tasks |

</details>

## License

Code is [MIT licensed](LICENSE). The **Iro name and mascot artwork are excluded** from that license and remain the property of coye2. Coloring pages are public domain (CC0).

---

<sub>Made by <a href="https://github.com/coye2">coye2</a> · Previously Scribble Spark</sub>
