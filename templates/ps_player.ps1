# ==============================================================================
# TERMINAL-WISHES: Multi-OS Animated Terminal Wish Player
# Zero-dependency PowerShell 5.1+ / 7+ player for Windows (works via irm | iex)
# ==============================================================================

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ESC = [char]27

$IsEncrypted = "{{IS_ENCRYPTED}}"
$Ciphertext = "{{CIPHERTEXT}}"
$PlaintextB64 = "{{PLAINTEXT_B64}}"
$Hint = "{{HINT}}"
$Theme = "{{THEME}}"
$AnimationType = "{{ANIMATION_TYPE}}"
$TypingSpeed = [double]"{{TYPING_SPEED}}"
$CadenceJitter = ("{{CADENCE_JITTER}}" -eq "true")
$SoundBell = ("{{SOUND_BELL}}" -eq "true")
$InteractiveBlowout = ("{{INTERACTIVE_BLOWOUT}}" -eq "true")
$Recipient = "{{RECIPIENT}}"
$Occasion = "{{OCCASION}}"
$TargetDate = "{{TARGET_DATE}}"
$Sender = "{{SENDER}}"
$BannerB64 = "{{BANNER_B64}}"
$CompactBannerB64 = "{{COMPACT_BANNER_B64}}"
$FooterB64 = "{{FOOTER_B64}}"

$PrimaryColor = "Magenta"
$SecondaryColor = "Cyan"
$AccentColor = "Yellow"

switch ($Theme) {
    "celebration" { $PrimaryColor = "Magenta"; $SecondaryColor = "Cyan"; $AccentColor = "Yellow" }
    "cyberpunk"   { $PrimaryColor = "Cyan"; $SecondaryColor = "Magenta"; $AccentColor = "Yellow" }
    "matrix"      { $PrimaryColor = "Green"; $SecondaryColor = "DarkGreen"; $AccentColor = "Yellow" }
    "amber"       { $PrimaryColor = "DarkYellow"; $SecondaryColor = "Yellow"; $AccentColor = "White" }
    "aurora"      { $PrimaryColor = "Green"; $SecondaryColor = "Cyan"; $AccentColor = "Magenta" }
    default       { $PrimaryColor = "White"; $SecondaryColor = "Gray"; $AccentColor = "Yellow" }
}

function Get-TermWidth {
    try {
        $w = [Console]::WindowWidth
        if ($w -ge 20) { return $w }
    } catch {}
    return 80
}

function Write-Centered([string]$Text, [string]$Color = "White") {
    $w = Get-TermWidth
    foreach ($line in ($Text -split "`r?`n")) {
        $pad = [Math]::Max(0, [Math]::Floor(($w - $line.Length) / 2))
        Write-Host ((" " * $pad) + $line) -ForegroundColor $Color
    }
}

function Decode-Base64Utf8([string]$B64) {
    if (-not $B64) { return "" }
    $bytes = [System.Convert]::FromBase64String($B64)
    return [System.Text.Encoding]::UTF8.GetString($bytes)
}

