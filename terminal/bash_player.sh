#!/usr/bin/env bash
# ==============================================================================
# TERMINAL-WISHES: Multi-OS Animated Terminal Wish Player
# Hybrid Runner: Launches embedded Ink (React) UI when Node >= 18 is present,
# with automatic centered rounded-box pure Bash 3.2+ fallback.
# ==============================================================================

TMP_DIR=""
TW_HANDOFF=0
cleanup() {
    if [ -n "$TMP_DIR" ] && [ -d "$TMP_DIR" ]; then
        rm -rf "$TMP_DIR"
    fi
    if [ "${TW_HANDOFF:-0}" = "1" ]; then
        return 0
    fi
    if [ -t 1 ]; then
        printf "\033[?1049l\033[?25h\033[0m\n"
    else
        printf "\033[?25h\033[0m\n"
    fi
}
trap cleanup EXIT HUP INT TERM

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
RECIPIENT_HANDLE="{{RECIPIENT_HANDLE}}"
RECIPIENT_URL="{{RECIPIENT_URL}}"
OCCASION="{{OCCASION}}"
TARGET_DATE="{{TARGET_DATE}}"
SENDER="{{SENDER}}"
SENDER_HANDLE="{{SENDER_HANDLE}}"
SENDER_URL="{{SENDER_URL}}"
GITHUB_URL="{{GITHUB_URL}}"
VERSION="{{VERSION}}"
BANNER_B64="{{BANNER_B64}}"
COMPACT_BANNER_B64="{{COMPACT_BANNER_B64}}"
FOOTER_B64="{{FOOTER_B64}}"
PAYLOAD_JSON_B64="{{PAYLOAD_JSON_B64}}"
INK_PLAYER_GZ_B64="{{INK_PLAYER_GZ_B64}}"

decode_b64() {
    if printf '%s' "$1" | base64 --decode >/dev/null 2>&1; then
        printf '%s' "$1" | base64 --decode
    elif printf '%s' "$1" | base64 -D >/dev/null 2>&1; then
        printf '%s' "$1" | base64 -D
    else
        printf '%s\n' "$1" | openssl base64 -d -A
    fi
}

sleep_frac() {
    sleep "$1" 2>/dev/null || sleep 1
}

fullscreen_terminal() {
    if [ "${TW_NO_FULLSCREEN:-0}" = "1" ] || [ ! -t 1 ] || [ "${TERM:-}" = "dumb" ]; then
        return 0
    fi
    if [ -n "${SSH_CONNECTION:-}" ] || [ -n "${SSH_TTY:-}" ] || [ -n "${SSH_CLIENT:-}" ] || \
       [ -n "${TMUX:-}" ] || [ -n "${STY:-}" ] || [ -n "${ZELLIJ:-}" ] || [ -n "${ZELLIJ_SESSION_NAME:-}" ]; then
        return 0
    fi
    printf "\033[10;1t\033[9;1t"
    local os
    os=$(uname -s)
    if [ "$os" = "Darwin" ] && [ "${TERM_PROGRAM:-}" = "Apple_Terminal" ] && command -v osascript >/dev/null 2>&1; then
        { osascript -e 'tell application "Terminal" to set zoomed of front window to true' </dev/null >/dev/null 2>&1 || true; } &
    elif [ "$os" = "Linux" ]; then
        if [ -n "${SWAYSOCK:-}" ] && command -v swaymsg >/dev/null 2>&1; then
            swaymsg fullscreen enable </dev/null >/dev/null 2>&1 || true
        elif [ -n "${HYPRLAND_INSTANCE_SIGNATURE:-}" ] && command -v hyprctl >/dev/null 2>&1; then
            local hypr_info
            hypr_info=$(hyprctl activewindow -j 2>/dev/null || true)
            if printf '%s' "$hypr_info" | grep -qE '"fullscreen"[[:space:]]*:[[:space:]]*(0|false)'; then
                hyprctl dispatch fullscreen 0 </dev/null >/dev/null 2>&1 || true
            fi
        elif [ -n "${DISPLAY:-}" ] && [ "${XDG_SESSION_TYPE:-}" != "wayland" ] && [ -z "${WAYLAND_DISPLAY:-}" ]; then
            if command -v wmctrl >/dev/null 2>&1; then
                if command -v timeout >/dev/null 2>&1; then
                    timeout 1 wmctrl -r :ACTIVE: -b add,fullscreen </dev/null >/dev/null 2>&1 || true
                else
                    { wmctrl -r :ACTIVE: -b add,fullscreen </dev/null >/dev/null 2>&1 || true; } &
                fi
            elif command -v xdotool >/dev/null 2>&1; then
                local active_id xstate
                active_id=$(xdotool getactivewindow 2>/dev/null || true)
                xstate=""
                if [ -n "$active_id" ] && command -v xprop >/dev/null 2>&1; then
                    xstate=$(xprop -id "$active_id" _NET_WM_STATE 2>/dev/null || true)
                fi
                case "$xstate" in
                    *_NET_WM_STATE_FULLSCREEN*) ;;
                    *)
                        if command -v timeout >/dev/null 2>&1; then
                            timeout 1 xdotool key --clearmodifiers F11 </dev/null >/dev/null 2>&1 || true
                        else
                            { xdotool key --clearmodifiers F11 </dev/null >/dev/null 2>&1 || true; } &
                        fi
                        ;;
                esac
            fi
        fi
    fi
    sleep_frac 0.1
}

