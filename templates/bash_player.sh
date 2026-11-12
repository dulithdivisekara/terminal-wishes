#!/usr/bin/env bash
# ==============================================================================
# TERMINAL-WISHES: Multi-OS Animated Terminal Wish Player
# Zero-dependency pure Bash 3.2+ player for Linux & macOS (works via curl | bash)
# ==============================================================================

cleanup() {
    printf "\033[?25h\033[0m\n"
}
trap cleanup EXIT INT TERM

# --- CONFIGURATION (Injected by compiler) ---
IS_ENCRYPTED="{{IS_ENCRYPTED}}"
CIPHERTEXT="{{CIPHERTEXT}}"
PLAINTEXT_B64="{{PLAINTEXT_B64}}"
HINT="{{HINT}}"
THEME="{{THEME}}"
ANIMATION_TYPE="{{ANIMATION_TYPE}}"
TYPING_SPEED="{{TYPING_SPEED}}"
CADENCE_JITTER="{{CADENCE_JITTER}}"
SOUND_BELL="{{SOUND_BELL}}"
INTERACTIVE_BLOWOUT="{{INTERACTIVE_BLOWOUT}}"
RECIPIENT="{{RECIPIENT}}"
OCCASION="{{OCCASION}}"
TARGET_DATE="{{TARGET_DATE}}"
SENDER="{{SENDER}}"
BANNER_B64="{{BANNER_B64}}"
COMPACT_BANNER_B64="{{COMPACT_BANNER_B64}}"
FOOTER_B64="{{FOOTER_B64}}"

# --- PORTABLE HELPERS ---
decode_b64() {
    if printf '%s' "$1" | base64 --decode >/dev/null 2>&1; then
        printf '%s' "$1" | base64 --decode
    else
        printf '%s' "$1" | base64 -D
    fi
}

get_cols() {
    local c
    c=$(tput cols 2>/dev/null || echo 80)
    if ! [[ "$c" =~ ^[0-9]+$ ]] || [ "$c" -lt 20 ]; then
        c=80
    fi
    echo "$c"
}

center_line() {
    local line="$1"
    local cols
    cols=$(get_cols)
    local len=${#line}
    if [ "$len" -lt "$cols" ]; then
        local pad=$(( (cols - len) / 2 ))
        printf "%*s%s\n" "$pad" "" "$line"
    else
        printf "%s\n" "$line"
    fi
}

center_block() {
    local color="$1"
    local text="$2"
    while IFS= read -r line; do
        printf "${color}"
        center_line "$line"
        printf "${NC}"
    done <<< "$text"
}

sleep_frac() {
    local sec="$1"
    sleep "$sec" 2>/dev/null || sleep 1
}

# --- COLOR PALETTES ---
NC="\033[0m"
BOLD="\033[1m"
DIM="\033[2m"
RED="\033[1;31m"
GOLD="\033[38;5;220m"
PINK="\033[38;5;213m"
CYAN="\033[38;5;51m"
GREEN="\033[38;5;46m"
WHITE="\033[38;5;255m"

case "$THEME" in
    "celebration")
        PRIMARY="\033[38;5;213m"    # Bright Pink
        SECONDARY="\033[38;5;51m"   # Electric Cyan
        ACCENT="\033[38;5;220m"     # Warm Gold
        ;;
    "cyberpunk")
        PRIMARY="\033[38;5;51m"
        SECONDARY="\033[38;5;201m"
        ACCENT="\033[38;5;226m"
        ;;
    "matrix")
        PRIMARY="\033[38;5;46m"
        SECONDARY="\033[38;5;34m"
        ACCENT="\033[38;5;118m"
        ;;
    "amber")
        PRIMARY="\033[38;5;214m"
        SECONDARY="\033[38;5;208m"
        ACCENT="\033[38;5;220m"
        ;;
    "aurora")
        PRIMARY="\033[38;5;121m"
        SECONDARY="\033[38;5;147m"
        ACCENT="\033[38;5;219m"
        ;;
    *)
        PRIMARY="\033[38;5;255m"
        SECONDARY="\033[38;5;250m"
        ACCENT="\033[38;5;220m"
        ;;
esac

# --- STAGE 1: IT-NERD BOOT HANDSHAKE ---
printf "\033[2J\033[H\033[?25l"

HOST_OS=$(uname -s 2>/dev/null || echo "Unix")
TERM_COLS=$(get_cols)

