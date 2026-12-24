# Gravbit

A gravity-flipping pixel-art puzzle platformer starring an alpine mountain goat, built as a mobile-first Progressive Web App (PWA) with a built-in level editor and link/code sharing.

---

## Features

- **Custom 4-way gravity physics** — Play with 180° gravity flips (`invert`), 90° clockwise/counter-clockwise rotation (`rotate4`), or locked levels driven strictly by directional pads and gravity zones (`none`).
- **Animated goat hero & 4 illustrated worlds** — Alpine Peaks, Amber Mesa, Aurora Glacier, and Sakura Terrace, each with its own backdrop, stone palette, and ambient weather particles (pollen, embers, snow, sakura petals).
- **8 built-in campaign stages** — Escalating puzzles introducing ceiling flips, recharge crystals, pushable crates, switches & gates, springs, crumble bridges, gravity zones, and 4-way rotation.
- **Built-in level editor & sharing** — Paint custom 24×14 rooms, tune physics rules per level, playtest directly, save locally, and share via compact `GV1-` codes, direct URLs (`?level=...`), or JSON.
- **Mobile-first & installable PWA** — Safe-area layout, responsive thumb controls on touch devices, offline caching via service worker, and native install support on Android/desktop Chrome plus Add to Home Screen instructions on iOS Safari.
- **Procedural Web Audio** — Synthesized jump, flip, land, crate thud, crystal, switch, spring, checkpoint, death, and victory effects with no external audio files.
- **Client-side persistence** — Progress, stars, best times, audio settings, and custom levels are saved in `localStorage` under `gravbit_save_v1`.

---

## How to Play

### Goal
Guide the mountain goat from the **spawn point** to the **exit portal** in each stage. Collect optional **stars** along the way and try to beat the stage with the fewest flips and deaths.

### Desktop Controls

| Action | Keys |
| :--- | :--- |
| Move (vertical gravity) | `A` / `D` or `←` / `→` |
| Move (horizontal gravity) | `W` / `S` or `↑` / `↓` |
| Jump | `Space`, `W`, or `↑` (vertical gravity only) |
| Flip gravity (180°) | `Shift`, `F`, `E`, `X`, `Q`, or `Z` |
| Rotate gravity 90° CW (`rotate4` mode) | `E` or `X` |
| Rotate gravity 90° CCW (`rotate4` mode) | `Q` or `Z` |
| Restart stage | `R` |
| Pause / Resume | `P` or `Esc` |

> Tip: Hold the jump key longer for full jump height (clears 3-tile ledges at 1× gravity); release early for a shorter hop. Coyote time and jump buffering are enabled for responsive platforming.

### Mobile Controls
On touch screens, an on-screen controller sits beneath the level grid:
- **Left side** — Directional movement buttons (automatically adapt when gravity is sideways).
- **Right side** — **Jump** button and **Flip / Rotate** gravity button(s).

### Mechanics & Tiles

| Element | Behavior |
| :--- | :--- |
| **Stone / Pillar** | Solid wall and floor tiles. |
| **Ledge (Platform)** | One-way platform you can jump through from underneath. |
| **Crumble** | Shakes briefly when stood on, breaks away, and regenerates after ~2.8s. |
| **Spike** | Hazards with an inset hitbox; respawns you at the active lantern or start. |
| **Crystal** | Recharges your mid-air gravity flip charge and respawns after 2.4s. |
| **Gravity Pad (`↑ ↓ ← →`)** | Instantly sets your gravity direction on contact and refills flip charges. |
| **Gravity Zone (`↑ ↓ ← →`)** | Overrides gravity while inside the zone; exits return to your active direction. |
| **Crate** | Pushable block that presses switches. Can follow your gravity flips depending on level settings. |
| **Spring** | Launches you at high speed and refills flip charges. |
| **Switch A / B & Gate A / B** | Stand on or push a crate onto a switch to open the matching gate. |
| **Lantern (Checkpoint)** | Saves your respawn position and active gravity direction. |
| **Star** | Optional collectible tracked per level. |
| **Portal** | Completes the stage. |

### Campaign Stages

