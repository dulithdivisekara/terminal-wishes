<p align="center">
  <a href="https://terminal-wishes.dulith.me" target="_blank" rel="noopener noreferrer">
    <img src="assets/logo.png" width="110" alt="terminal-wishes Logo" />
  </a>
</p>

<h1 align="center">terminal-wishes</h1>

<p align="center">
  Interactive Ink terminal studio and Liquid Glass web portal for crafting, previewing, and delivering multi-OS animated wishes via a single curl or PowerShell command.
</p>

<p align="center">
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js"></a>
  <a href="https://github.com/vadimdemedes/ink"><img src="https://img.shields.io/badge/UI-Ink%20%2B%20React-61DAFB?style=flat-square&logo=react&logoColor=black" alt="Ink"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://github.com/dulithdivisekara/terminal-wishes"><img src="https://img.shields.io/badge/Release-v1.11.0-0066D6?style=flat-square" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License"></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> &bull;
  <a href="#architecture--delivery-modes">Architecture</a> &bull;
  <a href="#project-structure">Structure</a> &bull;
  <a href="#configuration">Configuration</a> &bull;
  <a href="#installation">Installation</a> &bull;
  <a href="#usage">Usage</a> &bull;
  <a href="#verification-tests">Testing</a> &bull;
  <a href="#security--privacy">Security</a>
</p>

## Overview

`terminal-wishes` pairs a responsive **Ink** (React for CLIs) authoring studio with separated **terminal wish runners** (`terminal/`) and a **Liquid Glass web portal** (`web/`). Authors write wishes in Markdown with YAML frontmatter, preview animations locally, compile clean target outputs into `build/terminal/` and `build/web/`, and publish via dual **Cloudflare Workers** domains (`terminal-wishes.dulith.me` and `demo.dulith.me`) or an unlisted **GitHub Gist**.

Every compiled wish adapts dynamically to the recipient's terminal dimensions, binds `/dev/tty` (Bash) or `[Console]::ReadKey` (PowerShell) for keyboard input when piped from `curl` or `irm`, checks system dependencies automatically, installs portable user-space Node.js `v22.14.0` when needed without admin privileges, and falls back gracefully to native Bash or PowerShell rendering when offline or minimal.

## Architecture & Delivery Modes

| Target | Command / Endpoint | Runtime Behavior | Key Features |
| :--- | :--- | :--- | :--- |
| **Author Studio** | `npm start` | Node.js 18+ with Ink | Responsive TUI, Wish Wizard, live Ink preview, Gist & Cloudflare deploy |
| **Linux & macOS** | `curl -sL https://demo.dulith.me \| bash` | Launches embedded Ink UI (`~/.local/node` if absent) or falls back cleanly to Bash 3.2+ | Interactive blow-out, 6-tab Bento card, PCM WAV music box, OSC 8 links, ASCII export |
| **Windows** | `irm https://demo.dulith.me \| iex` | Launches embedded Ink UI (`%LOCALAPPDATA%\Programs\tw-node` if absent) or falls back to PowerShell 5.1+ | Interactive blow-out, `.NET` AES-256 decryption, TLS 1.2 + ZipFile bootstrap |
| **Web Portal** | `https://terminal-wishes.dulith.me` | Liquid Glass portal (`terminal-wishes \| >_`) | Liquid Glass theme toggle (Auto / Light / Dark), draggable optical Snell-refraction OS pill, frosted glass cards, one-click command copy, OG card |

### Cloudflare Worker Route Map

| Host / Path | Content-Type / Status | Response |
| :--- | :--- | :--- |
| `demo.dulith.me/` or `<any-path>` (Browser / Preview Bot) | `302` (`Cache-Control: no-store`, `Vary: Accept, User-Agent`) | Redirects browser and link-preview visits cleanly to `https://terminal-wishes.dulith.me/` |
| `demo.dulith.me/`, `/sh`, `/bash`, `/setup` (CLI) | `text/plain` | Private Bash wish script compiled from `wishes/sample_birthday.md` |
| `terminal-wishes.dulith.me/` (CLI) | `text/plain` | Universal public showcase wish compiled from `wishes/demo_portal.md` (zero personal data) |
| `/ps1`, `/win`, `/windows`, `/setup.ps1` | `text/plain` | Host-isolated PowerShell wish script (`sample_birthday` on `demo`, showcase on `terminal-wishes`) |
| `terminal-wishes.dulith.me/` or `/html` (Browser) | `text/html` | General Liquid Glass web portal compiled from `web/index.html` |
| `/favicon.png`, `/favicon.ico`, `/apple-touch-icon.png` | `image/png`, `image/x-icon` | Derived matte `>_` icons served from `web/assets/` |
| `/og.png`, `/og-image.png` | `image/png` (`max-age=300`, `ETag`) | 1200x630 redacted Open Graph preview card served from `web/assets/og-card.png` |