try {
    [Console]::CursorVisible = $false
    Clear-Host

    $cols = Get-TermWidth
    Write-Host "[ 0.014s ] ssh wish@terminal-wishes.local (Windows, $cols cols)" -ForegroundColor $SecondaryColor
    Start-Sleep -Milliseconds 180
    Write-Host "[ 0.142s ] Verifying payload signature for $Recipient..." -ForegroundColor $SecondaryColor
    Start-Sleep -Milliseconds 180
    if ($TargetDate) {
        Write-Host "[ 0.289s ] Target release date: $TargetDate | Status: 200 OK" -ForegroundColor Green
    } else {
        Write-Host "[ 0.289s ] Occasion: $Occasion | Status: 200 OK" -ForegroundColor Green
    }
    Start-Sleep -Milliseconds 220
    Write-Host "[ 0.420s ] Mounting celebration graphics & TTY buffer...`n" -ForegroundColor $PrimaryColor
    Start-Sleep -Milliseconds 300

    $FinalMessage = ""
    if ($IsEncrypted -eq "true") {
        Write-Host "[LOCKED WISH] Passcode required for $Recipient" -ForegroundColor $AccentColor
        if ($Hint) { Write-Host "Hint: $Hint" -ForegroundColor Gray }

        $unlocked = $false
        for ($attempt = 1; $attempt -le 3; $attempt++) {
            [Console]::CursorVisible = $true
            $passInput = Read-Host "Enter passcode"
            [Console]::CursorVisible = $false

            if ($passInput) {
                try {
                    $cipherBytes = [System.Convert]::FromBase64String($Ciphertext)
                    $salt = $cipherBytes[8..15]
                    $encryptedData = $cipherBytes[16..($cipherBytes.Length - 1)]
                    $passBytes = [System.Text.Encoding]::UTF8.GetBytes($passInput)

                    try {
                        $rfc = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($passBytes, $salt, 10000, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
                    } catch {
                        $rfc = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($passBytes, $salt, 10000)
                    }

                    $key = $rfc.GetBytes(32)
                    $iv = $rfc.GetBytes(16)
                    $aes = [System.Security.Cryptography.Aes]::Create()
                    $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
                    $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
                    $decryptor = $aes.CreateDecryptor($key, $iv)
                    $decBytes = $decryptor.TransformFinalBlock($encryptedData, 0, $encryptedData.Length)
                    $rawDec = [System.Text.Encoding]::UTF8.GetString($decBytes)

                    if ($rawDec.StartsWith("WISH_OK`n") -or $rawDec.StartsWith("WISH_OK`r`n")) {
                        $idx = $rawDec.IndexOf("`n")
                        $FinalMessage = $rawDec.Substring($idx + 1)
                        $unlocked = $true
                        Write-Host "[UNLOCKED] Integrity verified." -ForegroundColor Green
                        Start-Sleep -Milliseconds 450
                        break
                    }
                } catch {}
            }
            Write-Host "Invalid passcode ($attempt/3)." -ForegroundColor Red
        }
        if (-not $unlocked) {
            Write-Host "Too many failed attempts. Exiting." -ForegroundColor Red
            exit 1
        }
    } else {
        $FinalMessage = Decode-Base64Utf8 $PlaintextB64
    }

    function Show-CakeFrame([int]$Frame, [bool]$Blown) {
        Write-Host "$ESC[H" -NoNewline
        Write-Host ""
        $w = Get-TermWidth
        $flames = switch ($Frame) {
            0 { "  *  ^  *  ^  *  " }
            1 { "  ^  ~  ^  ~  ^  " }
            default { "  ~  *  ~  *  ~  " }
        }
        if ($w -lt 60) {
            if ($Blown) { Write-Centered "  .   .   .  " "DarkGray" }
            else { Write-Centered $flames "Yellow" }
            Write-Centered "  |   |   |  " $AccentColor
            Write-Centered " [=========] " $PrimaryColor
            Write-Centered " | H B D ! | " $SecondaryColor
            Write-Centered " [=========] " $PrimaryColor
        } else {
            if ($Blown) {
                Write-Centered "   .    )    .   " "DarkGray"
                Write-Centered "    (   .   )    " "DarkGray"
            } else {
                Write-Centered $flames "Yellow"
            }
            Write-Centered "  |  |  |  |  |  " $AccentColor
            Write-Centered " .-------------. " $PrimaryColor
            Write-Centered "(  *   *   *   * )" $SecondaryColor
            Write-Centered "(-----------------)" $PrimaryColor
            Write-Centered "|   H A P P Y     |" "White"
            Write-Centered "|     B - D A Y   |" $AccentColor
            Write-Centered "(=================)" $PrimaryColor
        }
        Write-Host ""
    }

    function Show-Fireworks {
        $frames = @(
            @("        .         ", "      . * .       ", "        .         "),
            @("    *   .   *     ", "  .  \  |  /  .   ", " --  * * * *  --  ", "  .  /  |  \  .   ", "    *   .   *     "),
            @(" *  .   *   .  *  ", "   \  *   *  /    ", " *  ( 200 OK )  * ", "   /  *   *  \    ", " *  .   *   .  *  "),
            @("  +   *   +   *   ", "    *   +   *     ", "  *   +   *   +   ")
        )
        foreach ($fr in $frames) {
            Clear-Host
            Write-Host ""
            foreach ($l in $fr) { Write-Centered $l $AccentColor }
            Start-Sleep -Milliseconds 220
        }
    }

    if ($AnimationType -eq "cake") {
        Clear-Host
        for ($i = 0; $i -lt 6; $i++) {
            Show-CakeFrame ($i % 3) $false
            Start-Sleep -Milliseconds 160
        }
        if ($InteractiveBlowout) {
            Write-Centered "Press [ENTER] or [SPACE] to blow out the candles..." $SecondaryColor
            try { $null = [Console]::ReadKey($true) } catch { Start-Sleep -Milliseconds 1200 }
            Show-CakeFrame 1 $true
            Start-Sleep -Milliseconds 250
            Show-CakeFrame 2 $true
            if ($SoundBell) { [Console]::Write("`a") }
            Write-Centered "Wish queued! Sending payload..." $AccentColor
            Start-Sleep -Milliseconds 550
        }
        Show-Fireworks
    } elseif ($AnimationType -eq "fireworks" -or $AnimationType -eq "confetti") {
        Show-Fireworks
    }

    Clear-Host
    if ($SoundBell) { [Console]::Write("`a") }
    Write-Host ""

    $w = Get-TermWidth
    if ($w -lt 60 -and $CompactBannerB64) {
        Write-Centered (Decode-Base64Utf8 $CompactBannerB64) $PrimaryColor
    } elseif ($BannerB64) {
        Write-Centered (Decode-Base64Utf8 $BannerB64) $PrimaryColor
    }

    Write-Host ""
    $wrapW = [Math]::Max(24, [Math]::Min($w - 6, 72))
    $divider = [string]::new([char]0x2500, $wrapW)
    Write-Host "  $divider`n" -ForegroundColor $SecondaryColor

    $delayMs = [int]($TypingSpeed * 1000)
    foreach ($para in ($FinalMessage -split "`r?`n")) {
        Write-Host "  " -NoNewline
        $col = 0
        foreach ($word in ($para -split " ")) {
            if ($col -gt 0 -and ($col + 1 + $word.Length) -gt $wrapW) {
                Write-Host "`n  " -NoNewline
                $col = 0
            } elseif ($col -gt 0) {
                Write-Host " " -NoNewline
                $col++
            }
            foreach ($ch in $word.ToCharArray()) {
                Write-Host $ch -NoNewline -ForegroundColor White
                if ($CadenceJitter) {
                    if ($ch -in '.', '!', '?') { Start-Sleep -Milliseconds 140 }
                    elseif ($ch -in ',', ';', ':') { Start-Sleep -Milliseconds 60 }
                    else { Start-Sleep -Milliseconds $delayMs }
                } else {
                    Start-Sleep -Milliseconds $delayMs
                }
            }
            $col += $word.Length
        }
        Write-Host ""
    }

    Write-Host "`n  $divider" -ForegroundColor $SecondaryColor
    if ($FooterB64) {
        Write-Host ""
        foreach ($fl in ((Decode-Base64Utf8 $FooterB64) -split "`r?`n")) {
            Write-Host "  $fl" -ForegroundColor $AccentColor
        }
    }
    Write-Host ""
} finally {
    [Console]::CursorVisible = $true
}