launch_wayland_fullscreen() {
    if [ "$(uname -s)" != "Linux" ]; then return 1; fi
    if [ "${TW_NO_FULLSCREEN:-0}" = "1" ] || [ "${TW_FULLSCREEN_CHILD:-0}" = "1" ]; then return 1; fi
    if [ ! -t 1 ] || [ "${TERM:-}" = "dumb" ]; then return 1; fi
    if [ -n "${SSH_CONNECTION:-}" ] || [ -n "${SSH_TTY:-}" ] || [ -n "${SSH_CLIENT:-}" ] || \
       [ -n "${TMUX:-}" ] || [ -n "${STY:-}" ] || [ -n "${ZELLIJ:-}" ] || [ -n "${ZELLIJ_SESSION_NAME:-}" ]; then
        return 1
    fi
    if [ -n "${KITTY_WINDOW_ID:-}" ] || [ -n "${WEZTERM_EXECUTABLE:-}" ] || [ -n "${ALACRITTY_SOCKET:-}" ] || \
       [ -n "${GHOSTTY_RESOURCES_DIR:-}" ] || [ -n "${KONSOLE_VERSION:-}" ] || [ -n "${TERMINAL_EMULATOR:-}" ]; then
        return 1
    fi
    case "${TERM:-}" in foot*) return 1 ;; esac
    case "${TERM_PROGRAM:-}" in kitty|WezTerm|ghostty|Alacritty|vscode) return 1 ;; esac
    if [ -z "${NODE_BIN:-}" ] || [ -z "${TMP_DIR:-}" ] || [ ! -s "$TMP_DIR/player.mjs" ]; then return 1; fi
    if [ "${XDG_SESSION_TYPE:-}" != "wayland" ] && [ -z "${WAYLAND_DISPLAY:-}" ]; then return 1; fi

    local term_kind="" pid="$$" depth=0 line ppid comm
    while [ "$depth" -lt 10 ] && [ -n "$pid" ] && [ "$pid" -gt 1 ] 2>/dev/null; do
        line=$(ps -o ppid=,comm= -p "$pid" 2>/dev/null || true)
        [ -z "$line" ] && break
        read -r ppid comm <<EOF_PS
