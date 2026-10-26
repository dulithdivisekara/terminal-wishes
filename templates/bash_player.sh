#!/usr/bin/env bash
# ==============================================================================
# CIPHER-DROP: Cinematic Terminal Letter & Secret Message Delivery Engine
# Zero-dependency, pure Bash player for Linux & macOS
# ==============================================================================

# Ensure terminal reset on exit or interrupt
cleanup() {
    printf "\033[?25h\033[0m"
    echo ""
}
trap cleanup EXIT INT TERM

# --- CONFIGURATION (Injected by compiler) ---
IS_ENCRYPTED="{{IS_ENCRYPTED}}"
CIPHERTEXT="{{CIPHERTEXT}}"
PLAINTEXT_B64="{{PLAINTEXT_B64}}"
HINT="{{HINT}}"
THEME="{{THEME}}"
ANIMATION_TYPE="{{ANIMATION_TYPE}}"
SELF_DESTRUCT="{{SELF_DESTRUCT}}"
TYPING_SPEED="{{TYPING_SPEED}}"
CADENCE_JITTER="{{CADENCE_JITTER}}"
SOUND_BELL="{{SOUND_BELL}}"
MATRIX_INTRO="{{MATRIX_INTRO}}"
BANNER_B64="{{BANNER_B64}}"
FOOTER_B64="{{FOOTER_B64}}"

# --- COLOR PALETTES (ANSI Escape Codes) ---
NC="\033[0m"
BOLD="\033[1m"
DIM="\033[2m"
RED="\033[1;31m"

case "$THEME" in
    "matrix")
        PRIMARY="\033[38;5;46m"       # Bright Matrix green
        SECONDARY="\033[38;5;34m"     # Deep phosphor green
        ACCENT="\033[38;5;118m"       # Lime glow
        BG_RAIN="\033[38;5;28m"       # Dark rain
        ;;
    "cyberpunk")
        PRIMARY="\033[38;5;51m"       # Electric Cyan
        SECONDARY="\033[38;5;201m"    # Neon Magenta
        ACCENT="\033[38;5;226m"       # Cyber Yellow
        BG_RAIN="\033[38;5;39m"
        ;;
    "amber")
        PRIMARY="\033[38;5;214m"      # 1980s Amber phosphor
        SECONDARY="\033[38;5;208m"    # Deep amber
        ACCENT="\033[38;5;220m"       # Gold
        BG_RAIN="\033[38;5;130m"
        ;;
    "romance")
        PRIMARY="\033[38;5;206m"      # Sakura Neon Pink
        SECONDARY="\033[38;5;177m"    # Electric Lavender
        ACCENT="\033[38;5;198m"       # Rose Magenta
        BG_RAIN="\033[38;5;169m"
        ;;
    "rage")
        PRIMARY="\033[38;5;196m"      # Blood Crimson Red
        SECONDARY="\033[38;5;160m"    # Dark Warning Red
        ACCENT="\033[38;5;208m"       # Flame Orange
        BG_RAIN="\033[38;5;124m"
        ;;
    "apology")
        PRIMARY="\033[38;5;68m"       # Rainstorm Slate Blue
        SECONDARY="\033[38;5;248m"    # Misty Grey
        ACCENT="\033[38;5;117m"       # Ice Blue
        BG_RAIN="\033[38;5;24m"
        ;;
    *)
        PRIMARY="\033[38;5;255m"      # Crisp Monochrome
        SECONDARY="\033[38;5;250m"
        ACCENT="\033[38;5;245m"
        BG_RAIN="\033[38;5;240m"
        ;;
esac

# --- CINEMATIC BOOT & HANDSHAKE ---
clear
printf "\033[?25l" # Hide cursor

printf "${SECONDARY}[ 0.012s ] INITIALIZING SECURE TTY BUFFER...${NC}\n"
sleep 0.2
printf "${SECONDARY}[ 0.145s ] CONNECTING TO CLASSIFIED RELAY NODE [CIPHER-DROP]...${NC}\n"
sleep 0.3
printf "${SECONDARY}[ 0.320s ] HOST ENVIRONMENT: $(uname -s 2>/dev/null || echo 'Unix') ($(uname -m 2>/dev/null || echo 'x86'))${NC}\n"
sleep 0.2
printf "${PRIMARY}[ 0.480s ] SECURE ENCLAVE ACTIVE. CIPHER PROTOCOL: AES-256-CBC${NC}\n"
sleep 0.4
echo ""

