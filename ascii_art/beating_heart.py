"""
Multi-frame animated beating heart in pure ANSI terminal escape codes.
Used for Girlfriend / Romance letters.
"""

HEART_FRAMES = [
    # Frame 1: Small
    r"""
        .---. .---.
       /     V     \
       \           /
        `-.     .-'
           `---'
""",
    # Frame 2: Medium
    r"""
         ,d88b.d88b,
         88888888888
         `Y8888888Y'
           `Y888Y'
             `Y'
""",
    # Frame 3: Big Pulse
    r"""
       .-''''-.  .-''''-.
      /        \/        \
     |                    |
      \                  /
       `-.            .-'
          `-.      .-'
             `----'
"""
]


def get_heart_animation_bash(color_code: str = r"\033[38;5;206m") -> str:
    """Generates a self-contained bash loop that renders a beating heart 3 times."""
    return f"""
    for beat in {{1..3}}; do
        clear
        printf "{color_code}"
        cat << "EOF_H1"
        .---. .---.
       /     V     \\
       \\           /
        \`-.     .-'
           \`---'
EOF_H1
        sleep 0.15
        clear
        printf "\\033[38;5;198m"
        cat << "EOF_H2"
         ,d88b.d88b,
         88888888888
         \`Y8888888Y'
           \`Y888Y'
             \`Y'
EOF_H2
        sleep 0.2
        clear
        printf "\\033[38;5;197m"
        cat << "EOF_H3"
       .-''''-.  .-''''-.
      /        \\/        \\
     |                    |
      \\                  /
       \`-.            .-'
          \`-.      .-'
             \`----'
EOF_H3
        sleep 0.3
    done
    sleep 0.2
"""


if __name__ == "__main__":
    for i, frame in enumerate(HEART_FRAMES):
        print(f"--- Frame {i+1} ---")
        print(frame)