$line
EOF_PS
        case "$comm" in
            kitty|wezterm*|alacritty|ghostty|foot|konsole|xterm|kgx|code)
                return 1
                ;;
            ptyxis*)
                term_kind="ptyxis"
                break
                ;;
            gnome-terminal*)
                term_kind="gnome-terminal"
                break
                ;;
        esac
        if [ -z "$ppid" ] || [ "$ppid" = "$pid" ]; then
            break
        fi
        pid="$ppid"
        depth=$((depth + 1))
    done

    if [ -z "$term_kind" ] && [ -n "${VTE_VERSION:-}" ]; then
        if [ -n "${PTYXIS_VERSION:-}" ]; then
            term_kind="ptyxis"
        elif [ -n "${GNOME_TERMINAL_SCREEN:-}" ] || [ -n "${GNOME_TERMINAL_SERVICE:-}" ]; then
            term_kind="gnome-terminal"
        fi
    fi

    if [ "$term_kind" = "ptyxis" ] && command -v ptyxis >/dev/null 2>&1; then
        if ptyxis --fullscreen -- env TW_FULLSCREEN_CHILD=1 bash -c 'trap "rm -rf \"\$1\"" EXIT HUP INT TERM; if [ -t 0 ]; then "$2" "$3" "$4"; else "$2" "$3" "$4" </dev/tty; fi' _ "$TMP_DIR" "$NODE_BIN" "$TMP_DIR/player.mjs" "$TMP_DIR/payload.json" </dev/null >/dev/null 2>&1; then
            TMP_DIR=""
            TW_HANDOFF=1
            printf "Opening fullscreen celebration window...\n"
            exit 0
        fi
    elif [ "$term_kind" = "gnome-terminal" ] && command -v gnome-terminal >/dev/null 2>&1; then
        if gnome-terminal --full-screen -- env TW_FULLSCREEN_CHILD=1 bash -c 'trap "rm -rf \"\$1\"" EXIT HUP INT TERM; if [ -t 0 ]; then "$2" "$3" "$4"; else "$2" "$3" "$4" </dev/tty; fi' _ "$TMP_DIR" "$NODE_BIN" "$TMP_DIR/player.mjs" "$TMP_DIR/payload.json" </dev/null >/dev/null 2>&1; then
            TMP_DIR=""
            TW_HANDOFF=1
            printf "Opening fullscreen celebration window...\n"
            exit 0
        fi
    fi
    return 1
}

find_node18() {
    local cand ver
    if command -v node >/dev/null 2>&1; then
        cand=$(command -v node)
        ver=$("$cand" -p "parseInt(process.versions.node.split('.')[0], 10)" 2>/dev/null || echo 0)
        if [ "$ver" -ge 18 ] 2>/dev/null; then
            printf '%s' "$cand"
            return 0
        fi
    fi
    for cand in \
        "$HOME/.local/node/bin/node" \
        "/opt/homebrew/bin/node" \
        "/usr/local/bin/node" \
        "/home/linuxbrew/.linuxbrew/bin/node" \
        "$HOME/.volta/bin/node" \
        "$HOME/.nvm/versions/node/"*"/bin/node" \
        "$HOME/.fnm/node-versions/"*"/installation/bin/node" \
        "$HOME/.local/share/mise/installs/node/"*"/bin/node" \
        "$HOME/.asdf/installs/node/"*"/bin/node"
    do
        if [ -x "$cand" ]; then
            ver=$("$cand" -p "parseInt(process.versions.node.split('.')[0], 10)" 2>/dev/null || echo 0)
            if [ "$ver" -ge 18 ] 2>/dev/null; then
                printf '%s' "$cand"
                return 0
            fi
        fi
    done
    return 1
}

install_node_local() {
    local os arch node_os node_arch ver="v22.14.0" pkg_url dest="$HOME/.local/node" dl_tmp
    os=$(uname -s)
    arch=$(uname -m)
    case "$os" in
        Darwin) node_os="darwin" ;;
        Linux)  node_os="linux" ;;
        *) return 1 ;;
    esac
    case "$arch" in
        x86_64|amd64) node_arch="x64" ;;
        arm64|aarch64) node_arch="arm64" ;;
        *) return 1 ;;
    esac

    if ! command -v tar >/dev/null 2>&1 || ! command -v gzip >/dev/null 2>&1; then
        printf "  Missing tar/gzip for local runtime setup; using lightweight Bash player...\n" >&2
        return 1
    fi

    pkg_url="https://nodejs.org/dist/${ver}/node-${ver}-${node_os}-${node_arch}.tar.gz"
    dl_tmp=$(mktemp -d 2>/dev/null || mktemp -d -t 'twnode')
    printf "  Checking runtime dependencies — installing Node.js %s (%s-%s) into %s...\n" "$ver" "$node_os" "$node_arch" "$dest" >&2
    mkdir -p "$dest"

    local dl_ok=0
    if command -v curl >/dev/null 2>&1; then
        curl --connect-timeout 8 --max-time 60 -fsSL "$pkg_url" -o "$dl_tmp/node.tar.gz" 2>/dev/null && dl_ok=1 || dl_ok=0
    elif command -v wget >/dev/null 2>&1; then
        wget --timeout=12 --tries=2 -qO "$dl_tmp/node.tar.gz" "$pkg_url" 2>/dev/null && dl_ok=1 || dl_ok=0
    fi

    if [ "$dl_ok" -eq 1 ] && tar -xzf "$dl_tmp/node.tar.gz" -C "$dest" --strip-components=1 2>/dev/null && [ -x "$dest/bin/node" ]; then
        if "$dest/bin/node" -v >/dev/null 2>&1; then
            rm -rf "$dl_tmp"
            printf '%s' "$dest/bin/node"
            return 0
        fi
    fi
    rm -rf "$dl_tmp"

    if [ "$os" = "Darwin" ] && command -v brew >/dev/null 2>&1; then
        printf "  Fallback: installing Node.js via Homebrew...\n" >&2
        if HOMEBREW_NO_AUTO_UPDATE=1 brew install node </dev/null >&2; then
            find_node18 && return 0
        fi
    fi
    return 1
}