| Stage | World | Flip Mode | Key Mechanic |
| :--- | :--- | :--- | :--- |
| `01 · First Flip` | Alpine Peaks | Invert (1 charge) | Basic ceiling flips |
| `02 · Crystal Chain` | Alpine Peaks | Invert (1 charge) | Mid-air crystal recharges |
| `03 · Heavy Thinking` | Amber Mesa | Invert (1 charge) | Crates + switch/gate puzzle |
| `04 · Sideways Ruin` | Amber Mesa | Invert (1 charge) | Directional gravity pads |
| `05 · Moon Drift` | Aurora Glacier | Invert (1 charge) | Low gravity (`0.58×`) + crumble bridges |
| `06 · Current Maze` | Aurora Glacier | None (pads/zones only) | Gravity zone routing |
| `07 · Four Axes` | Sakura Terrace | Rotate 4-way (2 charges) | Clockwise / CCW gravity rotation |
| `08 · Sky Sanctuary` | Sakura Terrace | Rotate 4-way (2 charges) | Combined mechanics finale |

---

## Level Editor & Sharing

Open **Level Editor** from the title screen or pause/library menu to build your own stages.

### Palette Categories
- **Terrain:** Stone, Pillar, Ledge, Crumble, Spike
- **Gravity:** Crystal, Pad (`↑ ↓ ← →`), Zone (`↑ ↓ ← →`)
- **Puzzle:** Crate, Spring, Switch A, Gate A, Switch B, Gate B
- **Flow:** Goat (Spawn), Portal (Exit), Star, Lantern (Checkpoint), Erase

### Editor Shortcuts (Desktop)

| Action | Shortcut |
| :--- | :--- |
| Rotate selected directional tile | `R` |
| Switch to Erase tool | `E` |
| Undo | `Ctrl+Z` / `Cmd+Z` |
| Redo | `Ctrl+Shift+Z`, `Ctrl+Y`, or `Cmd+Shift+Z` |

### Level Settings
Inside the editor settings panel/drawer, you can configure:
- **Title & Author**
- **World / Biome** (`Alpine Peaks`, `Amber Mesa`, `Aurora Glacier`, `Sakura Terrace`)
- **Base Gravity** (`down`, `up`, `left`, `right`)
- **Gravity Scale** (`0.5×` – `1.8×`)
- **Flip Mode** (`invert`, `rotate4`, or `none`)
- **Flip Charges** (limited mid-air charges or unlimited)
- **Crates Follow Flip** (whether crates flip gravity along with the player)

### Sharing & Importing
Every level can be exported and imported in three ways:
1. **Share Link** — Copies a URL with the compressed level attached via `?level=GV1-...` (also supports `#level=...`). Opening the link loads the level automatically.
2. **Share Code** — A compact `GV1-` prefixed string (run-length encoded + base64url) you can paste anywhere.
3. **JSON** — Raw level data for archiving or editing by hand.

Use the **Playtest** button in the editor to verify your level. Completing a playtest marks it as verified.

---

## Installing as a Mobile App (PWA)

Gravbit works offline once loaded and can be installed like a native app:

- **Android (Chrome / Edge):** Tap the **Install** button in the app or open the browser menu and select **Install app** / **Add to Home screen**.
- **iOS (Safari):** Tap the **Share** button, choose **Add to Home Screen**, then confirm. Launch **Gravbit** from your home screen to play full-screen.

---

## Local Setup & Configuration

### Prerequisites
- **Node.js** 18+ (20+ recommended)
- **npm** 9+

### Installation

```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server on `http://0.0.0.0:3000`. |
| `npm run build` | Build the production bundle into `dist/` (including PWA service worker and `src/assets/`). |
| `npm run preview` | Preview the built production app locally. |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`). |
| `npm run clean` | Remove `dist/` and `server.js`. |

### Environment Variables
The game itself runs fully client-side and **does not require any API keys to play or build**. If you deploy in an environment that injects variables, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Available template variables in `.env.example`:
- `GEMINI_API_KEY` — Unused by gameplay; present only as an environment template placeholder.
- `APP_URL` — Optional public URL where the app is hosted.
- `DISABLE_HMR` — Set to `true` to disable Vite HMR and file watching during automated edits.

### Hosting / GitHub Pages / Static Deployment
Because Gravbit is a Vite SPA with no required backend:
1. Run `npm run build`.
2. Deploy the generated `dist/` folder to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages, etc.).
3. If hosting under a subpath (for example `https://username.github.io/gravbit/`), add `base: '/gravbit/'` in `vite.config.ts` and update `start_url` / `scope` in the `VitePWA` manifest to match.
4. Make sure HTTPS is enabled in production so the service worker and PWA install prompt work properly.

