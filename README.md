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
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License"></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> &bull;
  <a href="#architecture--delivery-modes">Architecture</a> &bull;
  <a href="#project-structure">Structure</a> &bull;
  <a href="#installation">Installation</a> &bull;
  <a href="#usage">Usage</a> &bull;
  <a href="#verification-tests">Testing</a> &bull;
  <a href="#security--privacy">Security</a> &bull;
  <a href="#license">License</a>
</p>

---

## Overview

`terminal-wishes` pairs a responsive **Ink** (React for CLIs) authoring studio with zero-dependency compiled wish players for **Linux**, **macOS**, and **Windows**. Authors write wishes in Markdown with YAML frontmatter, preview animations locally, and deploy them either to a custom **Cloudflare Workers** domain (such as `pinky.dulith.me`) or an unlisted **GitHub Gist**.

Every compiled wish adapts dynamically to the recipient's terminal dimensions, binds `/dev/tty` (Bash) or `[Console]::ReadKey` (PowerShell) for keyboard interaction even when piped from `curl`, and renders 24-bit truecolor half-block pixel art (`▀`/`▄`) alongside a 2x4 sub-pixel Unicode Braille (`⣿`) fireworks physics engine inside Ink.

---

## Architecture & Delivery Modes

| Target | Command / Entry | Runtime Behavior | Interactive Features |
| :--- | :--- | :--- | :--- |
| **Author Studio** | `npm start` | Node.js 18+ with Ink | Responsive TUI, Wish Wizard, Live Ink Preview, Gist & Cloudflare Deploy |
| **Linux & macOS** | `curl -sL https://pinky.dulith.me \| bash` | Launches embedded Ink UI on Node 18+; falls back to Bash 3.2+ | Gift unwrap, per-candle blow-out, theme-reactive pixel art & fireworks, 6-tab Bento card (Changelog + Hex decoder), synthesized PCM WAV music box (`[M]`/`[J]`), OSC 8 links, `[P]` pinned wishes, `[E]` ASCII certificate export |
| **Windows** | `irm https://pinky.dulith.me \| iex` | Launches embedded Ink UI on Node 18+; falls back to PowerShell 5.1+ | Interactive blow-out, `.NET` AES-256 decryption, centered card |
| **Browser** | `https://pinky.dulith.me` | Any modern desktop or mobile browser | Pastel web card with copyable `curl` and `irm` commands |

```mermaid
graph TD
    A[Markdown Wish File] --> B[Ink Studio / CLI]
    B --> C[WishCompiler]
    C --> D[Bash Player .sh]
    C --> E[PowerShell Player .ps1]
    C --> F[Web Player .html]
    D --> G[Cloudflare Worker / Secret Gist]
    E --> G
    F --> G
    G --> H[Single curl / irm / Browser URL]
```

---

## Project Structure

```
.
├── assets/
│   └── logo.png                # High-resolution repository icon
├── cloudflare/
│   └── wrangler.toml           # Custom domain Worker route configuration
├── docs/
│   └── MULTI_OS.md             # Cross-platform notes and troubleshooting
├── scripts/
│   ├── bundle-player.mjs       # esbuild single-file Ink player bundler
│   └── build-worker.mjs        # Cloudflare Worker script generator
├── src/
│   ├── cli.tsx                 # CLI router and Ink entrypoint
│   ├── core/
│   │   ├── banners.ts          # Block and compact banner renderers
│   │   ├── cloudflare.ts       # Wrangler custom-domain deployment helper
│   │   ├── compiler.ts         # Multi-OS .sh, .ps1, and .html compiler
│   │   ├── crypto.ts           # OpenSSL-compatible AES-256-CBC + PBKDF2
│   │   ├── parser.ts           # YAML frontmatter and section parser
│   │   ├── publisher.ts        # GitHub Gist publisher, shortener, and burn
│   │   └── types.ts            # Shared TypeScript interfaces
│   ├── player/
│   │   ├── WishPlayer.tsx      # 6-tab interactive Ink recipient experience
│   │   ├── audio.ts            # Pure-TS PCM WAV music-box synthesizer & player
│   │   ├── entry.tsx           # /dev/tty-aware Ink recipient entrypoint
│   │   ├── extras.ts           # Modular feature flags, changelog, decoder & cert
│   │   ├── graphics.ts         # 24-bit half-block pixel art and Braille physics
│   │   ├── icons.ts            # 1-cell universal Unicode UI icon registry
│   │   └── palettes.ts         # Truecolor pastel and neon color palettes
│   └── ui/
│       ├── App.tsx             # Responsive Ink author studio
│       ├── Header.tsx          # Terminal dimension and countdown header
│       ├── WishWizard.tsx      # Step-by-step interactive wish creator
│       └── useTerminalSize.ts  # Live stdout resize hook
├── templates/
│   ├── bash_player.sh          # Hybrid Ink + Bash 3.2+ player
│   ├── ps_player.ps1           # Hybrid Ink + PowerShell 5.1+ player
│   └── web_player.html         # Browser card fallback
├── wishes/
│   ├── pinky_birthday.md       # Dec 1 birthday wish
│   └── templates/              # Starter wish templates
└── tests/
    └── terminal_wishes.test.ts # Vitest unit and compiler test suite
```

---

## Installation

### Prerequisites
- Node.js `>= 18.0.0` (verified on Node `v22.22.1`)
- GitHub CLI (`gh`) authenticated via `gh auth login` (for Gist publishing)
- Cloudflare `wrangler` authenticated (for custom-domain Worker deployment)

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

# Deploy to Cloudflare custom domain (routes curl, PowerShell, and browsers)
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
Runs TypeScript compilation (`tsc`), bundles the single-file Ink player (`esbuild`), and executes the Vitest suite covering OpenSSL PBKDF2 encryption interoperability, Markdown parsing, pixel-art/Braille graphics, banner rendering, and `bash -n` syntax validation on compiled players.

---

## Security & Privacy

- Compiled outputs (`build/`, `dist/`, `cloudflare/worker.js`), logs (`*.log`), and `.env` files are excluded in `.gitignore`.
- Optional passcodes use AES-256-CBC with PBKDF2 HMAC-SHA256 (10,000 iterations).
- See [SECURITY.md](SECURITY.md) for instructions on inspecting remote scripts before running `curl | bash` or `irm | iex`.

---

## License

This project is licensed under the [MIT License](LICENSE).