ensure_unix_deps() {
    local os
    os=$(uname -s)
    if [ "$os" = "Linux" ]; then
        if ! command -v ffplay >/dev/null 2>&1 && ! command -v mpv >/dev/null 2>&1 && ! command -v mpg123 >/dev/null 2>&1 && ! command -v cvlc >/dev/null 2>&1 && ! command -v gst-play-1.0 >/dev/null 2>&1; then
            local sudo_cmd="" mp3_installed=0
            if [ "$(id -u 2>/dev/null || echo 1)" -eq 0 ]; then
                sudo_cmd=""
            elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
                sudo_cmd="sudo -n"
            else
                sudo_cmd="__NO_SUDO__"
            fi

            if [ "$sudo_cmd" != "__NO_SUDO__" ]; then
                if command -v apt-get >/dev/null 2>&1; then
                    DEBIAN_FRONTEND=noninteractive timeout 15 $sudo_cmd apt-get install -y -qq mpg123 </dev/null >/dev/null 2>&1 && mp3_installed=1 || true
                elif command -v dnf >/dev/null 2>&1; then
                    timeout 15 $sudo_cmd dnf install -y -q mpg123 </dev/null >/dev/null 2>&1 && mp3_installed=1 || true
                elif command -v zypper >/dev/null 2>&1; then
                    timeout 15 $sudo_cmd zypper --non-interactive install -y mpg123 </dev/null >/dev/null 2>&1 && mp3_installed=1 || true
                elif command -v apk >/dev/null 2>&1; then
                    timeout 15 $sudo_cmd apk add --no-cache mpg123 </dev/null >/dev/null 2>&1 && mp3_installed=1 || true
                fi
            fi

            if [ "$mp3_installed" -eq 0 ] && ! command -v mpg123 >/dev/null 2>&1; then
                printf "  Note: install mpg123 or ffmpeg for MP3 guitar audio (or pw-play/paplay if MP3-enabled).\n" >&2
            fi
        fi
    fi
    if [ "$IS_ENCRYPTED" = "true" ] && ! command -v openssl >/dev/null 2>&1; then
        printf "  Warning: openssl not found for passcode decryption.\n" >&2
    fi
}

# --- PRIMARY PATH: LAUNCH EMBEDDED INK (REACT) UI (AUTO-SETUP DEFAULT) ---
NODE_BIN=""
if [ -n "$INK_PLAYER_GZ_B64" ] && [ -n "$PAYLOAD_JSON_B64" ]; then
    if [ "${TW_SKIP_INSTALL_PROMPT:-0}" != "1" ] && [ "${TW_AUTO_SETUP:-1}" != "0" ]; then
        ensure_unix_deps
    fi
    NODE_BIN=$(find_node18 || true)
    if [ -z "$NODE_BIN" ]; then
        if [ "${TW_SKIP_INSTALL_PROMPT:-0}" != "1" ] && [ "${TW_AUTO_SETUP:-1}" = "1" ]; then
            if [ -c /dev/tty ] || [ -t 1 ] || [ "${TW_AUTO_SETUP:-}" = "1" ]; then
                NODE_BIN=$(install_node_local || true)
            fi
        fi
    fi
