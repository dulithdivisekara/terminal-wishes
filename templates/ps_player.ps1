# ==============================================================================
# CIPHER-DROP: Cinematic Terminal Letter & Secret Message Delivery Engine
# Zero-dependency, pure PowerShell player for Windows 10 & 11
# ==============================================================================

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$IsEncrypted = "{{IS_ENCRYPTED}}"
$Ciphertext = "{{CIPHERTEXT}}"
$PlaintextB64 = "{{PLAINTEXT_B64}}"
$Hint = "{{HINT}}"
$Theme = "{{THEME}}"
$TypingSpeed = [double]"{{TYPING_SPEED}}"
$CadenceJitter = ("{{CADENCE_JITTER}}" -eq "true")
$SoundBell = ("{{SOUND_BELL}}" -eq "true")
$MatrixIntro = ("{{MATRIX_INTRO}}" -eq "true")
$BannerB64 = "{{BANNER_B64}}"
$FooterB64 = "{{FOOTER_B64}}"

# Color mapping
$PrimaryColor = "Green"
$SecondaryColor = "DarkGreen"
$AccentColor = "Yellow"

switch ($Theme) {
    "cyberpunk" {
        $PrimaryColor = "Cyan"
        $SecondaryColor = "Magenta"
        $AccentColor = "Yellow"
    }
    "amber" {
        $PrimaryColor = "DarkYellow"
        $SecondaryColor = "Yellow"
        $AccentColor = "White"
    }
    "classic" {
        $PrimaryColor = "White"
        $SecondaryColor = "Gray"
        $AccentColor = "DarkGray"
    }
    default {
        $PrimaryColor = "Green"
        $SecondaryColor = "DarkGreen"
        $AccentColor = "Yellow"
    }
}

# Cinematic Boot Handshake
Clear-Host
[Console]::CursorVisible = $false

Write-Host "[ 0.012s ] INITIALIZING SECURE TTY BUFFER..." -ForegroundColor $SecondaryColor
Start-Sleep -Milliseconds 200
Write-Host "[ 0.145s ] CONNECTING TO CLASSIFIED RELAY NODE [CIPHER-DROP]..." -ForegroundColor $SecondaryColor
Start-Sleep -Milliseconds 300
Write-Host "[ 0.320s ] HOST ENVIRONMENT: Windows ($([System.Environment]::OSVersion.VersionString))" -ForegroundColor $SecondaryColor
Start-Sleep -Milliseconds 200
Write-Host "[ 0.480s ] SECURE ENCLAVE ACTIVE. CIPHER PROTOCOL: AES-256-CBC" -ForegroundColor $PrimaryColor
Start-Sleep -Milliseconds 400
Write-Host ""

$FinalMessage = ""

