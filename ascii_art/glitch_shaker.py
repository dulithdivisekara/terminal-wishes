"""
Glitch and terminal buffer disruption generator.
Produces visual corruption and self-destruct countdowns.
"""

def get_glitch_bash() -> str:
    """Returns bash routine for glitch shaking and corrupted memory wipe."""
    return """
    printf "\\033[38;5;196m"
    for i in {1..5}; do
        printf " [!] WARNING: EMOTIONAL_BUFFER_OVERFLOW: 0x%08X\\n" "$RANDOM$RANDOM"
        sleep 0.04
    done
    sleep 0.3
"""


def get_self_destruct_bash(countdown_seconds: int = 10) -> str:
    """Returns self-destruct countdown routine that wipes the screen upon completion."""
    return f"""
    printf "\\033[1;31m\\n"
    printf "======================================================================\\n"
    printf " [!] ATTENTION: THIS DISPATCH HAS BEEN MARKED TO SELF-DESTRUCT.\\n"
    printf "======================================================================\\n\\033[0m"
    
    for ((s={countdown_seconds}; s>=1; s--)); do
        printf "\\033[38;5;196m [!] TERMINAL MEMORY PURGE IN: %2d SECONDS...\\r\\033[0m" "$s"
        sleep 1
    done
    clear
    printf "\\033[38;5;240m[ ARCHIVE ZEROED // PAYLOAD DESTROYED // CONNECTION TERMINATED ]\\033[0m\\n"
    sleep 1
"""
