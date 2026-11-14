# Terminal Wishes (`terminal-wishes`) — Concepts Brief

* **Author:** dulithdivisekara
* **Date:** 2026-11-13

## Overview

`terminal-wishes` is an interactive, responsive terminal studio built with TypeScript, React, and Ink (`vadimdemedes/ink`) that lets authors craft, preview, compile, and publish animated terminal wishes—delivered to recipients via a single zero-dependency `curl` (Linux/macOS) or `irm` (Windows) command. The flagship wish is a Dec 1 best-friend birthday experience for Pinky, featuring an IT-nerd boot sequence, flickering ASCII cake candles, interactive candle blow-out, confetti/fireworks, and a typewriter birthday message.

## Analysis

Goldfish multi-lens review identified three critical constraints and their resolutions:
1. **Piped `stdin` in `curl | bash`**: Reading passcodes or keypresses from `stdin` fails when piped from `curl`. Both `.sh` and `.ps1` players must explicitly read interactive input from `/dev/tty` (Bash) or `[Console]::ReadKey` (PowerShell), with timed non-TTY fallbacks.
2. **Cross-OS Portability**: macOS ships BSD `base64` (`-D` instead of `-d`) and older Bash 3.2. All Bash templates must use portable `base64` decoding and POSIX/Bash 3.2 constructs. Windows PowerShell must use ANSI cursor-home (`\e[H`) instead of `Clear-Host` to prevent frame flicker.
3. **Responsive Terminal Rendering**: Both the Ink TUI and compiled `.sh`/`.ps1` players must query live terminal dimensions (`stdout.columns`/`rows`, `tput cols`/`lines`, `[Console]::WindowWidth`), dynamically center artwork, and switch to a compact layout when width `< 60` columns.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * TypeScript + React + Ink interactive & responsive TUI (`terminal-wishes`).
  * Multi-OS zero-dependency compiled players (`.sh` for Linux/macOS, `.ps1` for Windows, `.html` web CRT fallback).
  * Interactive 4-stage birthday experience (optional passcode unlock, flickering candles + interactive blow-out, smoke-wisp wish moment, fireworks/confetti + typewriter message).
  * Flagship Dec 1 best-friend birthday wish for Pinky (`wishes/pinky_birthday.md`).
  * Additional curated templates (celebration, graduation/milestone, thank-you) + custom wish wizard in Ink.
  * GitHub repository rebrand/update to `dulithdivisekara/terminal-wishes`, minimalist `README.md`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `docs/`, and `v1.0.0` tag.
* **Out-of-Scope Non-Goals:**
  * Requiring Node.js/Ink on the recipient's laptop to run a `curl` wish.
  * Legacy `cipher-drop` "rage/ex" self-destruct tropes in the primary UX.

## Alternatives Weighed

* **Pure Ink for Recipient (`npx terminal-wishes play <url>`)**: Rejected as primary delivery because it fails if the recipient lacks Node.js or wants a pure `curl` one-liner.
* **Separate React-only animation engine in Ink vs. compiled players**: Rejected to avoid preview/runtime drift; Ink provides a responsive UI studio and spawns the compiled player (or renders synchronized ANSI frames) for true-to-life preview.

## Key Decisions & Staging for Next Steps

* Build `terminal-wishes` in TypeScript + Ink v5 + React 18 (Node 22).
* Archive/remove legacy Python `cipher-drop` files once TypeScript + Ink parity and tests are green.
* Verify all compiled `.sh` players with `bash -n` and live execution, and `.ps1` syntax/structure via unit tests.
