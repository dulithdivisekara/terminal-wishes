"""
Compiler module for CipherDrop.
Compiles parsed markdown letters into self-contained, zero-dependency Bash and PowerShell scripts.
"""

import base64
import os
from typing import Dict, Any, Tuple
from ascii_art.custom_banners import render_banner
from src.crypto import CipherDropCrypto


class LetterCompiler:
    """Compiles letter specs into standalone distributable terminal players."""

    def __init__(self, templates_dir: str = "templates", ascii_dir: str = "ascii_art", dist_dir: str = "dist"):
        self.templates_dir = templates_dir
        self.ascii_dir = ascii_dir
        self.dist_dir = dist_dir
        os.makedirs(dist_dir, exist_ok=True)

    def compile(self, parsed: Dict[str, Any], output_name: str, override_passcode: str = None) -> Tuple[str, str]:
        """
        Compiles the letter into (sh_path, ps1_path).
        """
        meta = parsed.get("meta", {})
        banner_raw = parsed.get("banner", "")
        message_raw = parsed.get("message", "")
        footer_raw = parsed.get("footer", "")

        is_encrypted = meta.get("encrypted", False)
        passcode = override_passcode or meta.get("passcode", "")
        hint = meta.get("hint", "")

        if is_encrypted and not passcode:
            raise ValueError("Encryption is enabled but no passcode was provided in letter frontmatter or CLI arguments.")

        # Process Banner: if banner has no newlines and is short, render it with block font!
        final_banner = banner_raw
        if banner_raw and "\n" not in banner_raw and len(banner_raw) <= 25:
            cake_path = os.path.join(self.ascii_dir, "birthday_cake.txt")
            cake_art = ""
            if os.path.exists(cake_path):
                with open(cake_path, "r", encoding="utf-8") as f:
                    cake_art = f.read() + "\n\n"
            final_banner = cake_art + render_banner(banner_raw)

        # Base64 encode assets for clean embedding
        banner_b64 = base64.b64encode(final_banner.encode("utf-8")).decode("utf-8") if final_banner else ""
        footer_b64 = base64.b64encode(footer_raw.encode("utf-8")).decode("utf-8") if footer_raw else ""

        ciphertext = ""
        plaintext_b64 = ""

        if is_encrypted:
            # Prepend integrity token so decryption can definitively verify key correctness
            payload_to_encrypt = f"CIPHERDROP_OK\n{message_raw}"
            ciphertext = CipherDropCrypto.encrypt(payload_to_encrypt, passcode)
        else:
            plaintext_b64 = base64.b64encode(message_raw.encode("utf-8")).decode("utf-8")

        replacements = {
            "{{IS_ENCRYPTED}}": "true" if is_encrypted else "false",
            "{{CIPHERTEXT}}": ciphertext,
            "{{PLAINTEXT_B64}}": plaintext_b64,
            "{{HINT}}": hint,
            "{{THEME}}": meta.get("theme", "matrix"),
            "{{TYPING_SPEED}}": str(meta.get("typing_speed", 0.035)),
            "{{CADENCE_JITTER}}": "true" if meta.get("cadence_jitter", True) else "false",
            "{{SOUND_BELL}}": "true" if meta.get("sound_bell", True) else "false",
            "{{MATRIX_INTRO}}": "true" if meta.get("matrix_intro", True) else "false",
            "{{BANNER_B64}}": banner_b64,
            "{{FOOTER_B64}}": footer_b64,
        }

        # 1. Compile Bash Player
        bash_tpl_path = os.path.join(self.templates_dir, "bash_player.sh")
        with open(bash_tpl_path, "r", encoding="utf-8") as f:
            bash_code = f.read()

        for key, val in replacements.items():
            bash_code = bash_code.replace(key, val)

        sh_out_path = os.path.join(self.dist_dir, f"{output_name}.sh")
        with open(sh_out_path, "w", encoding="utf-8") as f:
            f.write(bash_code)
        os.chmod(sh_out_path, 0o755)

        # 2. Compile PowerShell Player
        ps_tpl_path = os.path.join(self.templates_dir, "ps_player.ps1")
        with open(ps_tpl_path, "r", encoding="utf-8") as f:
            ps_code = f.read()

        for key, val in replacements.items():
            ps_code = ps_code.replace(key, val)

        ps_out_path = os.path.join(self.dist_dir, f"{output_name}.ps1")
        with open(ps_out_path, "w", encoding="utf-8") as f:
            f.write(ps_code)

        return sh_out_path, ps_out_path
