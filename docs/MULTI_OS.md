# Multi-OS Compatibility Guide

`terminal-wishes` compiles every Markdown wish into separated targets under `build/terminal/` (`.sh` and `.ps1` from `terminal/`) and `build/web/` (`.html` from `web/`). Both `.sh` and `.ps1` embed a compressed single-file `ink` (React for CLIs) player bundle (`~136 KB` gzipped) alongside zero-dependency pure-shell fallbacks.

## Hybrid Ink Delivery

- **When Node.js >= 18 is installed** on the recipient's laptop: the `.sh` or `.ps1` launcher extracts the embedded Ink bundle to a temporary directory (cleaned up automatically on exit) and launches the full centered pastel Ink React UI with 24-bit truecolor half-block pixel art (`▀`/`▄`) and 2x4 Braille sub-pixel fireworks physics, binding `/dev/tty` on Linux/macOS so keyboard shortcuts work even under `curl | bash`.
- **When Node.js is absent**: it falls back seamlessly to the centered rounded-box pure Bash 3.2+ or PowerShell 5.1+ player.

## Linux & macOS (`curl -sL <url> | bash`)

- **Bash 3.2+ Support**: Avoids Bash 4+ associative arrays and GNU-only flags so macOS's default `/bin/bash` runs cleanly.
- **Portable Base64**: `decode_b64` attempts `base64 --decode` (GNU/Linux) and falls back to `base64 -D` (macOS BSD).
- **Piped `stdin` Handling**: Because `curl ... | bash` occupies `stdin`, interactive passcode prompts and the cake candle blow-out keypress explicitly read from `/dev/tty` when available.
- **Responsive Layout**: Queries `tput cols` and switches to a compact banner and 3-candle cake when terminal width is under 60 columns.

## Windows (`irm <url> | iex`)

- **Flicker-Free Rendering**: Uses ANSI cursor-home (`[char]27 + "[H"`) instead of `Clear-Host` during animation frames.
- **AES-256-CBC PBKDF2**: Uses `.NET` `Rfc2898DeriveBytes` with SHA-256 (with fallback for older .NET builds) to match Node/OpenSSL encryption.
- **Interactive Blow-Out**: Uses `[Console]::ReadKey($true)` with a safe fallback in non-interactive hosts.
