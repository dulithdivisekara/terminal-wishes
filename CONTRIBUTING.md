# Contributing to `terminal-wishes`

Contributions, new wish templates, and cross-platform player improvements are welcome.

## Development Workflow

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/dulithdivisekara/terminal-wishes.git
   cd terminal-wishes
   npm install
   ```
2. Run the TypeScript compiler and test suite:
   ```bash
   npm run build
   npm test
   ```
3. Verify any changes to `terminal/bash_player.sh` with `bash -n` after compiling a sample wish:
   ```bash
   node dist/cli.js build wishes/sample_birthday.md
   bash -n build/terminal/sample_birthday.sh
   ```

## Guidelines

- Keep `terminal/bash_player.sh` compatible with Bash 3.2+ (macOS default) and POSIX utilities.
- Keep `terminal/ps_player.ps1` compatible with Windows PowerShell 5.1+ and PowerShell 7+.
- Never introduce external runtime dependencies into compiled `.sh` or `.ps1` players.
- Add or update Vitest coverage in `tests/` for any core parser, crypto, or compiler changes.