# --- AUTHENTICATION / DECRYPTION PHASE ---
FINAL_MESSAGE=""

if [[ "$IS_ENCRYPTED" == "true" ]]; then
    printf "${ACCENT}${BOLD}[!] TOP SECRET DISPATCH DETECTED: CLASSIFICATION \"EYES ONLY\"${NC}\n"
    if [[ -n "$HINT" ]]; then
        printf "${DIM}[?] INTEL HINT: ${HINT}${NC}\n"
    fi
    printf "\033[?25h" # Restore cursor for input
    printf "${PRIMARY}[?] ENTER PASSPHRASE TO DECRYPT: ${NC}"
    
    # Read password silently
    read -r -s PASS_INPUT
    echo ""
    printf "\033[?25l" # Hide cursor again

    if [[ -z "$PASS_INPUT" ]]; then
        printf "${RED}\n[-] ACCESS DENIED: Empty passcode. Aborting transmission.${NC}\n"
        exit 1
    fi

    printf "${SECONDARY}[*] COMPUTING PBKDF2 HASH DERIVATION...${NC}\n"
    sleep 0.3

    # Attempt OpenSSL decryption and check integrity token
    DECRYPTED_RAW=$(echo "$CIPHERTEXT" | openssl enc -d -aes-256-cbc -pbkdf2 -pass "pass:$PASS_INPUT" -base64 -A 2>/dev/null | tr -d '\000')
    OPENSSL_STATUS=$?

    if [[ $OPENSSL_STATUS -ne 0 || "$DECRYPTED_RAW" != CIPHERDROP_OK* ]]; then
        printf "${RED}${BOLD}\n[-] AUTHENTICATION FAILED.${NC}\n"
        printf "${RED}[-] KEY MISMATCH. PAYLOAD DESTROYED TO PREVENT BREACH.${NC}\n"
        sleep 0.8
        exit 1
    fi

    printf "${PRIMARY}${BOLD}[✔] KEY VERIFIED. INTEGRITY CHECK 100%% PASSED.${NC}\n"
    sleep 0.6
    # Strip the CIPHERDROP_OK header
    FINAL_MESSAGE="${DECRYPTED_RAW#CIPHERDROP_OK$'\n'}"
else
    FINAL_MESSAGE=$(echo "$PLAINTEXT_B64" | base64 -d 2>/dev/null)
fi

# --- CINEMATIC VISUAL TRANSITION SEQUENCE ---
if [[ "$ANIMATION_TYPE" == "heart" ]]; then
    for beat in {1..3}; do
        clear
        printf "${PRIMARY}"
        cat << "EOF_H1"
        .---. .---.
       /     V     \
       \           /
        `-.     .-'
           `---'
EOF_H1
        sleep 0.15
        clear
        printf "${ACCENT}"
        cat << "EOF_H2"
         ,d88b.d88b,
         88888888888
         `Y8888888Y'
           `Y888Y'
             `Y'
EOF_H2
        sleep 0.2
        clear
        printf "${PRIMARY}"
        cat << "EOF_H3"
       .-''''-.  .-''''-.
      /        \/        \
     |                    |
      \                  /
       `-.            .-'
          `-.      .-'
             `----'
EOF_H3
        sleep 0.3
    done
    sleep 0.2