---

## Project Structure

```text
├── index.html                  # App shell, meta tags, viewport & Google Fonts
├── metadata.json               # App name and description metadata
├── vite.config.ts              # Vite + Tailwind v4 + PWA + static asset copy config
├── tsconfig.json               # TypeScript configuration
├── public/                     # PWA icons (192, 512, maskable, apple-touch-icon)
└── src/
    ├── main.tsx                # React entry point
    ├── App.tsx                 # Top-level app state, routing, modals & offline banner
    ├── index.css               # Tailwind v4 styles, safe-area helpers, control styling
    ├── types.ts                # Core types, TileType enum, gravity helpers & biome palettes
    ├── assets/images/          # World backdrop art and app icon source
    ├── hooks/
    │   └── usePWAInstall.ts    # Install prompt listener & iOS detection
    ├── game/
    │   ├── engine.ts           # Fixed-cap rAF game loop, physics, collisions & renderer
    │   ├── sprites.ts          # Procedural pixel-art sprite & tile rendering (incl. drawGoat)
    │   ├── levels.ts           # Built-in 8-stage ASCII campaign definitions
    │   ├── codec.ts            # GV1- RLE/base64url encode/decode, URL parsing & localStorage
    │   └── audio.ts            # Web Audio API synthesized sound effects
    └── components/
        ├── TitleOverlay.tsx    # Title screen over live animated diorama
        ├── HudOverlay.tsx      # Top HUD bar and mobile touch controller
        ├── LevelEditor.tsx     # Interactive 24×14 tile editor with mobile drawer
        ├── ModalPanels.tsx     # Campaign select, library, pause, win, share & import modals
        └── PWAInstallButton.tsx# Native install button & iOS Add to Home Screen guide
```

---

## Customization Guide

### Tuning Physics
Physics constants live near the top of `src/game/engine.ts`:

```ts
const BASE_GRAVITY = 36;    // tiles/s^2
const MOVE_SPEED = 7.8;     // tiles/s
const JUMP_SPEED = 16.4;    // tiles/s (~3.74 tiles at 1x G)
const SPRING_SPEED = 20.5;  // tiles/s
const TERMINAL_SPEED = 21.0;
const PLAYER_HALF = 0.34;   // symmetric hitbox half-width (in tiles)
const CRATE_HALF = 0.43;
```

### Adding a Campaign Level
Edit `src/game/levels.ts` and add a `makeLevel(...)` entry to `BUILTIN_LEVELS`. Each level uses a 24-column × 14-row ASCII grid with exactly one `S` (spawn) and one `P` (portal). Refer to the `ASCII_MAP` dictionary at the top of `src/game/levels.ts` for tile symbols.

### Adding or Tweaking Worlds (Biomes)
Biome definitions (backdrop image path, brick colors, accent colors, ambient particle type) live in `BIOMES` inside `src/types.ts`. Drop new backdrop images in `src/assets/images/` — the build step in `vite.config.ts` copies `src/assets/` into `dist/src/assets/` automatically.

---

## Troubleshooting

- **Shared link doesn't load:** Make sure the full `?level=GV1-...` query string wasn't truncated by a messaging app.
- **PWA updates aren't showing:** Hard-refresh the page or clear site data/service worker cache in browser DevTools.
- **No sound on mobile:** Mobile browsers require a user tap before unlocking Web Audio; sound activates automatically on the first tap or keypress.
- **Missing icons/assets after deploying to a subpath:** Check `base` in `vite.config.ts` and ensure `public/` icons match the hosting root.