if ($IsEncrypted -eq "true") {
    Write-Host "[!] TOP SECRET DISPATCH DETECTED: CLASSIFICATION ""EYES ONLY""" -ForegroundColor $AccentColor
    if ($Hint) {
        Write-Host "[?] INTEL HINT: $Hint" -ForegroundColor Gray
    }
    [Console]::CursorVisible = $true
    $PassInput = Read-Host "[?] ENTER PASSPHRASE TO DECRYPT"
    [Console]::CursorVisible = $false

    if (-not $PassInput) {
        Write-Host "`n[-] ACCESS DENIED: Empty passcode. Aborting transmission." -ForegroundColor Red
        [Console]::CursorVisible = $true
        exit 1
    }

    Write-Host "[*] COMPUTING PBKDF2 DERIVATION & DECRYPTING PAYLOAD..." -ForegroundColor $SecondaryColor
    Start-Sleep -Milliseconds 300

    try {
        $cipherBytes = [System.Convert]::FromBase64String($Ciphertext)
        # OpenSSL format: Salted__ (8 bytes) + Salt (8 bytes) + Ciphertext
        $salt = $cipherBytes[8..15]
        $encryptedData = $cipherBytes[16..($cipherBytes.Length - 1)]
        $passBytes = [System.Text.Encoding]::UTF8.GetBytes($PassInput)

        # Derive 32-byte key + 16-byte IV via PBKDF2 HMAC-SHA256
        $rfcType = [System.Security.Cryptography.Rfc2898DeriveBytes]
        $hasSha256 = $false
        try {
            $rfc = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($passBytes, $salt, 10000, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
            $hasSha256 = $true
        } catch {
            $rfc = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($passBytes, $salt, 10000)
        }

        $key = $rfc.GetBytes(32)
        $iv = $rfc.GetBytes(16)

        $aes = [System.Security.Cryptography.Aes]::Create()
        $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
        $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
        $decryptor = $aes.CreateDecryptor($key, $iv)
        $decryptedBytes = $decryptor.TransformFinalBlock($encryptedData, 0, $encryptedData.Length)
        $rawDecrypted = [System.Text.Encoding]::UTF8.GetString($decryptedBytes)

        if (-not $rawDecrypted.StartsWith("CIPHERDROP_OK`n") -and -not $rawDecrypted.StartsWith("CIPHERDROP_OK`r`n")) {
            throw "Integrity check failed: invalid token"
        }

        # Strip header
        $firstNewline = $rawDecrypted.IndexOf("`n")
        $FinalMessage = $rawDecrypted.Substring($firstNewline + 1)

        Write-Host "[✔] KEY VERIFIED. INTEGRITY CHECK 100% PASSED." -ForegroundColor $PrimaryColor
        Start-Sleep -Milliseconds 600
    } catch {
        Write-Host "`n[-] AUTHENTICATION FAILED." -ForegroundColor Red
        Write-Host "[-] KEY MISMATCH. PAYLOAD DESTROYED TO PREVENT BREACH." -ForegroundColor Red
        Start-Sleep -Milliseconds 800
        [Console]::CursorVisible = $true
        exit 1
    }
} else {
    $rawBytes = [System.Convert]::FromBase64String($PlaintextB64)
    $FinalMessage = [System.Text.Encoding]::UTF8.GetString($rawBytes)
}

# Matrix Digital Rain Sequence
if ($MatrixIntro -eq "true") {
    Clear-Host
    $chars = "0123456789ABCDEF!@#$%^&*+-~=".ToCharArray()
    $random = New-Object System.Random

    for ($r = 0; $r -lt 12; $r++) {
        $line = ""
        for ($c = 0; $c -lt 70; $c++) {
            if ($random.Next(0, 3) -eq 0) {
                $line += $chars[$random.Next(0, $chars.Length)]
            } else {
                $line += " "
            }
        }
        Write-Host $line -ForegroundColor $SecondaryColor
        Start-Sleep -Milliseconds 40
    }
    Start-Sleep -Milliseconds 200
}

Clear-Host

# Sound bell / Beep
if ($SoundBell -eq "true") {
    try { [System.Console]::Beep(800, 150) } catch {}
}

# Banner
if ($BannerB64) {
    $bannerBytes = [System.Convert]::FromBase64String($BannerB64)
    $bannerText = [System.Text.Encoding]::UTF8.GetString($bannerBytes)
    Write-Host $bannerText -ForegroundColor $PrimaryColor
    Write-Host ""
    Start-Sleep -Milliseconds 400
}

# Typewriter Effect
$charSleep = [int]($TypingSpeed * 1000)
if ($charSleep -le 0) { $charSleep = 35 }
$punctSleep = [int]($charSleep * 7.5)
$commaSleep = [int]($charSleep * 4.0)

$lines = $FinalMessage -split "`r?`n"
foreach ($line in $lines) {
    for ($i = 0; $i -lt $line.Length; $i++) {
        $c = $line[$i]
        Write-Host $c -NoNewline -ForegroundColor $PrimaryColor
        
        if ($CadenceJitter) {
            if ($c -eq '.' -or $c -eq '!' -or $c -eq '?') {
                Start-Sleep -Milliseconds $punctSleep
            } elseif ($c -eq ',' -or $c -eq ';' -or $c -eq ':') {
                Start-Sleep -Milliseconds $commaSleep
            } else {
                Start-Sleep -Milliseconds $charSleep
            }
        } else {
            Start-Sleep -Milliseconds $charSleep
        }
    }
    Write-Host ""
    Start-Sleep -Milliseconds 150
}

Write-Host ""

# Footer
if ($FooterB64) {
    $footerBytes = [System.Convert]::FromBase64String($FooterB64)
    $footerText = [System.Text.Encoding]::UTF8.GetString($footerBytes)
    Write-Host $footerText -ForegroundColor $SecondaryColor
}

Write-Host "`n[ Transmitted via CipherDrop // End of Transmission ]" -ForegroundColor $AccentColor
[Console]::CursorVisible = $true