elif [[ "$ANIMATION_TYPE" == "flames" ]]; then
    for f in {1..4}; do
        clear
        printf "${PRIMARY}"
        cat << "EOF_F1"
           (  .      )
           )           (              )
                 .  '   .   '  .  '  .
        (    , )       (.   )  (   ',    )
         .' ) ( . )    ,  ( ,     )   ( .
      ). , ( .   (  ) ( , ')  . (  ,  )   )
     (_,)___(_,)_(_,)_(_,)_(_,)_(_,)_(_,)
EOF_F1
        sleep 0.12
        clear
        printf "${ACCENT}"
        cat << "EOF_F2"
                 (  .      )
           )           (              )
        .       .  '   .   '  .  '  .
        (    , )       (.   )  (   ',    )
         .' ) ( . )    ,  ( ,     )   ( .
      ). , ( .   (  ) ( , ')  . (  ,  )   )
     (_,)_(_,)_(_,)_(_,)_(_,)_(_,)_(_,)_
EOF_F2
        sleep 0.12
    done
    sleep 0.2
elif [[ "$MATRIX_INTRO" == "true" ]]; then
    clear
    CHARS="0123456789ABCDEF!@#$%^&*+-~="
    COLUMNS=$(tput cols 2>/dev/null || echo 80)
    [[ $COLUMNS -gt 80 ]] && COLUMNS=80

    for ((r=0; r<12; r++)); do
        printf "${BG_RAIN}"
        line=""
        for ((c=0; c<COLUMNS; c++)); do
            if (( RANDOM % 3 == 0 )); then
                idx=$(( RANDOM % ${#CHARS} ))
                line+="${CHARS:$idx:1}"
            else
                line+=" "
            fi
        done
        printf "%s\n" "$line"
        sleep 0.04
    done
    sleep 0.2
fi

clear

# --- OPTIONAL AUDIO BELL ---
if [[ "$SOUND_BELL" == "true" ]]; then
    printf '\a'
fi

# --- ASCII BANNER DISPLAY ---
if [[ -n "$BANNER_B64" ]]; then
    BANNER=$(echo "$BANNER_B64" | base64 -d 2>/dev/null)
    printf "${PRIMARY}${BOLD}%s${NC}\n\n" "$BANNER"
    sleep 0.4
fi

# --- TYPEWRITER LETTER EFFECT ---
# Calculate pacing based on configuration
BASE_DELAY=${TYPING_SPEED:-0.035}
PUNCT_DELAY=$(awk "BEGIN {printf \"%.4f\", $BASE_DELAY * 7.5}")
COMMA_DELAY=$(awk "BEGIN {printf \"%.4f\", $BASE_DELAY * 4.0}")

printf "${PRIMARY}"

while IFS= read -r line || [[ -n "$line" ]]; do
    len=${#line}
    for ((i=0; i<len; i++)); do
        char="${line:i:1}"
        printf "%s" "$char"
        
        if [[ "$CADENCE_JITTER" == "true" ]]; then
            if [[ "$char" == "." || "$char" == "!" || "$char" == "?" ]]; then
                sleep "$PUNCT_DELAY"
            elif [[ "$char" == "," || "$char" == ";" || "$char" == ":" ]]; then
                sleep "$COMMA_DELAY"
            else
                sleep "$BASE_DELAY"
            fi
        else
            sleep "$BASE_DELAY"
        fi
    done
    printf "\n"
    sleep 0.15
done <<< "$FINAL_MESSAGE"

printf "${NC}\n"

# --- FOOTER / DIGITAL SIGNATURE ---
if [[ -n "$FOOTER_B64" ]]; then
    FOOTER=$(echo "$FOOTER_B64" | base64 -d 2>/dev/null)
    printf "${SECONDARY}${DIM}%s${NC}\n" "$FOOTER"
fi

printf "${ACCENT}\n[ Transmitted via CipherDrop // End of Transmission ]${NC}\n"

# --- SELF DESTRUCT SEQUENCE ---
if [[ "$SELF_DESTRUCT" == "true" ]]; then
    printf "${RED}\n"
    printf "======================================================================\n"
    printf " [!] NOTICE: THIS DISPATCH HAS BEEN MARKED TO SELF-DESTRUCT.\n"
    printf "======================================================================\n${NC}"
    
    for ((s=10; s>=1; s--)); do
        printf "${RED} [!] TERMINAL MEMORY PURGE IN: %2d SECONDS...\r${NC}" "$s"
        sleep 1
    done
    clear
    printf "${DIM}[ ARCHIVE ZEROED // PAYLOAD DESTROYED // CONNECTION TERMINATED ]${NC}\n"
    sleep 0.8
fi

printf "\033[?25h"
