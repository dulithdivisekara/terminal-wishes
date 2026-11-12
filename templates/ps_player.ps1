# ==============================================================================
# TERMINAL-WISHES: Multi-OS Animated Terminal Wish Player
# Hybrid Runner: Launches embedded Ink (React) UI when Node >= 18 is present,
# with automatic centered rounded-box pure PowerShell fallback.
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
$PayloadJsonB64 = "{{PAYLOAD_JSON_B64}}"
$InkPlayerGzB64 = "{{INK_PLAYER_GZ_B64}}"

# --- PRIMARY PATH: LAUNCH EMBEDDED INK (REACT) UI IF NODE >= 18 IS AVAILABLE ---
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd -and $InkPlayerGzB64 -and $PayloadJsonB64) {
    try {
        $verOut = (& node -p "parseInt(process.versions.node.split('.')[0], 10)" 2>$null)
        if ([int]$verOut -ge 18) {
            $tmpDir = Join-Path $env:TEMP ("tw-" + [System.Guid]::NewGuid().ToString("N").Substring(0, 8))
            New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null
            try {
                $payloadPath = Join-Path $tmpDir "payload.json"
                $playerPath = Join-Path $tmpDir "player.mjs"

                [System.IO.File]::WriteAllBytes($payloadPath, [System.Convert]::FromBase64String($PayloadJsonB64))

                $gzBytes = [System.Convert]::FromBase64String($InkPlayerGzB64)
                $inStream = New-Object System.IO.MemoryStream(, $gzBytes)
                $gzip = New-Object System.IO.Compression.GzipStream($inStream, [System.IO.Compression.CompressionMode]::Decompress)
                $outStream = [System.IO.File]::Create($playerPath)
                $gzip.CopyTo($outStream)
                $outStream.Close()
                $gzip.Close()
                $inStream.Close()

                & node $playerPath $payloadPath
                exit $LASTEXITCODE
            } finally {
                Remove-Item -Path $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {}
}

# --- FALLBACK PATH: CENTERED ROUNDED-CARD PURE POWERSHELL PLAYER ---
$PrimaryColor = "Magenta"
$SecondaryColor = "Cyan"
$AccentColor = "Yellow"

switch ($Theme) {
    "celebration" { $PrimaryColor = "Magenta"; $SecondaryColor = "Cyan"; $AccentColor = "Yellow" }
    "cyberpunk"   { $PrimaryColor = "Cyan"; $SecondaryColor = "Magenta"; $AccentColor = "Yellow" }
    "matrix"      { $PrimaryColor = "Green"; $SecondaryColor = "DarkGreen"; $AccentColor = "Yellow" }
    "aurora"      { $PrimaryColor = "Green"; $SecondaryColor = "Cyan"; $AccentColor = "Magenta" }
    default       { $PrimaryColor = "Magenta"; $SecondaryColor = "Cyan"; $AccentColor = "Yellow" }
}

function Get-TermWidth {
    try {
        $w = [Console]::WindowWidth
        if ($w -ge 24) { return $w }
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
    return [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($B64))
}

try {
    [Console]::CursorVisible = $false
    Clear-Host

    $FinalMessage = ""
    if ($IsEncrypted -eq "true") {
        Write-Centered "[LOCKED WISH] Passcode required for $Recipient" $AccentColor
        if ($Hint) { Write-Centered "Hint: $Hint" "Gray" }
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
                    $decBytes = $aes.CreateDecryptor($key, $iv).TransformFinalBlock($encryptedData, 0, $encryptedData.Length)
                    $rawDec = [System.Text.Encoding]::UTF8.GetString($decBytes)
                    if ($rawDec.StartsWith("WISH_OK`n") -or $rawDec.StartsWith("WISH_OK`r`n")) {
                        $FinalMessage = $rawDec.Substring($rawDec.IndexOf("`n") + 1)
                        $unlocked = $true
                        break
                    }
                } catch {}
            }
            Write-Centered "Invalid passcode ($attempt/3)" "Red"
        }
        if (-not $unlocked) { exit 1 }
    } else {
        $FinalMessage = Decode-Base64Utf8 $PlaintextB64
    }

    if ($AnimationType -eq "cake") {
        Clear-Host
        for ($i = 0; $i -lt 6; $i++) {
            Write-Host "$ESC[H`n" -NoNewline
            $f = @("  *  ^  *  ^  *  ", "  ^  ~  ^  ~  ^  ", "  ~  *  ~  *  ~  ")[$i % 3]
            Write-Centered $f "Yellow"
            Write-Centered "  |  |  |  |  |  " $AccentColor
            Write-Centered "╭───────────────╮" $PrimaryColor
            Write-Centered "│ ˚  *  ˚  *  ˚ │" $SecondaryColor
            Write-Centered "├───────────────┤" $PrimaryColor
            Write-Centered "│  H A P P Y    │" "White"
            Write-Centered "│    B - D A Y  │" $AccentColor
            Write-Centered "╰───────────────╯" $PrimaryColor
            Start-Sleep -Milliseconds 160
        }
        if ($InteractiveBlowout) {
            Write-Centered "Make a wish & press [ENTER] or [SPACE] to blow out the candles!" $SecondaryColor
            try { $null = [Console]::ReadKey($true) } catch { Start-Sleep -Milliseconds 1200 }
            if ($SoundBell) { [Console]::Write("`a") }
        }
    }

    Clear-Host
    Write-Host ""
    $w = Get-TermWidth
    if ($w -lt 64 -and $CompactBannerB64) {
        Write-Centered (Decode-Base64Utf8 $CompactBannerB64) $PrimaryColor
    } elseif ($BannerB64) {
        Write-Centered (Decode-Base64Utf8 $BannerB64) $PrimaryColor
    }
    Write-Host ""

    $boxW = [Math]::Max(28, [Math]::Min($w - 8, 74))
    $innerW = $boxW - 4
    $pad = " " * [Math]::Max(0, [Math]::Floor(($w - $boxW) / 2))
    $hLine = [string]::new([char]0x2500, $boxW - 2)

    Write-Host "$pad╭$hLine╮" -ForegroundColor $PrimaryColor
    foreach ($para in ($FinalMessage -split "`r?`n")) {
        $words = $para -split " "
        $cur = ""
        foreach ($wd in $words) {
            if ($cur -and ($cur.Length + 1 + $wd.Length) -gt $innerW) {
                Write-Host ($pad + "│ " + $cur.PadRight($innerW) + " │") -ForegroundColor White
                $cur = $wd
            } else {
                $cur = if ($cur) { "$cur $wd" } else { $wd }
            }
        }
        Write-Host ($pad + "│ " + $cur.PadRight($innerW) + " │") -ForegroundColor White
    }
    if ($FooterB64) {
        Write-Host "$pad├$hLine┤" -ForegroundColor $PrimaryColor
        foreach ($fl in ((Decode-Base64Utf8 $FooterB64) -split "`r?`n")) {
            Write-Host ($pad + "│ " + $fl.PadRight($innerW) + " │") -ForegroundColor $AccentColor
        }
    }
    Write-Host "$pad╰$hLine╯`n" -ForegroundColor $PrimaryColor
} finally {
    [Console]::CursorVisible = $true
}
