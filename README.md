# ⚡ CipherDrop v2.0

> **Cinematic, zero-dependency terminal letters & encrypted message delivery framework.**  
> Send movie-style typewriter letters, animated ASCII banners, and AES-256 encrypted dispatches directly into anyone's terminal with a single pasteable command.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Cost](https://img.shields.io/badge/Cost-%240.00%20(Free%20Forever)-brightgreen)](README.md)
[![Platform](https://img.shields.io/badge/Platform-Linux%20%7C%20macOS%20%7C%20Windows%20%7C%20Web-blue)](README.md)
[![Security](https://img.shields.io/badge/Encryption-AES--256--CBC%20%2B%20PBKDF2-brightgreen)](README.md)
[![Zero-Dependency](https://img.shields.io/badge/Recipient%20Dependencies-0-orange)](README.md)

---

## 💰 100% Free Lifetime Guarantee ($0.00 Cost)

As an IT undergraduate, you never have to spend a cent to host or run this project:
* **Private Codebase Hosting**: GitHub (100% Free)
* **Secret Dispatches**: GitHub Secret Gists (100% Free, unlimited bandwidth)
* **URL Shortening**: `is.gd` public gateway (100% Free, zero API keys or accounts required)
* **Client Encryption**: Local OpenSSL & Python (Open Source)
* **Mobile Web Terminal**: Static single-page HTML player (100% Free, zero server required)

---

## 🎭 Emotional Archetypes & Tone Packs

CipherDrop v2.0 introduces specialized visual, audible, and emotional cadences:

| Archetype | Theme | Animation | Visual Palette | Cadence & Atmosphere |
| :--- | :--- | :--- | :--- | :--- |
| **Friendship / Birthday** | `matrix` | Matrix Rain | Neon Matrix Green & Gold | Upbeat, celebratory, terminal bell alert |
| **Girlfriend / Romance** | `romance` | Beating Heart | Sakura Pink & Electric Violet | Gentle, affectionate, thoughtful pauses |
| **Ex-Girlfriend / Rage** | `rage` | Burning Flames | Blood Crimson Red & Fire Orange | Fast, intense, warning sirens, **10s Self-Destruct** |
| **Apology / Amends** | `apology` | Storm Rain | Slate Blue & Misty Grey | Slow, reflective, hesitant, dignified |

---

## 🌟 Key Features

* **Zero Recipient Dependencies:**
  * 🍎 **macOS & 🐧 Linux:** Runs via native `curl` and `bash`.
  * 🪟 **Windows:** Runs via native PowerShell (`irm ... | iex`).
  * 📱 **Mobile Phone (Instagram Story):** Includes a standalone retro CRT Web Terminal player (`dist/<name>.html`) so followers or friends on iPhone/Android can tap and experience the terminal in Safari/Chrome.
* **Compact Instagram One-Liners:**
  * Integrated with `is.gd` so long Gist URLs are automatically shortened into clean links:  
    `curl -sL https://is.gd/xyz | bash`
* **Burn-After-Reading & Self-Destruct:**
  * **Client-side Buffer Wipe:** Angry letters can initiate a 10-second countdown and permanently wipe the terminal screen.
  * **Remote Server Burn:** Run `./cli.py burn <gist_id>` to delete the secret drop from GitHub instantly, making all links a 404 dead end.
* **Military-Grade Encryption:**
  * AES-256-CBC with PBKDF2 (10,000 iterations). Anyone without the key sees an **"ACCESS DENIED"** sequence.

---

## 🚀 Quick Start Guide

### 1. Create a Letter Draft

```bash
# Create a romantic letter for your girlfriend (Sakura pink + beating heart)
./cli.py new love_note --type romance

# Create a dignified closure / anger letter for an ex (Blood red + flames + self-destruct)
./cli.py new closure --type rage

# Create a sincere apology letter (Slate blue + rain)
./cli.py new make_amends --type apology

# Create a birthday letter
./cli.py new friend_birthday --type birthday
```

### 2. Preview the Animation in Your Terminal

```bash
./cli.py preview letters/love_note.md
./cli.py preview letters/closure.md
```
*(Watch the exact heartbeat, flames, and typing cadence live!)*

### 3. Build Standalone Distributables

```bash
./cli.py build letters/love_note.md
```
Generates 3 zero-dependency artifacts in `dist/`:
* `dist/love_note.sh` (macOS / Linux)
* `dist/love_note.ps1` (Windows PowerShell)
* `dist/love_note.html` (Mobile Web Terminal)

### 4. Publish to Instagram Story / Private Drop

```bash
./cli.py publish letters/love_note.md
```
Prints ready-to-copy, shortened one-liners and an Instagram teaser caption!

### 5. Burn / Self-Destruct a Sent Letter

```bash
./cli.py burn <gist_id_or_url>
```
Instantly vaporizes the gist from GitHub.

---

## ✍️ Example: Ex-Girlfriend Rage & Closure Letter

```markdown
---
recipient: "To Someone Who Once Mattered"
theme: "rage"               # Blood red, flashing alerts
animation_type: "flames"    # Animated burning flames ASCII
typing_speed: 0.022         # Fast, sharp, cutting typing speed
cadence_jitter: true        # Dramatic punctuation stops
encrypted: true             # Instagram Story / Classified drop
passcode: "GOODBYE"         # The final password
hint: "The last word before it all ended"
sound_bell: true            # Emergency alert siren
self_destruct: true         # 10s countdown wipe after being read
---

# BANNER
BURNING BRIDGES

# MESSAGE
I stayed silent for a long time, but there are truths that demand to be stated plainly before the door closes forever.

You treated my loyalty, my patience, and my genuine care as if they were disposable commodities. You took everything I offered and gave back deceit, excuses, and emotional cowardice.

Here is the reality: You did not break me. You simply exposed your own limits...

Consider this my final transmission. The link is severed, the memories are purged, and you no longer occupy a single breath in my future.

Do not contact me. We are done.

# FOOTER
STATUS: ARCHIVE ZEROED. CONNECTION PERMANENTLY SEVERED.
```

---

## 🧪 Automated Testing

```bash
python3 -m unittest discover tests
```

---

## 📄 License

Distributed under the [MIT License](LICENSE). Built by **Dulith Divisekara**.