fi
if [ -n "$NODE_BIN" ]; then
    TMP_DIR=$(mktemp -d 2>/dev/null || mktemp -d -t 'tw')
    decode_b64 "$PAYLOAD_JSON_B64" > "$TMP_DIR/payload.json"
    if command -v gzip >/dev/null 2>&1; then
        decode_b64 "$INK_PLAYER_GZ_B64" | gzip -dc > "$TMP_DIR/player.mjs" 2>/dev/null || true
    fi
    if [ ! -s "$TMP_DIR/player.mjs" ]; then
        "$NODE_BIN" -e "const fs=require('fs'),z=require('zlib');fs.writeFileSync(process.argv[2],z.gunzipSync(Buffer.from(process.argv[1],'base64')))" "$INK_PLAYER_GZ_B64" "$TMP_DIR/player.mjs" 2>/dev/null || true
    fi
    if [ -s "$TMP_DIR/player.mjs" ]; then
        launch_wayland_fullscreen || true
        fullscreen_terminal
        if [ -c /dev/tty ] && (: </dev/tty) 2>/dev/null; then
            "$NODE_BIN" "$TMP_DIR/player.mjs" "$TMP_DIR/payload.json" </dev/tty
            exit $?
        elif [ -t 0 ]; then
            "$NODE_BIN" "$TMP_DIR/player.mjs" "$TMP_DIR/payload.json"
            exit $?
        fi
    fi
fi

fullscreen_terminal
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

osc8_link() {
    local url="$1"
    local label="$2"
    if [ -n "$url" ]; then
        printf '\033]8;;%s\033\\%s\033]8;;\033\\' "$url" "$label"
    else
        printf '%s' "$label"
    fi
}

ESC_CH=$(printf '\033')
ESC_NC="${ESC_CH}[0m"
ESC_DIM="${ESC_CH}[2m"
ESC_GOLD="${ESC_CH}[38;5;220m"

center_vis() {
    local vis_len="$1"
    local text="$2"
    local cols pad
    cols=$(get_cols)
    if [ "$vis_len" -lt "$cols" ]; then
        pad=$(( (cols - vis_len) / 2 ))
        printf "%*s%s\n" "$pad" "" "$text"
    else
        printf "%s\n" "$text"
    fi
}

render_cake() {
    local frame="$1"
    local blown="$2"
    local frost="212"
    local body="218"
    local cream="222"
    local candle="117"
    local plate="252"
    local pri="212"
    case "$THEME" in
        "cyberpunk") frost="51";  body="201"; cream="226"; candle="226"; pri="51" ;;
        "aurora")    frost="121"; body="147"; cream="219"; candle="219"; pri="121" ;;
        "matrix")    frost="46";  body="34";  cream="118"; candle="118"; pri="46" ;;
    esac
    local c_pri="${ESC_CH}[38;5;${pri}m"
    local c_frost="${ESC_CH}[38;5;${frost}m"
    local c_body="${ESC_CH}[38;5;${body}m"
    local c_drip="${ESC_CH}[38;5;${frost};48;5;${cream}m"
    local c_sprinkle="${ESC_CH}[38;5;${body};48;5;${cream}m"
    local c_candle="${ESC_CH}[38;5;${candle}m"
    local c_plate="${ESC_CH}[38;5;${plate}m"

    printf "\033[H\n\n"
    if [ "$blown" = "1" ]; then
        center_vis 17 "${ESC_DIM}    .   )   .    ${ESC_NC}"
    else
        case "$frame" in
            0) center_vis 17 "${ESC_GOLD}    ✦   ▲   ✦    ${ESC_NC}" ;;
            1) center_vis 17 "${c_pri}    ▲   ✦   ▲    ${ESC_NC}" ;;
            *) center_vis 17 "${ESC_GOLD}    *   ▲   *    ${ESC_NC}" ;;
        esac
    fi
    center_vis 17 "${c_candle}    █   █   █    ${ESC_NC}"
    center_vis 17 "  ${c_frost}▄▄▄▄▄▄▄▄▄▄▄▄▄${ESC_NC}  "
    center_vis 17 "  ${c_drip}█▀█▄█▀█▄█▀█▄█${ESC_NC}  "
    center_vis 17 " ${c_body}███████████████${ESC_NC} "
    center_vis 17 " ${c_sprinkle}██▀██▀███▀██▀██${ESC_NC} "
    center_vis 17 "${c_plate}▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄${ESC_NC}"
    center_vis 17 " ${ESC_DIM}▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀${ESC_NC} "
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
        sleep_frac 0.55
    fi
fi

printf "\033[2J\033[H\n"

TERM_COLS=$(get_cols)
if [ "$TERM_COLS" -lt 64 ] && [ -n "$COMPACT_BANNER_B64" ]; then
    center_block "$PRIMARY" "$(decode_b64 "$COMPACT_BANNER_B64")"
elif [ -n "$BANNER_B64" ]; then
    center_block "$PRIMARY" "$(decode_b64 "$BANNER_B64")"
fi

