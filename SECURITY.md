# Security Policy

## Trust Model for `curl | bash` and `irm | iex`

`terminal-wishes` delivers compiled scripts via unlisted GitHub Gists so recipients can view animated wishes with zero dependencies. Because piping remote scripts directly into a shell carries inherent trust considerations:

1. **Inspect Before Running**: Recipients can inspect any wish payload before executing it:
   - **Linux / macOS**:
     ```bash
     curl -sL <raw_or_short_url> | less
     ```
   - **Windows PowerShell**:
     ```powershell
     irm <raw_or_short_url>
     ```
2. **Direct Raw URLs**: `terminal-wishes publish` prints both shortened (`is.gd`) and direct `gist.githubusercontent.com/.../raw/...` URLs so recipients can verify the exact GitHub Gist host.
3. **Passcode Encryption**: Wishes with `encrypted: true` use OpenSSL-compatible AES-256-CBC with PBKDF2 (HMAC-SHA256, 10,000 iterations). Never commit personal passcodes in public repositories.

## Reporting a Vulnerability

If you discover a security issue in the compiler, crypto module, or player templates, please open a private security advisory on GitHub or contact the repository maintainer directly.
