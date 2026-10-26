"""
Cryptographic module for CipherDrop.
Implements OpenSSL-compatible AES-256-CBC encryption using PBKDF2 (HMAC-SHA256).
Enables seamless zero-dependency decryption across Linux/macOS (OpenSSL) and Windows (PowerShell .NET).
"""

import base64
import os
import subprocess
from typing import Tuple


class CipherDropCrypto:
    """Handles encryption and verification of secret messages."""

    @staticmethod
    def encrypt(plaintext: str, passphrase: str) -> str:
        """
        Encrypts plaintext string with AES-256-CBC using PBKDF2 (HMAC-SHA256).
        Returns base64-encoded ciphertext formatted with standard OpenSSL Salted__ header.
        """
        if not passphrase:
            raise ValueError("Passphrase cannot be empty for encryption.")

        # Use openssl cli if available, or python implementation
        try:
            proc = subprocess.Popen(
                [
                    "openssl", "enc", "-aes-256-cbc", "-pbkdf2",
                    "-pass", f"pass:{passphrase}", "-base64", "-A"
                ],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE
            )
            stdout, stderr = proc.communicate(plaintext.encode("utf-8"))
            if proc.returncode != 0:
                raise RuntimeError(f"OpenSSL encryption failed: {stderr.decode()}")
            return stdout.decode("utf-8").strip()
        except FileNotFoundError:
            raise RuntimeError("OpenSSL CLI tool is required on the host for encryption.")

    @staticmethod
    def decrypt(ciphertext_b64: str, passphrase: str) -> Tuple[bool, str]:
        """
        Attempts to decrypt the base64-encoded ciphertext with the given passphrase.
        Returns (success_bool, decrypted_text_or_error_message).
        """
        try:
            proc = subprocess.Popen(
                [
                    "openssl", "enc", "-d", "-aes-256-cbc", "-pbkdf2",
                    "-pass", f"pass:{passphrase}", "-base64", "-A"
                ],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE
            )
            stdout, stderr = proc.communicate(ciphertext_b64.strip().encode("utf-8"))
            if proc.returncode == 0:
                return True, stdout.decode("utf-8", errors="replace")
            else:
                return False, "Authentication failed. Invalid passcode."
        except Exception as e:
            return False, str(e)


if __name__ == "__main__":
    secret = "Top Secret Birthday Letter for Bro"
    pw = "hacker123"
    enc = CipherDropCrypto.encrypt(secret, pw)
    print("Ciphertext:", enc)
    ok, dec = CipherDropCrypto.decrypt(enc, pw)
    print("Decrypted:", ok, dec)
    ok_fail, _ = CipherDropCrypto.decrypt(enc, "wrongpass")
    print("Wrong pass test:", ok_fail)
