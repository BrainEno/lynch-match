<div align="center">

**[English](./README.en.md)** | [简体中文](./README.md)

# The Red Room Link · 红房间连连看

**An offline puzzle & deduction game suite inspired by the cinema of David Lynch.**  
*Playable offline on Web PWA, Desktop (macOS / Windows / Linux), and Mobile (Android / iOS).*

[![Play Now](https://img.shields.io/badge/▶_Play_Now-lynch--match.netlify.app-b91c1c?style=for-the-badge)](https://lynch-match.netlify.app)
[![Releases](https://img.shields.io/github/v/release/BrainEno/lynchian-character-match-game?style=for-the-badge&color=1f2937&label=Desktop%20Release)](https://github.com/BrainEno/lynchian-character-match-game/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Web_PWA_|_macOS_|_Win_|_Linux_|_Mobile-111827?style=for-the-badge)](#offline-support)

[![React 19](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tauri 2](https://img.shields.io/badge/Tauri-2-ffc131?style=flat-square&logo=tauri&logoColor=black)](https://tauri.app)
[![Tests](https://img.shields.io/badge/Vitest-206_Tests_Passing-15803d?style=flat-square&logo=vitest&logoColor=white)](#testing)

<br />

<a href="https://lynch-match.netlify.app">
  <img src="docs/media/hero-menu.png" alt="The Red Room Link main menu" width="900" />
</a>

**🌐 [Play Online (Installable Offline PWA)](https://lynch-match.netlify.app)** · **📦 [Download Desktop Release (macOS / Windows / Linux)](https://github.com/BrainEno/lynchian-character-match-game/releases/latest)**

</div>

---

## Gameplay Preview

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/demo-link.gif" alt="Link Match tactical gameplay preview" width="100%" /><br />
      <b>The Red Room Link</b><br />
      <sub>50 levels · Causal Chains · Lucid Dream · Déjà Vu preview</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/demo-gallery.gif" alt="Gallery with 43 animated collectible sprites" width="100%" /><br />
      <b>Gallery · 43 Animated Sprites</b><br />
      <sub>Redeem with ◆ Dream Tickets · Equip companions for passive talents</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/demo-modes.gif" alt="Case File Quiz, Red Room Memory, and Dossier preview" width="100%" /><br />
      <b>Quiz · Memory · Dossier</b><br />
      <sub>Shared Dream Tickets & Daily Fourfold Dream challenge</sub>
    </td>
  </tr>
</table>

---

## Highlights

- **Tactical Link Match (50 levels · 13 board shapes)**: Every generated board ships with a verified constructive solution so you never hit an unsolvable dead end. Beyond gravity, red curtains, pillars, doppelgänger swaps, and blackouts, the game adds **Causal Chains** (clearing a pair unlocked by the previous move), **Lucid Dream** (time freeze + 3-turn connections when charged), **Déjà Vu Preview** (hover/select to preview curtain reveals and falls), optional **Dream Contracts** for higher score and ticket multipliers, and milestone Boss rules on levels 10 / 20 / 30 / 40 / 50.
- **136 Characters, 43 Animated Sprites & Rare Skins**: Spans **10** Lynchian universes (`src/data/characters.ts`). Earn **◆ Dream Tickets** across modes to unlock animated sprites and alternate skins for rare characters, then bring any unlocked sprite into main-campaign levels as your **Red Room Companion** (rendered in-match with 10 universe-specific passive talents).
- **Full Multi-Mode Suite**:
  - **Four-Night Expedition (Roguelike)**: Multi-night run with **10** collectible relics, pause + settings support, asset preloading, milestone bells, and shareable run cards.
  - **Case File Quiz**: Classic, Flash, Abyss, **Club Silencio** (blind guess), and Marathon modes with **All-in ×2**, **Eliminate 1**, and post-run mistake review.
  - **Red Room Memory**: 7 board sizes (4×3 to 6×6) with **Unreliable Memory ×1.5** (curtain swaps) and **Flash Peek**.
  - **Dossier (One Case / Long Night Marathon)**: Three suspects from the same film + one clue, noir film filter, **Intuition** hints, and **Confident ×2** wagers.
  - **The Missing Tapes**: Side collection experience integrated with the main archive.
  - **Daily Fourfold Dream & Dream Journal**: Same daily seed for all players; clear all four daily modes to earn the gold Fourfold Dream badge, replay any past day from the journal, and export 1080×1350 share cards.
- **Portrait Mobile Transposition**: Wide boards automatically transpose on portrait phones (e.g. 14×8 → 8×14), increasing tile tap area by ~50%–65% with zero difficulty reduction, compact single-row HUD, anti-misclick selection preview pill, and one-tap toggle back to landscape.
- **100% Offline, Zero External Runtime Dependencies**: Embedded fonts, SVG portraits, and real-time Web Audio synthesized soundtrack/SFX work completely offline on Web PWA, Desktop (Tauri 2), and Mobile (Android / iOS).

---

## Modes & Core Rules

- **Link Match**: Match two identical characters using a path of at most **2 turns** (or **3 turns** during Lucid Dream). Paths cannot cross remaining tiles, pillars, or closed red curtains. Wrong pairs deduct **1 second** and break your combo.
- **Power-ups & Carryover**: Each level provides **Hint** (highlights a pair that preserves solvability), **Shuffle** (reassigns identities while keeping positions and guarantees a solution), and **Coffee** (+20 seconds). Up to **2** unused copies of each power-up carry over to the next level on a win.
- **Stars**: ≥40% time remaining = 3★, ≥15% = 2★, otherwise 1★.
- **Pause & Settings**: Press `Esc` or tap `❚❚` to pause (tabs switching away auto-pause). Switch language (`简体中文` / `English`), theme/dark mode, card size, audio, CRT filter, safe area, reduced motion, and export/import local JSON saves right from Settings.

---

## Local Development (Web)

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev        # Dev server at http://localhost:5173
```

Production build & offline preview:

```bash
npm run build      # Builds dist/ (single index.html + sw.js + icons)
npm run preview    # Previews production build with Service Worker at http://localhost:4173
```

Useful scripts:

| Command | Description |
| --- | --- |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run the Vitest unit & interaction suite |
| `npm run build` | Build the production web bundle |
| `npm run doctor` | Check local Web / Desktop / Android / iOS toolchain |
| `npm run setup` | Prepare environment (auto-installs on Windows) |
| `npm run desktop:dev` | Launch Tauri desktop window with hot reload |
| `npm run desktop:build` | Build native desktop installers |
| `npm run android:dev` | Launch/install debug APK on Android emulator or device |
| `npm run icon` | Regenerate `public/icon-512.png` via `scripts/make-icon.mjs` |

---

## Offline Support

- **Web PWA**: Production builds register `public/sw.js` (current cache version: `red-room-link-v10`). After the first visit, the entire game runs offline and can be installed from Chrome / Edge / Safari.
- **Local Saves**: All progress, stars, unlocked sprites, skins, settings, and journal history live in browser/WebView `localStorage` — nothing is uploaded to any server.

---

## Desktop (Tauri 2)

Prebuilt installers for **macOS** (`aarch64` / `x86_64` `.dmg`), **Windows** (NSIS `.exe`, per-user with embedded WebView2 bootstrapper), and **Linux** (`.deb` / `.AppImage`) are published on [GitHub Releases](https://github.com/BrainEno/lynchian-character-match-game/releases/latest) via `.github/workflows/desktop.yml`.

- **macOS Gatekeeper**: Builds are currently unsigned/unnotarized. Right-click (or Control-click) the app in Finder → **Open** → confirm on first launch.
- See [`docs/DESKTOP.md`](./docs/DESKTOP.md) for full prerequisites and build instructions.

---

## Mobile (Android / iOS)

The mobile apps share `src-tauri/` and the exact same frontend:

- **Android**: Build a debug `.apk` with `npm run android:build -- --debug --apk` or download the artifact from GitHub Actions (`mobile.yml`). See [`docs/ANDROID.md`](./docs/ANDROID.md).
- **iOS**: Sideload to your own iPhone using Xcode and a free Personal Team Apple ID (`npx tauri ios init && npx tauri ios build --open`). Free-account signatures expire after 7 days.

---

## Testing

```bash
npm test
```

Currently **26 test files / 206 passing tests** (as of `v1.0.1`), covering:
- Constructive board generation & step-by-step solvability replay across all 50 levels and 30 days of daily seeds
- Tactical systems: Dream Contracts, Causal Chains, Lucid Dream, Déjà Vu preview, Boss seals, and 10 companion talents
- Portrait transposition layout math and gravity remapping
- Shuffle/hint guarantees, time refill caps, carryover logic, and cross-universe guest consistency
- Multi-mode UI & interaction regression (Quiz, Memory, Dossier, Expedition, and Journal replay)

---

## Project Structure

```text
src/
├── game.ts          Core Link Match engine: pathfinding, gravity, curtains, 13 shapes, solver
├── strategy.ts      Dream Contracts, Causal Chains, Lucid Dream, Déjà Vu preview, Boss rules
├── boardLayout.ts   Mobile portrait board transposition & adaptive sizing
├── levels.ts        50 campaign levels
├── Game.tsx         Link Match UI, timer, companions & settlement
├── Expedition.tsx   Four-Night Expedition (Roguelike mode with 10 relics)
├── Screens.tsx      Title, level select, gallery & companion picker
├── Quiz.tsx         Case File Quiz (5 modes + wagers + mistake review)
├── Memory.tsx       Red Room Memory (7 sizes + Unreliable Memory / Flash Peek)
├── Dossier.tsx      Dossier deduction mode
├── CaseBoard.tsx    Achievements & collection breakdown
├── Journal.tsx      Dream Journal calendar, personal bests & daily replay
├── HowTo.tsx        Localized how-to-play guide (6 mode tabs)
├── ShareCard.tsx    1080×1350 share card preview & export
├── SaveTools.tsx    Local JSON save export / import
├── i18n.ts          Chinese / English UI language helpers
├── progress.ts      Long-term progress & daily records
├── storage.ts       localStorage persistence & migrations
├── audio.ts         Real-time Web Audio synth soundtrack & SFX
├── data/            136 characters, 10 universes, 43 sprites, economy, companions
└── __tests__/       26 test files (206 passing tests)
```

---

## Tech Stack

React 19 · TypeScript 5 · Vite 7 · Tailwind CSS 4 · Tauri 2 · Vitest
