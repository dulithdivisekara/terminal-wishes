<p align="center">
  <a href="https://pinky.dulith.me" target="_blank" rel="noopener noreferrer">
    <img src="assets/logo.png" width="110" alt="terminal-wishes Logo" />
  </a>
</p>

<h1 align="center">terminal-wishes</h1>

<p align="center">
  Interactive Ink terminal studio for crafting, previewing, and delivering multi-OS animated wishes via a single curl or PowerShell command.
</p>

<p align="center">
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js"></a>
  <a href="https://github.com/vadimdemedes/ink"><img src="https://img.shields.io/badge/UI-Ink%20%2B%20React-61DAFB?style=flat-square&logo=react&logoColor=black" alt="Ink"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://github.com/dulithdivisekara/terminal-wishes"><img src="https://img.shields.io/badge/Release-v1.6.2-0066D6?style=flat-square" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License"></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> &bull;
  <a href="#architecture--delivery-modes">Architecture</a> &bull;
  <a href="#configuration">Configuration</a> &bull;
  <a href="#project-structure">Structure</a> &bull;
  <a href="#installation">Installation</a> &bull;
  <a href="#usage">Usage</a> &bull;
  <a href="#verification-tests">Testing</a> &bull;
  <a href="#security--privacy">Security</a>
</p>

---

## Overview

`terminal-wishes` pairs a responsive **Ink** (React for CLIs) authoring studio with cross-platform compiled wish players for **Linux**, **macOS**, and **Windows**. Authors write wishes in Markdown with YAML frontmatter, preview animations locally, and deploy them either to a custom **Cloudflare Workers** domain (`pinky.dulith.me`) or an unlisted **GitHub Gist**.

Every compiled wish adapts dynamically to the recipient's terminal dimensions, binds `/dev/tty` (Bash) or `[Console]::ReadKey` (PowerShell) for keyboard input when piped from `curl` or `irm`, and renders 24-bit truecolor half-block pixel art (`▀`/`▄`) alongside a 2x4 sub-pixel Unicode Braille (`⣿`) fireworks physics engine inside Ink.

---

## Architecture & Delivery Modes

| Target | Command / Endpoint | Runtime Behavior | Key Features |
| :--- | :--- | :--- | :--- |
| **Author Studio** | `npm start` | Node.js 18+ with Ink | Responsive TUI, Wish Wizard, live Ink preview, Gist & Cloudflare deploy |
| **Linux & macOS** | `curl -sL https://pinky.dulith.me \| bash` | Launches embedded Ink UI on Node 18+; falls back cleanly to Bash 3.2+ | Interactive blow-out, 6-tab Bento card, PCM WAV music box, OSC 8 links, ASCII export |
| **Auto-Setup (Unix)** | `curl -sL https://pinky.dulith.me/setup \| bash` | Sets `TW_AUTO_SETUP=1`; finds existing Node 18+ or installs portable Node 22 in `~/.local/share/terminal-wishes` | Zero root access required; isolated user-space runtime before running wish |
| **Windows** | `irm https://pinky.dulith.me \| iex` | Launches embedded Ink UI on Node 18+; falls back to PowerShell 5.1+ | Interactive blow-out, `.NET` AES-256 decryption, `/setup` auto-bootstrap |
| **Browser Launchpad** | `https://pinky.dulith.me` | Spoiler-free iOS-inspired Liquid Glass launcher | Draggable optical Snell refraction OS switcher, one-click command copy, OG social card (`/og.png`), dynamic loading favicon (`/favicon.png`) |

### Cloudflare Worker Route Map

| Path | Content-Type | Response |
| :--- | :--- | :--- |
| `/`, `/sh`, `/bash` | `text/plain` (or `text/html` for browsers) | Standard Bash wish script or HTML launchpad based on `User-Agent` / `Accept` |
| `/ps1`, `/win`, `/windows` | `text/plain` | PowerShell wish script |
| `/setup`, `/setup.sh`, `/setup.ps1` | `text/plain` | Force-enabled auto-setup wrappers (`TW_AUTO_SETUP=1`) |
| `/html` | `text/html` | Spoiler-free Liquid Glass web launchpad |
| `/favicon.png`, `/favicon.ico`, `/apple-touch-icon.png` | `image/png`, `image/x-icon` | Derived repository app icons generated from `assets/logo.png` |
| `/og.png` | `image/png` | 1200x630 Open Graph share preview card |

