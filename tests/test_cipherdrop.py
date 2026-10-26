"""
Unit tests for CipherDrop modules.
"""

import os
import subprocess
import unittest
from src.parser import LetterParser
from src.crypto import CipherDropCrypto
from src.compiler import LetterCompiler
from ascii_art.custom_banners import render_banner


class TestCipherDrop(unittest.TestCase):

    def test_crypto_roundtrip(self):
        secret = "This is a secret birthday message 🎂"
        passcode = "SuperSecretPass123"
        ciphertext = CipherDropCrypto.encrypt(secret, passcode)
        self.assertTrue(len(ciphertext) > 0)

        success, decrypted = CipherDropCrypto.decrypt(ciphertext, passcode)
        self.assertTrue(success)
        self.assertEqual(decrypted, secret)

        fail_success, _ = CipherDropCrypto.decrypt(ciphertext, "WrongPasscode")
        self.assertFalse(fail_success)

    def test_letter_parser(self):
        sample = """---
recipient: "Alex"
theme: "cyberpunk"
typing_speed: 0.04 # Cadence speed
cadence_jitter: true
encrypted: true
passcode: "ALEX2024"
hint: "College nickname"
---

# BANNER
HAPPY BDAY ALEX

# MESSAGE
Happy birthday to my brother!

# FOOTER
- Dulith
"""
        import tempfile
        with tempfile.NamedTemporaryFile("w+", suffix=".md", delete=False) as tmp:
            tmp.write(sample)
            tmp_path = tmp.name

        try:
            parsed = LetterParser.parse(tmp_path)
            meta = parsed["meta"]
            self.assertEqual(meta["recipient"], "Alex")
            self.assertEqual(meta["theme"], "cyberpunk")
            self.assertEqual(meta["typing_speed"], 0.04)
            self.assertTrue(meta["encrypted"])
            self.assertEqual(meta["passcode"], "ALEX2024")
            self.assertEqual(meta["hint"], "College nickname")
            self.assertEqual(parsed["banner"], "HAPPY BDAY ALEX")
            self.assertEqual(parsed["message"], "Happy birthday to my brother!")
            self.assertEqual(parsed["footer"], "- Dulith")
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

    def test_custom_banner(self):
        banner = render_banner("HELLO")
        lines = banner.split("\n")
        self.assertEqual(len(lines), 5)
        for line in lines:
            self.assertTrue(len(line) > 0)

    def test_compiler_output_syntax(self):
        sample_parsed = {
            "meta": {
                "recipient": "TestUser",
                "theme": "matrix",
                "typing_speed": 0.01,
                "cadence_jitter": True,
                "encrypted": False,
                "sound_bell": False,
                "matrix_intro": False
            },
            "banner": "TEST",
            "message": "Hello world test",
            "footer": "End"
        }
        compiler = LetterCompiler(dist_dir="dist")
        sh_path, ps1_path, html_path = compiler.compile(sample_parsed, output_name="unit_test_run")
        self.assertTrue(os.path.exists(sh_path))
        self.assertTrue(os.path.exists(ps1_path))
        self.assertTrue(os.path.exists(html_path))

        # Test bash syntax check
        check = subprocess.run(["bash", "-n", sh_path], capture_output=True, text=True)
        self.assertEqual(check.returncode, 0, f"Bash syntax check failed: {check.stderr}")

    def test_romance_and_rage_compile(self):
        for tpl in ["romance_girlfriend.md", "rage_ex_closure.md"]:
            path = os.path.join("letters", "templates", tpl)
            parsed = LetterParser.parse(path)
            compiler = LetterCompiler(dist_dir="dist")
            sh, ps, html = compiler.compile(parsed, output_name=f"test_{tpl.replace('.md', '')}")
            self.assertTrue(os.path.exists(sh))
            self.assertTrue(os.path.exists(ps))
            self.assertTrue(os.path.exists(html))
            check = subprocess.run(["bash", "-n", sh], capture_output=True, text=True)
            self.assertEqual(check.returncode, 0)

    def test_shortener_fallback(self):
        from src.shortener import URLShortener
        # Empty or invalid url should safely return original
        res = URLShortener.shorten("https://example.com/test")
        self.assertTrue(res.startswith("http"))


if __name__ == "__main__":
    unittest.main()
