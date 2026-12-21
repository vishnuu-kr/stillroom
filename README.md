# StillRoom

StillRoom is a photography studio prototype for reviewing bursts, choosing keepers and preparing a client gallery. It also includes sample workflows for albums, bookings, quotes and studio tasks.

![StillRoom shoot library with review controls and three sample shoots](docs/shoot-library.png)

## Run locally

Use Node.js 22.21 or newer and npm.

```sh
git clone https://github.com/vishnuu-kr/stillroom.git
cd stillroom
npm ci
npm run dev
```

Open the local address Vite prints. Choose **Try a sample shoot** to compare two frames, then open the review room. Press **P** to pick and **Ctrl+Z** to undo.

The default entry uses bundled sample photographs and resets on reload. Publishing, checkout, transfers and exports are simulations in this prototype. No credentials or personal photos are required.

## Verify and build

```sh
npm run lint
npm test
npm run build
npm run preview
```

The build writes static files to `dist/`. For the optional browser walkthrough, install Python Playwright and Chromium, start Vite with `npm run dev -- --port 5182`, then run `python -X utf8 prototype-preview/verify.py` from the repository root.

## Project guide

| Path | Purpose |
| --- | --- |
| `src/prototype/` | Studio OS entry, navigation and screen layouts |
| `src/features/` | Review, delivery, studio and business tools |
| `src/lib/` | Culling rules, export helpers, storage and tests |
| `public/` | Bundled sample media |
| `original.html` | Separate local photo library entry |
| `src-tauri/` | Tauri desktop wrapper |

See the [feature guide and walkthroughs](STILLROOM.md) and [sample photo references](prototype-preview/photos.md).