```mermaid
graph TD
    A[Markdown Wish File] --> B[Ink Studio / CLI]
    B --> C[WishCompiler]
    C --> D[Bash Player .sh]
    C --> E[PowerShell Player .ps1]
    C --> F[Liquid Glass Launchpad .html]
    D --> G[Cloudflare Worker build-worker.mjs]
    E --> G
    F --> G
    H[assets/logo.png & og-card.png] --> G
    G --> I[pinky.dulith.me curl / irm / Browser]
```

---

## Configuration

### Wish Frontmatter (`wishes/pinky_birthday.md`)

All recipient metadata, animations, handles, and delivery versioning are declared in YAML frontmatter:

| Key | Current Value | Purpose |
| :--- | :--- | :--- |
| `recipient`, `recipient_handle`, `recipient_url` | `Pinky`, `dissanayakepinky`, Instagram URL | Recipient display name and OSC 8 footer link |
| `sender`, `sender_handle`, `sender_url` | `Unahapuluwa`, `dulithdivisekara`, Instagram URL | Sender signature and footer profile link |
| `occasion`, `target_date` | `birthday`, `2026-12-01` | Occasion theme and live countdown target |
| `theme`, `animation_type` | `celebration`, `cake` | Default truecolor palette and pixel-art scene |
| `typing_speed`, `cadence_jitter` | `0.025`, `true` | Typewriter pacing with human-cadence variance |
| `sound_bell`, `interactive_blowout` | `true`, `true` | Enables audio synthesizer cues and candle blow-out |
| `encrypted` | `false` | Optional AES-256-CBC + PBKDF2 passcode lock |
| `github_url`, `version` | `https://github.com/dulithdivisekara`, `v1.6.2` | Version badge link in footer and web launchpad |

### Cloudflare Worker (`cloudflare/wrangler.toml`)

```toml
name = "terminal-wishes-pinky-birthday"
main = "worker.js"
compatibility_date = "2026-11-01"

routes = [
  { pattern = "pinky.dulith.me", custom_domain = true }
]
```

### Runtime Environment Variables

| Variable | Effect |
| :--- | :--- |
| `TW_AUTO_SETUP=1` | Automatically downloads portable Node.js `v22.14.0` into `~/.local/share/terminal-wishes` (Unix) or `%LOCALAPPDATA%\terminal-wishes` (Windows) if Node 18+ is absent |
| `TW_SKIP_INSTALL_PROMPT=1` | Skips the interactive Node runtime prompt and enters the pure Bash/PowerShell fallback player immediately |
| `NO_COLOR=1` | Forces monochrome chalk output (`level = 0`) |

---

## Project Structure