ESC_PRI="${ESC_CH}[38;5;212m"
ESC_SEC="${ESC_CH}[38;5;117m"
ESC_ACC="${ESC_CH}[38;5;222m"
case "$THEME" in
    "cyberpunk") ESC_PRI="${ESC_CH}[38;5;51m";  ESC_SEC="${ESC_CH}[38;5;201m"; ESC_ACC="${ESC_CH}[38;5;226m" ;;
    "aurora")    ESC_PRI="${ESC_CH}[38;5;121m"; ESC_SEC="${ESC_CH}[38;5;147m"; ESC_ACC="${ESC_CH}[38;5;219m" ;;
    "matrix")    ESC_PRI="${ESC_CH}[38;5;46m";  ESC_SEC="${ESC_CH}[38;5;34m";  ESC_ACC="${ESC_CH}[38;5;118m" ;;
esac

echo ""
if [ -n "$RECIPIENT_HANDLE" ]; then
    REC_PLAIN="◇ ${RECIPIENT_HANDLE}"
    REC_RICH="${ESC_PRI}$(osc8_link "$RECIPIENT_URL" "◇ ${RECIPIENT_HANDLE}")${ESC_NC}"
    center_vis "${#REC_PLAIN}" "$REC_RICH"
fi

BOX_W=$(( TERM_COLS - 8 ))
if [ "$BOX_W" -gt 74 ]; then BOX_W=74; fi
if [ "$BOX_W" -lt 28 ]; then BOX_W=28; fi
INNER_W=$(( BOX_W - 4 ))
LEFT_PAD=$(( (TERM_COLS - BOX_W) / 2 ))
if [ "$LEFT_PAD" -lt 0 ]; then LEFT_PAD=0; fi
PAD_STR=$(printf "%*s" "$LEFT_PAD" "")
BORDER_LINE=""
_bi=0
while [ "$_bi" -lt $(( BOX_W - 2 )) ]; do
    BORDER_LINE="${BORDER_LINE}─"
    _bi=$(( _bi + 1 ))
done

print_box_line() {
    local color="$1"
    local vis_text="$2"
    local rich_text="$3"
    local pad_right=$(( INNER_W - ${#vis_text} ))
    if [ "$pad_right" -lt 0 ]; then pad_right=0; fi
    local right_spaces
    right_spaces=$(printf "%*s" "$pad_right" "")
    printf "${PAD_STR}${PRIMARY}│${NC} ${color}%s%s${NC} ${PRIMARY}│${NC}\n" "$rich_text" "$right_spaces"
}

printf "${PAD_STR}${PRIMARY}╭${BORDER_LINE}╮${NC}\n"
WRAPPED_MSG=$(printf '%s\n' "$FINAL_MESSAGE" | fold -s -w "$INNER_W")
while IFS= read -r line; do
    print_box_line "$WHITE" "$line" "$line"
done <<< "$WRAPPED_MSG"

if [ -n "$FOOTER_B64" ]; then
    FOOTER_TEXT=$(decode_b64 "$FOOTER_B64")
    printf "${PAD_STR}${PRIMARY}├${BORDER_LINE}┤${NC}\n"
    while IFS= read -r fline; do
        print_box_line "$ACCENT" "$fline" "$fline"
    done <<< "$FOOTER_TEXT"
fi
printf "${PAD_STR}${PRIMARY}╰${BORDER_LINE}╯${NC}\n"

META_PLAIN=""
META_RICH=""
if [ -n "$SENDER_HANDLE" ]; then
    META_PLAIN="◇ ${SENDER_HANDLE}"
    META_RICH="${ESC_SEC}$(osc8_link "$SENDER_URL" "◇ ${SENDER_HANDLE}")${ESC_NC}"
fi
if [ -n "$VERSION" ]; then
    if [ -n "$META_PLAIN" ]; then
        META_PLAIN="${META_PLAIN}   •   ⌘ ${VERSION}"
        META_RICH="${META_RICH}${ESC_DIM}   •   ${ESC_NC}${ESC_ACC}$(osc8_link "$GITHUB_URL" "⌘ ${VERSION}")${ESC_NC}"
    else
        META_PLAIN="⌘ ${VERSION}"
        META_RICH="${ESC_ACC}$(osc8_link "$GITHUB_URL" "⌘ ${VERSION}")${ESC_NC}"
    fi
fi
if [ -n "$META_PLAIN" ]; then
    center_vis "${#META_PLAIN}" "$META_RICH"
fi
echo ""
