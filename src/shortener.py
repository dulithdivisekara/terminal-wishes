"""
Zero-cost URL Shortener module for CipherDrop.
Uses is.gd free public API to generate clean, short one-liners for Instagram stories.
100% Free: No API keys, no account, no subscriptions required.
"""

import urllib.request
import urllib.parse
from typing import Optional


class URLShortener:
    """Handles URL shortening via is.gd free gateway."""

    @staticmethod
    def shorten(long_url: str, custom_slug: Optional[str] = None) -> str:
        """
        Shortens a URL using is.gd.
        Falls back to the original URL if network request fails.
        """
        try:
            base_api = "https://is.gd/create.php?format=simple&url=" + urllib.parse.quote(long_url)
            if custom_slug:
                base_api += "&shorturl=" + urllib.parse.quote(custom_slug)

            req = urllib.request.Request(
                base_api,
                headers={"User-Agent": "CipherDrop-Terminal-Client/1.0"}
            )
            with urllib.request.urlopen(req, timeout=4) as response:
                short_url = response.read().decode("utf-8").strip()
                if short_url.startswith("https://") or short_url.startswith("http://"):
                    return short_url
                return long_url
        except Exception:
            # Fallback gracefully to original long URL if offline or rate limited
            return long_url


if __name__ == "__main__":
    test_url = "https://gist.githubusercontent.com/dulithdivisekara/test/raw/letter.sh"
    print("Shortened:", URLShortener.shorten(test_url))
