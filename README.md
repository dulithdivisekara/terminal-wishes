<h1 align="center">terminal-wishes</h1>

<p align="center">
  Interactive Ink terminal studio for crafting, previewing, and sending multi-OS animated wishes via a single curl or PowerShell command.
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

`terminal-wishes` pairs a responsive **Ink** (React for CLIs) authoring studio with zero-dependency compiled wish players for **Linux**, **macOS**, and **Windows**. Authors compose wishes in Markdown with YAML frontmatter, preview animations live in the terminal, and publish unlisted GitHub Gists that recipients run with a single `curl` or `irm` command.

Every compiled wish adapts dynamically to the recipient's terminal width, handles piped `stdin` safely via `/dev/tty` (Bash) or `[Console]::ReadKey` (PowerShell), and supports interactive moments such as flickering ASCII cake candles with keypress blow-out, fireworks, typewriter cadence, and optional AES-256-CBC passcode protection.

---

## Architecture & Delivery Modes

| Target | Command / Entry | Dependencies | Interactive Features |
| :--- | :--- | :--- | :--- |
| **Author Studio** | `terminal-wishes` | Node.js 18+, Ink | Responsive TUI, Wish Wizard, Live Ink Preview, Gist Publish & Burn |
| **Linux & macOS** | `curl -sL <url> \| bash` | None (Node >= 18 launches embedded Ink UI; else pure Bash 3.2+) | `/dev/tty` gift unwrap, candle blow-out, multi-tab Bento card, voucher redeem |
| **Windows** | `irm <url> \| iex` | None (Node >= 18 launches embedded Ink UI; else PowerShell 5.1+) | Interactive candle blow-out, `.NET` AES-256 decryption, centered card |
| **Web Fallback** | `build/<name>.html` | Any modern browser | Standalone retro terminal view |

```mermaid
graph TD
    A[Markdown Wish File] --> B[Ink Studio / CLI]
    B --> C[WishCompiler]
    C --> D[Bash Player .sh]
    C --> E[PowerShell Player .ps1]
    C --> F[Web Player .html]
    D --> G[Secret GitHub Gist]
    E --> G
    G --> H[curl / irm Recipient Terminal]
```

---

## Project Structure

```
.
├── src/
│   ├── cli.tsx                 # CLI router & Ink entrypoint
│   ├── core/
│   │   ├── banners.ts          # 5-line Unicode block & compact banner renderers
│   │   ├── compiler.ts         # Multi-OS .sh, .ps1, and .html compiler
│   │   ├── crypto.ts           # OpenSSL-compatible AES-256-CBC + PBKDF2
│   │   ├── parser.ts           # YAML frontmatter & section parser
│   │   ├── publisher.ts        # GitHub Gist publisher, shortener & burn
│   │   └── types.ts            # Shared TypeScript interfaces
│   └── ui/
│       ├── App.tsx             # Responsive Ink studio router
│       ├── Header.tsx          # Terminal size & target date status bar
│       ├── WishWizard.tsx      # Interactive step-by-step wish creator
│       └── useTerminalSize.ts  # Live stdout resize hook
├── templates/
│   ├── bash_player.sh          # Zero-dependency Linux/macOS player
│   ├── ps_player.ps1           # Zero-dependency Windows PowerShell player
│   └── web_player.html         # Standalone HTML fallback
├── wishes/
│   ├── pinky_birthday.md       # Flagship Dec 1 best-friend birthday wish
│   └── templates/              # Starter wish templates
├── docs/
│   └── MULTI_OS.md             # Cross-platform notes & troubleshooting
└── tests/
    └── terminal_wishes.test.ts # Vitest unit & compiler test suite
```

---

## Installation

### Prerequisites
- Node.js `>= 18.0.0` (tested on Node `v22.22.1`)
- GitHub CLI (`gh`) authenticated via `gh auth login` (only required on the sender's machine for publishing)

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
Use arrow keys and `Enter` to browse wishes, run the **New Wish Wizard**, preview animations live, build multi-OS artifacts, or publish a secret Gist.

### CLI Subcommands
```bash
# List wishes
node dist/cli.js list

# Build .sh, .ps1, and .html into build/
node dist/cli.js build wishes/pinky_birthday.md

# Live terminal preview
node dist/cli.js preview wishes/pinky_birthday.md

# Publish to secret GitHub Gist and print curl / irm one-liners
node dist/cli.js publish wishes/pinky_birthday.md

# Permanently delete a published Gist
node dist/cli.js burn <gist_id_or_url>
```

---

## Verification Tests

```bash
npm run build && npm test
```
Runs TypeScript compilation (`tsc`) and the Vitest suite covering OpenSSL PBKDF2 encryption interoperability, Markdown parsing, block/compact banner rendering, and `bash -n` syntax validation on compiled players.

---

## Security & Privacy

- Compiled outputs (`build/`, `dist/`), logs (`*.log`), and `.env` files are excluded in `.gitignore`.
- Optional passcodes use AES-256-CBC with PBKDF2 HMAC-SHA256 (10,000 iterations).
- See [SECURITY.md](SECURITY.md) for instructions on inspecting raw Gist payloads before executing `curl | bash` or `irm | iex`.

---

## License

This project is licensed under the [MIT License](LICENSE).
