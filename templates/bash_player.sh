#!/usr/bin/env bash
# ==============================================================================
# TERMINAL-WISHES: Multi-OS Animated Terminal Wish Player
# Hybrid Runner: Launches embedded Ink (React) UI when Node >= 18 is present,
# with automatic centered rounded-box pure Bash 3.2+ fallback.
# ==============================================================================

TMP_DIR=""
cleanup() {
    if [ -n "$TMP_DIR" ] && [ -d "$TMP_DIR" ]; then
        rm -rf "$TMP_DIR"
    fi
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
PAYLOAD_JSON_B64="{{PAYLOAD_JSON_B64}}"
INK_PLAYER_GZ_B64="{{INK_PLAYER_GZ_B64}}"

decode_b64() {
    if printf '%s' "$1" | base64 --decode >/dev/null 2>&1; then
        printf '%s' "$1" | base64 --decode
    else
        printf '%s' "$1" | base64 -D
    fi
}

# --- PRIMARY PATH: LAUNCH EMBEDDED INK (REACT) UI IF NODE >= 18 IS AVAILABLE ---
if [ -n "$INK_PLAYER_GZ_B64" ] && [ -n "$PAYLOAD_JSON_B64" ] && command -v node >/dev/null 2>&1; then
    NODE_MAJOR=$(node -p "parseInt(process.versions.node.split('.')[0], 10)" 2>/dev/null || echo 0)
    if [ "$NODE_MAJOR" -ge 18 ] 2>/dev/null; then
        TMP_DIR=$(mktemp -d 2>/dev/null || mktemp -d -t 'tw')
        decode_b64 "$PAYLOAD_JSON_B64" > "$TMP_DIR/payload.json"
        if command -v gzip >/dev/null 2>&1; then
            decode_b64 "$INK_PLAYER_GZ_B64" | gzip -dc > "$TMP_DIR/player.mjs" 2>/dev/null || true
        fi
        if [ ! -s "$TMP_DIR/player.mjs" ]; then
            node -e "const fs=require('fs'),z=require('zlib');fs.writeFileSync(process.argv[2],z.gunzipSync(Buffer.from(process.argv[1],'base64')))" "$INK_PLAYER_GZ_B64" "$TMP_DIR/player.mjs" 2>/dev/null || true
        fi
        if [ -s "$TMP_DIR/player.mjs" ]; then
            node "$TMP_DIR/player.mjs" "$TMP_DIR/payload.json"
            exit $?
        fi
    fi
fi

# --- FALLBACK PATH: CENTERED ROUNDED-CARD PURE BASH 3.2+ PLAYER ---
get_cols() {
    local c
    c=$(tput cols 2>/dev/null || echo 80)
    if ! [[ "$c" =~ ^[0-9]+$ ]] || [ "$c" -lt 24 ]; then c=80; fi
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
    sleep "$1" 2>/dev/null || sleep 1
}

NC="\033[0m"
BOLD="\033[1m"
DIM="\033[2m"
RED="\033[1;31m"
GOLD="\033[38;5;220m"
GREEN="\033[38;5;46m"
WHITE="\033[38;5;255m"

case "$THEME" in
    "celebration")
        PRIMARY="\033[38;5;212m"    # Sakura Pink
        SECONDARY="\033[38;5;117m"  # Sky Blue
        ACCENT="\033[38;5;222m"     # Warm Gold
        ;;
    "cyberpunk")
        PRIMARY="\033[38;5;51m"
        SECONDARY="\033[38;5;201m"
        ACCENT="\033[38;5;226m"
        ;;
    "aurora")
        PRIMARY="\033[38;5;121m"
        SECONDARY="\033[38;5;147m"
        ACCENT="\033[38;5;219m"
        ;;
    "matrix")
        PRIMARY="\033[38;5;46m"
        SECONDARY="\033[38;5;34m"
        ACCENT="\033[38;5;118m"
        ;;
    *)
        PRIMARY="\033[38;5;212m"
        SECONDARY="\033[38;5;117m"
        ACCENT="\033[38;5;222m"
        ;;
esac

printf "\033[2J\033[H\033[?25l"
TERM_COLS=$(get_cols)
echo ""
center_block "$SECONDARY" "terminal-wishes // connecting to ${RECIPIENT}..."
sleep_frac 0.35

