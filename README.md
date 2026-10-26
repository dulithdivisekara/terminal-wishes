# ⚡ CipherDrop

> **Cinematic, zero-dependency terminal letters & encrypted message delivery framework.**  
> Send movie-style typewriter letters, ASCII banners, and AES-256 encrypted dispatches directly into anyone's terminal with a single pasteable command.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Linux%20%7C%20macOS%20%7C%20Windows-blue)](README.md)
[![Security](https://img.shields.io/badge/Encryption-AES--256--CBC%20%2B%20PBKDF2-brightgreen)](README.md)
[![Zero-Dependency](https://img.shields.io/badge/Recipient%20Dependencies-0-orange)](README.md)

---

## 🎬 The Vision

Remember those classic spy and hacker movies where an operative turns on their monitor, pastes a cryptic string, and a glowing green terminal executes a secure handshake before typing out a secret dispatch line by line?

**CipherDrop** brings that experience to life. It lets you write personalized, heartfelt messages, birthday wishes, and secret notes in clean markdown files on your computer, preview the exact animation locally, and compile them into self-executing one-liners that run on **any** computer without requiring the recipient to install Python, Node, or any third-party tools.

---

## 🌟 Key Features

* **Zero Recipient Dependencies:**
  * 🍎 **macOS & 🐧 Linux:** Runs via native `curl` and `bash`.
  * 🪟 **Windows:** Runs via native PowerShell (`irm ... | iex`).
* **Cinematic Visuals & Audio:**
  * Secure handshake connection animation.
  * Real-time Matrix digital rain sequence.
  * Terminal audio alert bell on dramatic beats.
  * Adaptive human-cadence typewriter effect with natural pauses at punctuation.
  * Multi-line ASCII banners (Birthday cakes, custom block lettering, ciphers).
* **The "Instagram Story" Cipher Mode:**
  * Encrypt your message with military-grade **AES-256-CBC** and **PBKDF2**.
  * Post the one-liner command publicly on your Instagram Story or group chat.
  * Random onlookers who paste it get an **"ACCESS DENIED"** self-destruct sequence.
  * Only your target friend with the secret passcode can unlock and decrypt the stream.
* **Separation of Content & Engine:**
  * Letters live in simple, editable Markdown files (`letters/*.md`).
  * Customize speed, theme (`matrix`, `cyberpunk`, `amber`, `classic`), banners, and passcodes per letter.
* **One-Click Secure Publishing:**
  * Integrates with GitHub CLI (`gh gist`) to publish encrypted scripts as unlisted, secret drops with immediate copy-paste one-liners.

---

## 🚀 Quick Start

### 1. Requirements (Author's Machine Only)
* Linux or macOS
* Python 3.8+
* `openssl` CLI (standard on Linux/macOS)
* GitHub CLI (`gh`) authenticated with `gh auth login`

*(Your friends need **zero** tools installed on their computers!)*

### 2. Available Commands

```bash
# List all your draft letters
./cli.py list

# Create a new letter draft
./cli.py new friend_birthday

# Preview the animation live in your own terminal
./cli.py preview letters/friend_birthday.md

# Compile standalone packages into dist/ (.sh and .ps1)
./cli.py build letters/friend_birthday.md

# Publish to an unlisted secret gist & get ready-to-share one-liners
./cli.py publish letters/friend_birthday.md
```

---

## ✍️ Writing a Letter (`letters/friend_birthday.md`)

Each letter is an editable Markdown file with YAML-style configuration at the top:

```markdown
---
recipient: "My Brother & Closest Friend"
theme: "matrix"             # Options: matrix, cyberpunk, amber, classic
typing_speed: 0.035         # Speed in seconds (0.02 = fast, 0.05 = slow)
cadence_jitter: true        # Realistic human pauses after commas & periods
encrypted: true             # Enable AES-256 passcode protection
passcode: "BROTHERHOOD"     # The secret key needed to unlock
hint: "What binds two brothers together?"
sound_bell: true            # Terminal alert bell
matrix_intro: true          # Matrix rain transition
---

# BANNER
HAPPY BIRTHDAY BRO

# MESSAGE
Hey my brother,

Happy Birthday! 

I wanted to take a moment today to step back and tell you something I don't say out loud often enough.

Looking back at where I started and who I am today, you played an irreplaceable part in shaping me into a better person...

# FOOTER
Transmitted from: Dulith Divisekara
[TERMINAL SECURE RELAY // MISSION COMPLETE]
```

---

## 📸 The "Instagram Story" Movie Scene Workflow

Want to drop a movie-style teaser on Instagram, Discord, or WhatsApp?

1. **Write & Encrypt:**
   In your letter file, set `encrypted: true` and define your `passcode` and `hint`.

2. **Publish:**
   ```bash
   ./cli.py publish letters/friend_birthday.md
   ```
   The CLI outputs the ready-to-paste commands:
   * **macOS / Linux:** `curl -sL https://gist.githubusercontent.com/.../raw/friend_birthday.sh | bash`
   * **Windows:** `irm https://gist.githubusercontent.com/.../raw/friend_birthday.ps1 | iex`

3. **Post on Instagram Story:**
   > **[CLASSIFIED TRANSMISSION DETECTED]**  
   > Special dispatch routed to terminal.  
   > Open your terminal and run:  
   > `curl -sL https://gist.githubusercontent.com/.../raw/friend_birthday.sh | bash`  
   > *(Windows: `irm ... | iex`)*  
   >  
   > *Hint: What binds two brothers together?*  
   > *If you know the secret key, the transmission is yours.*

4. **What Happens When Followers Try It:**
   * Anyone without the key sees:
     ```
     [●] TRANSMISSION RECEIVED: DISPATCH_ID #7749
     [●] SENDER: Dulith Divisekara
     [●] SECURITY: CLASSIFIED "EYES ONLY" (AES-256)
     [?] INTEL HINT: What binds two brothers together?
     [?] ENTER PASSPHRASE TO DECRYPT: *******
     
     [-] AUTHENTICATION FAILED.
     [-] KEY MISMATCH. PAYLOAD DESTROYED TO PREVENT BREACH.
     ```
   * When your friend enters the correct passcode:
     ```
     [✔] KEY VERIFIED. INTEGRITY CHECK 100% PASSED.
     ```
     The screen flashes into falling Matrix green rain, sounds the terminal bell, illuminates the birthday banner, and types out your personal letter!

---

## 🛡️ Architecture & Cryptography

```
+-------------------------------------------------------------+
|                     CipherDrop Engine                       |
+-------------------------------------------------------------+
                              |
       +----------------------+----------------------+
       |                                             |
[Linux / macOS]                                  [Windows]
- Standard Bash                                 - PowerShell 5.1 / 7+
- OpenSSL AES-256-CBC                           - .NET System.Security.Cryptography.Aes
- PBKDF2 HMAC-SHA256 (10,000 iter)             - PBKDF2 HMAC-SHA256 (10,000 iter)
- ANSI Escape Color Engine                      - Native Host Foreground Colors
```

1. **Key Derivation:**
   Passcodes are stretched using **PBKDF2** with **HMAC-SHA256**, 10,000 iterations, and a cryptographically random 8-byte salt.
2. **Cipher:**
   Payloads are encrypted using **AES-256 in CBC mode** with PKCS7 padding.
3. **Integrity Verification:**
   Decryption verifies an internal magic integrity token (`CIPHERDROP_OK`). Attempting decryption with an invalid passcode fails instantly without leaking data or outputting binary garbage.

---

## 🧪 Running Automated Tests

```bash
python3 -m unittest discover tests
```

---

## 📄 License

Distributed under the [MIT License](LICENSE). Built by **Dulith Divisekara**.
