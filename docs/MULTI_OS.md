# Multi-OS Compatibility Guide

`terminal-wishes` compiles every Markdown wish into three targets: `.sh`, `.ps1`, and `.html`.

## Linux & macOS (`curl -sL <url> | bash`)

- **Bash 3.2+ Support**: Avoids Bash 4+ associative arrays and GNU-only flags so macOS's default `/bin/bash` runs cleanly.
- **Portable Base64**: `decode_b64` attempts `base64 --decode` (GNU/Linux) and falls back to `base64 -D` (macOS BSD).
- **Piped `stdin` Handling**: Because `curl ... | bash` occupies `stdin`, interactive passcode prompts and the cake candle blow-out keypress explicitly read from `/dev/tty` when available.
- **Responsive Layout**: Queries `tput cols` and switches to a compact banner and 3-candle cake when terminal width is under 60 columns.

## Windows (`irm <url> | iex`)

- **Flicker-Free Rendering**: Uses ANSI cursor-home (`[char]27 + "[H"`) instead of `Clear-Host` during animation frames.
- **AES-256-CBC PBKDF2**: Uses `.NET` `Rfc2898DeriveBytes` with SHA-256 (with fallback for older .NET builds) to match Node/OpenSSL encryption.
- **Interactive Blow-Out**: Uses `[Console]::ReadKey($true)` with a safe fallback in non-interactive hosts.