```mermaid
graph TD
    A[Markdown Wish wishes/*.md] --> B[Ink Studio & WishCompiler]
    C[terminal/bash_player.sh & ps_player.ps1] --> B
    D[web/index.html] --> B
    B --> E[build/terminal/*.sh & *.ps1]
    B --> F[build/web/*.html]
    E --> G[scripts/build-worker.mjs]
    F --> G
    H[web/assets/* Icons & OG Card] --> G
    G --> I[terminal-wishes.dulith.me Portal]
    G --> J[demo.dulith.me curl / irm Wish CLI]
```

## Project Structure

```
.
├── assets/
│   ├── github-social-preview.png   # 1280x640 universal GitHub Social Preview card
│   └── logo.png                    # Primary 512x512 matte >_ repository icon
├── cloudflare/
│   └── wrangler.toml               # Multi-domain Worker custom route configuration
├── docs/
│   ├── CONCEPTS.md                 # Architecture brief and design constraints
│   └── MULTI_OS.md                 # Cross-platform Bash and PowerShell runtime notes
├── scripts/
│   ├── build-worker.mjs            # Bundles build/terminal, build/web & web/assets into worker.js
│   └── bundle-player.mjs           # Bundles src/player/entry.tsx via esbuild
├── src/
│   ├── cli.tsx                     # CLI subcommand router and TUI entrypoint
│   ├── core/
│   │   ├── banners.ts              # Block and compact ASCII banner renderers
│   │   ├── cloudflare.ts           # Multi-domain Wrangler deployment helper
│   │   ├── compiler.ts             # Compiles terminal/ and web/ templates into build/
│   │   ├── crypto.ts               # OpenSSL-compatible AES-256-CBC + PBKDF2
│   │   ├── parser.ts               # YAML frontmatter and section parser
│   │   ├── publisher.ts            # GitHub Gist publisher, shortener, and burn
│   │   └── types.ts                # Shared TypeScript interfaces
│   ├── player/
│   │   ├── WishPlayer.tsx          # 6-tab interactive Ink recipient experience
│   │   ├── audio.ts                # Pure-TS PCM WAV music-box synthesizer
│   │   ├── entry.tsx               # /dev/tty-aware Ink recipient entrypoint
│   │   ├── extras.ts               # Modular feature flags, decoder & ASCII certificate
│   │   ├── graphics.ts             # 24-bit half-block pixel art & Braille physics
│   │   ├── icons.ts                # 1-cell universal Unicode UI icon registry
│   │   └── palettes.ts             # Truecolor pastel and neon palettes
│   └── ui/
│       ├── App.tsx                 # Responsive Ink author studio
│       ├── Header.tsx              # Terminal dimension and countdown header
│       ├── WishWizard.tsx          # Step-by-step interactive wish creator
│       └── useTerminalSize.ts      # Live stdout resize hook
├── terminal/
│   ├── bash_player.sh              # Hybrid Ink + Bash 3.2+ terminal wish runner
│   └── ps_player.ps1               # Hybrid Ink + PowerShell 5.1+ terminal wish runner
├── web/
│   ├── index.html                  # Liquid Glass web portal template
│   └── assets/
│       ├── apple-touch-icon.png    # 180x180 iOS home screen icon
│       ├── favicon.ico             # Multi-size ICO favicon (32/48/64)
│       ├── favicon.png             # 128x128 browser tab icon
│       └── og-card.png             # 1200x630 Open Graph portal share card
├── wishes/
│   ├── demo_portal.md              # Public showcase wish served on terminal-wishes.dulith.me CLI
│   ├── sample_birthday.md           # Sample birthday showcase wish (v1.11.0)
│   └── templates/                  # Starter wish templates
└── tests/
    └── terminal_wishes.test.ts     # Vitest unit, compiler, Worker route, and portal suite
```

