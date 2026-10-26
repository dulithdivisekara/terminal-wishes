#!/usr/bin/env python3
"""
CIPHER-DROP CLI
==============================================================================
A cinematic, zero-dependency terminal letter & secret message delivery framework.
Author: Dulith Divisekara
==============================================================================
"""

import argparse
import os
import shutil
import subprocess
import sys
from src.parser import LetterParser
from src.compiler import LetterCompiler
from src.uploader import GistUploader

BANNER = r"""
  ____ _       _               ____                   
 / ___(_)_ __ | |__   ___ _ __|  _ \ _ __ ___  _ __   
| |   | | '_ \| '_ \ / _ \ '__| | | | '__/ _ \| '_ \  
| |___| | |_) | | | |  __/ |  | |_| | | | (_) | |_) | 
 \____|_| .__/|_| |_|\___|_|  |____/|_|  \___/| .__/  
        |_|                                   |_|     
   >> Classified Terminal Message Dispatcher v1.0 <<
"""

GREEN = "\033[38;5;46m"
CYAN = "\033[38;5;51m"
YELLOW = "\033[38;5;226m"
RED = "\033[38;5;196m"
DIM = "\033[2m"
BOLD = "\033[1m"
RESET = "\033[0m"


def cmd_list(args):
    """Lists available letters."""
    letters_dir = "letters"
    if not os.path.exists(letters_dir):
        print(f"{RED}Letters directory not found.{RESET}")
        return

    print(f"\n{CYAN}{BOLD}AVAILABLE DISPATCH LETTERS:{RESET}")
    print("=" * 60)
    found = False
    for root, _, files in os.walk(letters_dir):
        if "templates" in root:
            continue
        for file in files:
            if file.endswith(".md") or file.endswith(".txt"):
                found = True
                path = os.path.join(root, file)
                try:
                    parsed = LetterParser.parse(path)
                    meta = parsed.get("meta", {})
                    enc = f"{YELLOW}[ENCRYPTED]{RESET}" if meta.get("encrypted") else f"{GREEN}[OPEN]{RESET}"
                    recip = meta.get("recipient", "Unknown")
                    print(f" • {BOLD}{path:<32}{RESET} {enc}  Target: {recip}")
                except Exception:
                    print(f" • {path}")

    if not found:
        print(f"{DIM}No letters found. Create one with: ./cli.py new <name>{RESET}")
    print("=" * 60)


def cmd_new(args):
    """Creates a new letter from template."""
    name = args.name.lower().replace(" ", "_").replace(".md", "")
    target = os.path.join("letters", f"{name}.md")
    template = os.path.join("letters", "templates", "sample_letter.md")

    if os.path.exists(target):
        print(f"{RED}Error: File {target} already exists.{RESET}")
        return

    if os.path.exists(template):
        shutil.copy(template, target)
    else:
        with open(target, "w", encoding="utf-8") as f:
            f.write("""---
recipient: "Target Operative"
theme: "matrix"
typing_speed: 0.035
cadence_jitter: true
encrypted: true
passcode: "SECRET_PASS"
hint: "A shared memory or keyword"
sound_bell: true
matrix_intro: true
---

# BANNER
HAPPY BIRTHDAY BRO!

# MESSAGE
Write your secret message here.

# FOOTER
Signed with cipher: Dulith
""")

    print(f"{GREEN}{BOLD}[✔] New letter draft created:{RESET} {target}")
    print(f"{DIM}Edit this file with your message, then run: ./cli.py preview {target}{RESET}")


def cmd_preview(args):
    """Compiles and executes a live local preview of the letter."""
    file_path = args.file
    if not os.path.exists(file_path):
        print(f"{RED}Error: File '{file_path}' not found.{RESET}")
        return

    print(f"{CYAN}[*] Parsing and compiling preview for: {file_path}...{RESET}")
    parsed = LetterParser.parse(file_path)
    compiler = LetterCompiler(dist_dir="dist")
    sh_path, _ = compiler.compile(parsed, output_name=".preview_temp", override_passcode=args.passcode)

    print(f"{GREEN}[✔] Launching live terminal preview in 2 seconds... (Press Ctrl+C to abort){RESET}")
    import time
    time.sleep(1.5)
    subprocess.run(["bash", sh_path])


def cmd_build(args):
    """Compiles the letter into standalone distributable scripts."""
    file_path = args.file
    if not os.path.exists(file_path):
        print(f"{RED}Error: File '{file_path}' not found.{RESET}")
        return

    base_name = os.path.splitext(os.path.basename(file_path))[0]
    parsed = LetterParser.parse(file_path)
    compiler = LetterCompiler(dist_dir="dist")

    sh_path, ps1_path = compiler.compile(parsed, output_name=base_name, override_passcode=args.passcode)

    print(f"\n{GREEN}{BOLD}[✔] Build Successful! Standalone packages generated:{RESET}")
    print(f"  • macOS / Linux Script : {BOLD}{sh_path}{RESET}")
    print(f"  • Windows PowerShell   : {BOLD}{ps1_path}{RESET}")
    print(f"\n{DIM}Run locally: bash {sh_path}{RESET}")
    print(f"{DIM}Publish to secret gist: ./cli.py publish {file_path}{RESET}\n")


