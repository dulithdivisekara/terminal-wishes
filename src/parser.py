"""
Letter parser module for CipherDrop.
Parses markdown letter files with YAML frontmatter, banner, message, and footer sections.
Zero third-party dependencies.
"""

import re
from typing import Dict, Any


class LetterParser:
    """Parses .md letter templates into structured components."""

    @staticmethod
    def parse(file_path: str) -> Dict[str, Any]:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()

        metadata: Dict[str, Any] = {
            "recipient": "Friend",
            "theme": "matrix",
            "animation_type": "default",
            "typing_speed": 0.035,
            "cadence_jitter": True,
            "encrypted": False,
            "passcode": "",
            "hint": "",
            "sound_bell": True,
            "matrix_intro": True,
            "self_destruct": False,
        }

        # Check for frontmatter between --- and ---
        fm_match = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", content, re.DOTALL)
        if fm_match:
            frontmatter_raw = fm_match.group(1)
            body_raw = fm_match.group(2)

            for line in frontmatter_raw.splitlines():
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if ":" in line:
                    key, val = line.split(":", 1)
                    key = key.strip()
                    if "#" in val:
                        val = val.split("#", 1)[0]
                    val = val.strip().strip('"').strip("'")
                    if val.lower() == "true":
                        metadata[key] = True
                    elif val.lower() == "false":
                        metadata[key] = False
                    else:
                        try:
                            if "." in val:
                                metadata[key] = float(val)
                            else:
                                metadata[key] = int(val)
                        except ValueError:
                            metadata[key] = val
        else:
            body_raw = content

        # Parse sections: # BANNER, # MESSAGE, # FOOTER
        banner = ""
        message = ""
        footer = ""

        sections = re.split(r"^#\s+([A-Z_]+)\s*$", body_raw, flags=re.MULTILINE)
        if len(sections) > 1:
            # First element is preamble before the first header
            for i in range(1, len(sections), 2):
                sec_name = sections[i].strip().upper()
                sec_content = sections[i + 1].strip()
                if sec_name == "BANNER":
                    banner = sec_content
                elif sec_name == "MESSAGE":
                    message = sec_content
                elif sec_name == "FOOTER":
                    footer = sec_content
        else:
            message = body_raw.strip()

        return {
            "meta": metadata,
            "banner": banner,
            "message": message,
            "footer": footer
        }


if __name__ == "__main__":
    sample = """---
recipient: "Alex"
theme: "matrix"
typing_speed: 0.03
encrypted: true
passcode: "BRO2024"
---

# BANNER
HAPPY BIRTHDAY BRO!

# MESSAGE
Hey man, happy birthday! You are awesome.

# FOOTER
- Dulith
"""
    import tempfile
    with tempfile.NamedTemporaryFile("w+", suffix=".md") as tmp:
        tmp.write(sample)
        tmp.flush()
        parsed = LetterParser.parse(tmp.name)
        print("Parsed:", parsed)