## Configuration

### Wish Frontmatter (`wishes/sample_birthday.md`)

| Key | Current Value | Purpose |
| :--- | :--- | :--- |
| `recipient`, `recipient_handle`, `recipient_url` | `Alex`, `terminal-wishes`, Instagram URL | Recipient display name and OSC 8 footer link |
| `sender`, `sender_handle`, `sender_url` | `Dulith Divisekara`, `dulithdivisekara`, Instagram URL | Sender signature and footer profile link |
| `occasion`, `target_date` | `birthday`, `2026-12-01` | Occasion theme and live countdown target |
| `theme`, `animation_type` | `celebration`, `cake` | Default truecolor palette and pixel-art scene |
| `typing_speed`, `cadence_jitter` | `0.025`, `true` | Typewriter pacing with human-cadence variance |
| `sound_bell`, `interactive_blowout` | `true`, `true` | Enables audio synthesizer cues and candle blow-out |
| `encrypted` | `false` | Optional AES-256-CBC + PBKDF2 passcode lock |
| `github_url`, `version` | `https://github.com/dulithdivisekara`, `v1.11.0` | Version stamp in CLI player and web portal |

### Cloudflare Worker (`cloudflare/wrangler.toml`)

```toml
name = "terminal-wishes-sample-birthday"
main = "worker.js"
compatibility_date = "2026-11-01"

routes = [
  { pattern = "terminal-wishes.dulith.me", custom_domain = true },
  { pattern = "demo.dulith.me", custom_domain = true }
]
```

### Runtime Environment Variables

| Variable | Effect |
| :--- | :--- |
| `TW_AUTO_SETUP=1` (Default) | Automatically checks system tools (`tar`/`gzip`/`curl`/`wget` or PowerShell TLS 1.2 + ZipFile) and installs portable Node.js `v22.14.0` into `~/.local/node` (Unix) or `%LOCALAPPDATA%\Programs\tw-node` (Windows) when Node 18+ is absent |
| `TW_SKIP_INSTALL_PROMPT=1` | Opts out of automatic Node runtime setup and enters the pure Bash/PowerShell fallback player immediately |
| `NO_COLOR=1` | Forces monochrome chalk output (`level = 0`) |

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

## Usage

### Launch Interactive Ink Studio
```bash
npm start
```

### CLI Subcommands
```bash
# List wishes
node dist/cli.js list

# Build into build/terminal/*.{sh,ps1} and build/web/*.html
node dist/cli.js build wishes/sample_birthday.md

# Live terminal preview
node dist/cli.js preview wishes/sample_birthday.md

# Compile Worker assets and deploy to dual custom Cloudflare domains
node dist/cli.js deploy wishes/sample_birthday.md --domain terminal-wishes.dulith.me,demo.dulith.me

# Publish to secret GitHub Gist
node dist/cli.js publish wishes/sample_birthday.md

# Permanently delete a published Gist
node dist/cli.js burn <gist_id_or_url>
```

## Verification Tests

```bash
npm run build && npm test
```
Runs TypeScript compilation (`tsc`), bundles the single-file Ink player (`esbuild`), and executes the Vitest suite covering OpenSSL PBKDF2 encryption interoperability, Markdown parsing, pixel-art/Braille graphics, banner rendering, PCM WAV synthesis, compiler substitution (`bash -n`), Cloudflare Worker dual-domain routing, and Liquid Glass web portal / OG / favicon assertions.

## Security & Privacy

- Hosted inside a **private GitHub repository** (`dulithdivisekara/terminal-wishes`) so personal wish text remains non-public.
- Compiled outputs (`build/`, `dist/`, `cloudflare/worker.js`), temporary preview artifacts, logs (`*.log`, `npm-debug.log*`), and `.env` files are excluded in `.gitignore`.
- Optional passcodes use AES-256-CBC with PBKDF2 HMAC-SHA256 (10,000 iterations).
- See [SECURITY.md](SECURITY.md) for instructions on inspecting remote scripts before executing piped shell commands.

## License

This project is licensed under the [MIT License](LICENSE).