def cmd_publish(args):
    """Builds and publishes to a secret GitHub Gist with ready-to-share one-liners."""
    file_path = args.file
    if not os.path.exists(file_path):
        print(f"{RED}Error: File '{file_path}' not found.{RESET}")
        return

    if not GistUploader.is_gh_authenticated():
        print(f"{RED}Error: GitHub CLI (`gh`) is not authenticated. Run `gh auth login` first.{RESET}")
        return

    base_name = os.path.splitext(os.path.basename(file_path))[0]
    parsed = LetterParser.parse(file_path)
    compiler = LetterCompiler(dist_dir="dist")

    print(f"{CYAN}[*] Compiling zero-dependency payloads...{RESET}")
    sh_path, ps1_path = compiler.compile(parsed, output_name=base_name, override_passcode=args.passcode)

    meta = parsed.get("meta", {})
    recip = meta.get("recipient", "Operative")
    desc = f"CipherDrop Dispatch: Classified Transmission for {recip}"

    print(f"{CYAN}[*] Uploading to secure GitHub Secret Gist via `gh` CLI...{RESET}")
    result = GistUploader.publish(sh_path, ps1_path, description=desc)

    print("\n" + "=" * 70)
    print(f"{GREEN}{BOLD}✦ CIPHER-DROP: MISSION DISPATCH READY ✦{RESET}")
    print("=" * 70)
    print(f"{BOLD}Secret Gist URL:{RESET} {result['gist_url']}")
    print(f"{BOLD}Classification :{RESET} {'256-Bit Encrypted (AES-256)' if meta.get('encrypted') else 'Unencrypted (Direct Surprise)'}")
    if meta.get("encrypted"):
        passcode_used = args.passcode or meta.get("passcode")
        print(f"{YELLOW}{BOLD}Secret Passcode:{RESET} {passcode_used}")
        if meta.get("hint"):
            print(f"{DIM}Passcode Hint  : {meta.get('hint')}{RESET}")

    print("\n" + "-" * 70)
    print(f"{CYAN}{BOLD}TERMINAL ONE-LINERS (SHARE THESE WITH YOUR FRIEND):{RESET}")
    print("-" * 70)
    print(f"\n{BOLD}🍎 macOS / 🐧 Linux (Terminal):{RESET}")
    print(f"{GREEN}{result['unix_command']}{RESET}")

    print(f"\n{BOLD}🪟 Windows (PowerShell):{RESET}")
    print(f"{GREEN}{result['windows_command']}{RESET}")

    print("\n" + "-" * 70)
    print(f"{YELLOW}{BOLD}📸 INSTAGRAM STORY / SOCIAL TEASER TEMPLATE:{RESET}")
    print("-" * 70)
    teaser = f"""[CLASSIFIED TRANSMISSION]
A secret dispatch has been routed to terminal.
Run this command on your computer:

{result['unix_command']}
(Windows: {result['windows_command']})

{"If you know the secret key, the transmission is yours." if meta.get('encrypted') else "Paste and press Enter to decrypt."}
"""
    print(teaser)
    print("=" * 70 + "\n")


def main():
    parser = argparse.ArgumentParser(
        description="CipherDrop: Cinematic Terminal Letter & Secret Message Delivery Framework",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="Examples:\n"
               "  ./cli.py preview letters/friend_birthday.md\n"
               "  ./cli.py build letters/friend_birthday.md\n"
               "  ./cli.py publish letters/friend_birthday.md\n"
               "  ./cli.py new anniversary_letter\n"
               "  ./cli.py list\n"
    )
    subparsers = parser.add_subparsers(dest="command", help="Available subcommands")

    # list
    subparsers.add_parser("list", help="List all letter templates and drafts")

    # new
    p_new = subparsers.add_parser("new", help="Create a new letter draft")
    p_new.add_argument("name", help="Name of the letter file")

    # preview
    p_prev = subparsers.add_parser("preview", help="Preview letter animation locally")
    p_prev.add_argument("file", help="Path to markdown letter file")
    p_prev.add_argument("--passcode", help="Override passcode for testing", default=None)

    # build
    p_bld = subparsers.add_parser("build", help="Compile letter into standalone shell/powershell scripts")
    p_bld.add_argument("file", help="Path to markdown letter file")
    p_bld.add_argument("--passcode", help="Override passcode", default=None)

    # publish
    p_pub = subparsers.add_parser("publish", help="Publish letter to Secret Gist and get copy-paste one-liners")
    p_pub.add_argument("file", help="Path to markdown letter file")
    p_pub.add_argument("--passcode", help="Override passcode", default=None)

    args = parser.parse_args()

    if not args.command:
        print(f"{GREEN}{BANNER}{RESET}")
        parser.print_help()
        return

    if args.command == "list":
        cmd_list(args)
    elif args.command == "new":
        cmd_new(args)
    elif args.command == "preview":
        cmd_preview(args)
    elif args.command == "build":
        cmd_build(args)
    elif args.command == "publish":
        cmd_publish(args)


if __name__ == "__main__":
    main()