```
.
├── assets/
│   ├── logo.png                    # Primary 1024x1024 repository icon
│   ├── favicon.png                 # 128x128 browser tab icon
│   ├── favicon.ico                 # Multi-size ICO favicon (32/48/64)
│   ├── apple-touch-icon.png        # 180x180 iOS home screen icon
│   └── og-card.png                 # 1200x630 Open Graph preview image
├── cloudflare/
│   └── wrangler.toml               # Custom domain Worker route configuration
├── docs/
│   └── MULTI_OS.md                 # Cross-platform notes and troubleshooting
├── scripts/
│   ├── bundle-player.mjs           # esbuild single-file Ink player bundler
│   └── build-worker.mjs            # Cloudflare Worker & static asset bundler
├── src/
│   ├── cli.tsx                     # CLI router and Ink entrypoint
│   ├── core/
│   │   ├── banners.ts              # Block and compact banner renderers
│   │   ├── cloudflare.ts           # Wrangler custom-domain deployment helper
│   │   ├── compiler.ts             # Multi-OS .sh, .ps1, and .html compiler
│   │   ├── crypto.ts               # OpenSSL-compatible AES-256-CBC + PBKDF2
│   │   ├── parser.ts               # YAML frontmatter and section parser
│   │   ├── publisher.ts            # GitHub Gist publisher, shortener, and burn
│   │   └── types.ts                # Shared TypeScript interfaces
│   ├── player/
│   │   ├── WishPlayer.tsx          # 6-tab interactive Ink recipient experience
│   │   ├── audio.ts                # Pure-TS PCM WAV music-box synthesizer
│   │   ├── entry.tsx               # /dev/tty-aware Ink recipient entrypoint
│   │   ├── extras.ts               # Modular feature flags, changelog, decoder, cert
│   │   ├── graphics.ts             # 24-bit half-block pixel art & Braille physics
│   │   ├── icons.ts                # 1-cell universal Unicode UI icon registry
│   │   └── palettes.ts             # Truecolor pastel and neon palettes
│   └── ui/
│       ├── App.tsx                 # Responsive Ink author studio
│       ├── Header.tsx              # Terminal dimension and countdown header
│       ├── WishWizard.tsx          # Step-by-step interactive wish creator
│       └── useTerminalSize.ts      # Live stdout resize hook
├── templates/
│   ├── bash_player.sh              # Hybrid Ink + Bash 3.2+ player
│   ├── ps_player.ps1               # Hybrid Ink + PowerShell 5.1+ player
│   └── web_player.html             # Liquid Glass spoiler-free web launchpad
├── wishes/
│   ├── pinky_birthday.md           # Configured flagship Dec 1 wish (v1.6.2)
│   └── templates/                  # Starter wish templates
└── tests/
    └── terminal_wishes.test.ts     # Vitest unit, compiler, and launchpad suite
```

---

## Installation

### Prerequisites
- Node.js `>= 18.0.0` (verified on Node `v22.22.1`)
- GitHub CLI (`gh`) authenticated via `gh auth login` (for private repository sync and Gist publishing)
- Cloudflare `wrangler` authenticated via `npx wrangler login` (for custom-domain Worker deployment)

### Setup Steps
1. Clone the repository:
   ```bash
   git clone https://github.com/dulithdivisekara/terminal-wishes.git
   cd terminal-wishes
   ```
2. Install dependencies and build:
   ```bash
   npm install
   npm run build
   ```

---

## Usage

### Launch Interactive Ink Studio
```bash
npm start
```

### CLI Subcommands
```bash
# List wishes
node dist/cli.js list

# Build .sh, .ps1, and .html into build/
node dist/cli.js build wishes/pinky_birthday.md

# Live terminal preview
node dist/cli.js preview wishes/pinky_birthday.md

# Compile Worker assets and deploy to custom Cloudflare domain
node dist/cli.js deploy wishes/pinky_birthday.md --domain pinky.dulith.me

# Publish to secret GitHub Gist
node dist/cli.js publish wishes/pinky_birthday.md

# Permanently delete a published Gist
node dist/cli.js burn <gist_id_or_url>
```

---

## Verification Tests

```bash
npm run build && npm test
```
Runs TypeScript compilation (`tsc`), bundles the single-file Ink player (`esbuild`), and executes the Vitest suite covering OpenSSL PBKDF2 encryption interoperability, Markdown parsing, pixel-art/Braille graphics, banner rendering, PCM WAV synthesis, compiler substitution (`bash -n`), and Liquid Glass launchpad / OG / favicon assertions.

---

## Security & Privacy

- Hosted inside a **private GitHub repository** (`dulithdivisekara/terminal-wishes`) so personal wish text remains non-public.
- Compiled outputs (`build/`, `dist/`, `cloudflare/worker.js`), temporary preview artifacts, logs (`*.log`), and `.env` files are excluded in `.gitignore`.
- Optional passcodes use AES-256-CBC with PBKDF2 HMAC-SHA256 (10,000 iterations).
- See [SECURITY.md](SECURITY.md) for instructions on inspecting remote scripts before executing piped shell commands.

---

## License

This project is licensed under the [MIT License](LICENSE).