FINAL_MESSAGE=""
if [ "$IS_ENCRYPTED" = "true" ]; then
    center_block "$ACCENT" "[LOCKED WISH] Passcode required"
    if [ -n "$HINT" ]; then center_block "$DIM" "Hint: ${HINT}"; fi
    if [ ! -r /dev/tty ]; then exit 1; fi
    ATTEMPTS=0
    UNLOCKED=0
    while [ "$ATTEMPTS" -lt 3 ]; do
        printf "\033[?25h"
        printf "%*s${PRIMARY}Enter passcode: ${NC}" $(( (TERM_COLS - 24) / 2 )) ""
        IFS= read -r -s PASS_INPUT </dev/tty
        printf "\n\033[?25l"
        if [ -n "$PASS_INPUT" ]; then
            DECRYPTED=$(printf '%s\n' "$CIPHERTEXT" | openssl enc -d -aes-256-cbc -pbkdf2 -pass "pass:$PASS_INPUT" -base64 -A 2>/dev/null || true)
            if [[ "$DECRYPTED" == WISH_OK$'\n'* ]]; then
                FINAL_MESSAGE="${DECRYPTED#WISH_OK$'\n'}"
                UNLOCKED=1
                break
            fi
        fi
        ATTEMPTS=$((ATTEMPTS + 1))
        center_block "$RED" "Invalid passcode (${ATTEMPTS}/3)"
    done
    if [ "$UNLOCKED" -ne 1 ]; then exit 1; fi
else
    FINAL_MESSAGE=$(decode_b64 "$PLAINTEXT_B64")
fi

render_cake() {
    local frame="$1"
    local blown="$2"
    printf "\033[H\n\n"
    if [ "$blown" = "1" ]; then
        center_block "$DIM" "   .    )    .   "
        center_block "$DIM" "    (   .   )    "
    else
        case "$frame" in
            0) center_block "$GOLD" "  *  ^  *  ^  *  " ;;
            1) center_block "$PRIMARY" "  ^  ~  ^  ~  ^  " ;;
            *) center_block "$GOLD" "  ~  *  ~  *  ~  " ;;
        esac
    fi
    center_block "$ACCENT"    "  |  |  |  |  |  "
    center_block "$PRIMARY"   "╭───────────────╮"
    center_block "$SECONDARY" "│ ˚  *  ˚  *  ˚ │"
    center_block "$PRIMARY"   "├───────────────┤"
    center_block "$WHITE"     "│  H A P P Y    │"
    center_block "$ACCENT"    "│    B - D A Y  │"
    center_block "$PRIMARY"   "╰───────────────╯"
    echo ""
}

if [ "$ANIMATION_TYPE" = "cake" ]; then
    printf "\033[2J\033[H"
    for f in 0 1 2 0 1 2; do
        render_cake "$f" "0"
        sleep_frac 0.16
    done
    if [ "$INTERACTIVE_BLOWOUT" = "true" ] && [ -r /dev/tty ]; then
        center_block "$SECONDARY" "Make a wish & press [ENTER] or [SPACE] to blow out the candles!"
        IFS= read -r -n 1 _KEY </dev/tty
        render_cake 1 "1"
        if [ "$SOUND_BELL" = "true" ]; then printf "\a"; fi
        sleep_frac 0.55
    fi
fi

printf "\033[2J\033[H\n"
if [ "$SOUND_BELL" = "true" ]; then printf "\a"; fi

TERM_COLS=$(get_cols)
if [ "$TERM_COLS" -lt 64 ] && [ -n "$COMPACT_BANNER_B64" ]; then
    center_block "$PRIMARY" "$(decode_b64 "$COMPACT_BANNER_B64")"
elif [ -n "$BANNER_B64" ]; then
    center_block "$PRIMARY" "$(decode_b64 "$BANNER_B64")"
fi

echo ""
BOX_W=$(( TERM_COLS - 8 ))
if [ "$BOX_W" -gt 74 ]; then BOX_W=74; fi
if [ "$BOX_W" -lt 28 ]; then BOX_W=28; fi
INNER_W=$(( BOX_W - 4 ))
LEFT_PAD=$(( (TERM_COLS - BOX_W) / 2 ))
if [ "$LEFT_PAD" -lt 0 ]; then LEFT_PAD=0; fi
PAD_STR=$(printf "%*s" "$LEFT_PAD" "")
BORDER_LINE=$(printf '%*s' $(( BOX_W - 2 )) '' | tr ' ' '─')

printf "${PAD_STR}${PRIMARY}╭${BORDER_LINE}╮${NC}\n"
WRAPPED_MSG=$(printf '%s\n' "$FINAL_MESSAGE" | fold -s -w "$INNER_W")
while IFS= read -r line; do
    printf "${PAD_STR}${PRIMARY}│${NC} ${WHITE}%-${INNER_W}s${NC} ${PRIMARY}│${NC}\n" "$line"
done <<< "$WRAPPED_MSG"

if [ -n "$FOOTER_B64" ]; then
    FOOTER_TEXT=$(decode_b64 "$FOOTER_B64")
    printf "${PAD_STR}${PRIMARY}├${BORDER_LINE}┤${NC}\n"
    while IFS= read -r fline; do
        printf "${PAD_STR}${PRIMARY}│${NC} ${ACCENT}%-${INNER_W}s${NC} ${PRIMARY}│${NC}\n" "$fline"
    done <<< "$FOOTER_TEXT"
fi
printf "${PAD_STR}${PRIMARY}╰${BORDER_LINE}╯${NC}\n\n"