printf "${SECONDARY}[ 0.014s ]${NC} ssh wish@terminal-wishes.local (${HOST_OS}, ${TERM_COLS} cols)\n"
sleep_frac 0.18
printf "${SECONDARY}[ 0.142s ]${NC} Verifying payload signature for ${BOLD}${PRIMARY}${RECIPIENT}${NC}...\n"
sleep_frac 0.18
if [ -n "$TARGET_DATE" ]; then
    printf "${SECONDARY}[ 0.289s ]${NC} Target release date: ${ACCENT}${TARGET_DATE}${NC} | Status: ${GREEN}200 OK${NC}\n"
else
    printf "${SECONDARY}[ 0.289s ]${NC} Occasion: ${ACCENT}${OCCASION}${NC} | Status: ${GREEN}200 OK${NC}\n"
fi
sleep_frac 0.22
printf "${PRIMARY}[ 0.420s ]${NC} Mounting celebration graphics & TTY buffer...\n\n"
sleep_frac 0.30

# --- STAGE 2: OPTIONAL PASSCODE UNLOCK ---
FINAL_MESSAGE=""
if [ "$IS_ENCRYPTED" = "true" ]; then
    printf "${ACCENT}${BOLD}[LOCKED WISH]${NC} Passcode required for ${RECIPIENT}\n"
    if [ -n "$HINT" ]; then
        printf "${DIM}Hint: ${HINT}${NC}\n"
    fi

    if [ ! -r /dev/tty ]; then
        printf "${RED}No interactive TTY available for passcode prompt.${NC}\n"
        exit 1
    fi

    ATTEMPTS=0
    UNLOCKED=0
    while [ "$ATTEMPTS" -lt 3 ]; do
        printf "\033[?25h"
        printf "${PRIMARY}Enter passcode: ${NC}"
        IFS= read -r -s PASS_INPUT </dev/tty
        printf "\n\033[?25l"

        if [ -n "$PASS_INPUT" ]; then
            DECRYPTED=$(printf '%s\n' "$CIPHERTEXT" | openssl enc -d -aes-256-cbc -pbkdf2 -pass "pass:$PASS_INPUT" -base64 -A 2>/dev/null || true)
            if [[ "$DECRYPTED" == WISH_OK$'\n'* ]]; then
                FINAL_MESSAGE="${DECRYPTED#WISH_OK$'\n'}"
                UNLOCKED=1
                printf "${GREEN}[UNLOCKED]${NC} Integrity verified.\n"
                sleep_frac 0.45
                break
            fi
        fi
        ATTEMPTS=$((ATTEMPTS + 1))
        printf "${RED}Invalid passcode (${ATTEMPTS}/3).${NC}\n"
    done

    if [ "$UNLOCKED" -ne 1 ]; then
        printf "${RED}Too many failed attempts. Exiting.${NC}\n"
        exit 1
    fi
else
    FINAL_MESSAGE=$(decode_b64 "$PLAINTEXT_B64")
fi

# --- STAGE 3: ANIMATIONS & INTERACTIVE CANDLE BLOW-OUT ---
render_cake_frame() {
    local frame="$1"
    local blown="$2"
    local cols
    cols=$(get_cols)
    local f1 f2 f3
    if [ "$blown" = "1" ]; then
        f1="   .    )    .   "
        f2="    (   .   )    "
        f3="     )  .  (     "
    else
        case "$frame" in
            0) f1="  *  ^  *  ^  *  " ;;
            1) f1="  ^  ~  ^  ~  ^  " ;;
            *) f1="  ~  *  ~  *  ~  " ;;
        esac
    fi

    printf "\033[H"
    echo ""
    if [ "$cols" -lt 60 ]; then
        if [ "$blown" = "1" ]; then
            center_block "$DIM" "  .   .   .  "
        else
            center_block "$GOLD" "$f1"
        fi
        center_block "$ACCENT" "  |   |   |  "
        center_block "$PRIMARY" " [=========] "
        center_block "$SECONDARY" " | H B D ! | "
        center_block "$PRIMARY" " [=========] "
    else
        if [ "$blown" = "1" ]; then
            center_block "$DIM" "$f1"
            center_block "$DIM" "$f2"
        else
            center_block "$GOLD" "$f1"
        fi
        center_block "$ACCENT"    "  |  |  |  |  |  "
        center_block "$PRIMARY"   " .-------------. "
        center_block "$SECONDARY" "(  *   *   *   * )"
        center_block "$PRIMARY"   "(-----------------)"
        center_block "$WHITE"     "|   H A P P Y     |"
        center_block "$ACCENT"    "|     B - D A Y   |"
        center_block "$PRIMARY"   "(=================)"
    fi
    echo ""
}

