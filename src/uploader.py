"""
Uploader module for CipherDrop.
Publishes compiled payloads to secret (unlisted) GitHub Gists using the GitHub CLI (`gh`).
Generates ready-to-paste single-line execution commands for Linux, macOS, and Windows.
"""

import os
import re
import subprocess
from typing import Dict, Any
from src.shortener import URLShortener


class GistUploader:
    """Manages secure secret hosting and deletion via GitHub Gists."""

    @staticmethod
    def is_gh_authenticated() -> bool:
        """Verifies if `gh` CLI is available and authenticated."""
        try:
            res = subprocess.run(["gh", "auth", "status"], capture_output=True, text=True)
            return res.returncode == 0
        except FileNotFoundError:
            return False

    @staticmethod
    def burn(gist_id_or_url: str) -> bool:
        """
        Remotely deletes a secret Gist using GitHub CLI, instantly burning the payload.
        """
        match = re.search(r"([a-f0-9]{20,32})", gist_id_or_url)
        gist_id = match.group(1) if match else gist_id_or_url.strip()

        proc = subprocess.run(["gh", "gist", "delete", gist_id], capture_output=True, text=True)
        return proc.returncode == 0

    @staticmethod
    def publish(sh_file_path: str, ps1_file_path: str, description: str = "CipherDrop Dispatch") -> Dict[str, Any]:
        """
        Publishes the compiled shell and powershell scripts to a secret Gist.
        Returns the Gist URL and formatted cross-platform commands.
        """
        if not os.path.exists(sh_file_path) or not os.path.exists(ps1_file_path):
            raise FileNotFoundError("Target build scripts do not exist. Compile them first.")

        sh_name = os.path.basename(sh_file_path)
        ps1_name = os.path.basename(ps1_file_path)

        cmd = [
            "gh", "gist", "create",
            sh_file_path, ps1_file_path,
            "-d", description
        ]

        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode != 0:
            raise RuntimeError(f"Failed to create secret Gist: {proc.stderr}")

        gist_url = proc.stdout.strip()
        # Format: https://gist.github.com/<username>/<hash> or https://gist.github.com/<hash>
        match = re.search(r"https://gist\.github\.com/(?:([^/]+)/)?([a-f0-9]+)", gist_url)
        if not match:
            raise ValueError(f"Could not parse created Gist URL: {gist_url}")

        username = match.group(1)
        gist_id = match.group(2)

        if not username:
            # Look up username from gh api
            user_proc = subprocess.run(["gh", "api", "user", "--jq", ".login"], capture_output=True, text=True)
            username = user_proc.stdout.strip() or "anonymous"

        raw_base = f"https://gist.githubusercontent.com/{username}/{gist_id}/raw"
        sh_raw_url = f"{raw_base}/{sh_name}"
        ps1_raw_url = f"{raw_base}/{ps1_name}"

        sh_short_url = URLShortener.shorten(sh_raw_url)
        ps1_short_url = URLShortener.shorten(ps1_raw_url)

        unix_cmd = f"curl -sL {sh_short_url} | bash"
        win_cmd = f"irm {ps1_short_url} | iex"

        return {
            "gist_url": gist_url,
            "gist_id": gist_id,
            "username": username,
            "sh_url": sh_raw_url,
            "ps1_url": ps1_raw_url,
            "sh_short_url": sh_short_url,
            "ps1_short_url": ps1_short_url,
            "unix_command": unix_cmd,
            "windows_command": win_cmd
        }