run_fireworks() {
    local cols
    cols=$(get_cols)
    local i
    for i in 1 2 3 4; do
        printf "\033[2J\033[H"
        echo ""
        if [ "$i" -eq 1 ]; then
            center_block "$ACCENT" "        .         "
            center_block "$ACCENT" "      . * .       "
            center_block "$ACCENT" "        .         "
        elif [ "$i" -eq 2 ]; then
            center_block "$PRIMARY"   "    *   .   *     "
            center_block "$SECONDARY" "  .  \\  |  /  .   "
            center_block "$GOLD"      " --  * * * *  --  "
            center_block "$SECONDARY" "  .  /  |  \\  .   "
            center_block "$PRIMARY"   "    *   .   *     "
        elif [ "$i" -eq 3 ]; then
            center_block "$SECONDARY" " *  .   *   .  *  "
            center_block "$PRIMARY"   "   \\  *   *  /    "
            center_block "$GOLD"      " *  ( 200 OK )  * "
            center_block "$PRIMARY"   "   /  *   *  \\    "
            center_block "$SECONDARY" " *  .   *   .  *  "
        else
            center_block "$GOLD"      "  +   *   +   *   "
            center_block "$PRIMARY"   "    *   +   *     "
            center_block "$SECONDARY" "  *   +   *   +   "
        fi
        sleep_frac 0.22
    done
}

if [ "$ANIMATION_TYPE" = "cake" ]; then
    printf "\033[2J\033[H"
    for f in 0 1 2 0 1 2; do
        render_cake_frame "$f" "0"
        sleep_frac 0.16
    done

    if [ "$INTERACTIVE_BLOWOUT" = "true" ] && [ -r /dev/tty ]; then
        center_block "$SECONDARY" "Press [ENTER] or [SPACE] to blow out the candles..."
        IFS= read -r -n 1 _KEY </dev/tty
        for b in 1 2; do
            render_cake_frame "$b" "1"
            sleep_frac 0.22
        done
        if [ "$SOUND_BELL" = "true" ]; then
            printf "\a"
        fi
        center_block "$ACCENT" "Wish queued! Sending payload..."
        sleep_frac 0.55
    fi
    run_fireworks
elif [ "$ANIMATION_TYPE" = "fireworks" ] || [ "$ANIMATION_TYPE" = "confetti" ]; then
    run_fireworks
fi

# --- STAGE 4: BANNER + TYPEWRITER MESSAGE + FOOTER ---
printf "\033[2J\033[H"
if [ "$SOUND_BELL" = "true" ]; then
    printf "\a"
fi

TERM_COLS=$(get_cols)
echo ""
if [ "$TERM_COLS" -lt 60 ] && [ -n "$COMPACT_BANNER_B64" ]; then
    COMPACT_BANNER=$(decode_b64 "$COMPACT_BANNER_B64")
    center_block "$PRIMARY" "$COMPACT_BANNER"
elif [ -n "$BANNER_B64" ]; then
    BANNER_TEXT=$(decode_b64 "$BANNER_B64")
    center_block "$PRIMARY" "$BANNER_TEXT"
fi

echo ""
WRAP_WIDTH=$(( TERM_COLS - 6 ))
if [ "$WRAP_WIDTH" -gt 72 ]; then WRAP_WIDTH=72; fi
if [ "$WRAP_WIDTH" -lt 24 ]; then WRAP_WIDTH=24; fi

DIVIDER=$(printf '%*s' "$WRAP_WIDTH" '' | tr ' ' '─')
printf "  ${DIM}${SECONDARY}${DIVIDER}${NC}\n\n"

# Word-wrap message cleanly
WRAPPED_MSG=$(printf '%s\n' "$FINAL_MESSAGE" | fold -s -w "$WRAP_WIDTH")

while IFS= read -r line; do
    printf "  ${WHITE}"
    for (( idx=0; idx<${#line}; idx++ )); do
        ch="${line:$idx:1}"
        printf "%s" "$ch"
        if [ "$CADENCE_JITTER" = "true" ]; then
            case "$ch" in
                "."|"!"|"?") sleep_frac 0.14 ;;
                ","|";"|":") sleep_frac 0.06 ;;
                *) sleep_frac "$TYPING_SPEED" ;;
            esac
        else
            sleep_frac "$TYPING_SPEED"
        fi
    done
    printf "${NC}\n"
done <<< "$WRAPPED_MSG"

echo ""
printf "  ${DIM}${SECONDARY}${DIVIDER}${NC}\n"

if [ -n "$FOOTER_B64" ]; then
    FOOTER_TEXT=$(decode_b64 "$FOOTER_B64")
    echo ""
    while IFS= read -r fline; do
        printf "  ${ACCENT}%s${NC}\n" "$fline"
    done <<< "$FOOTER_TEXT"
fi

echo ""
