# ==============================================================================
# TERMINAL-WISHES: Multi-OS Animated Terminal Wish Player
# Hybrid Runner: Launches embedded Ink (React) UI when Node >= 18 is present,
# with automatic centered rounded-box pure PowerShell fallback.
# ==============================================================================

[Console]::InputEncoding = [System.Text.Encoding]::UTF8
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
$RecipientHandle = "{{RECIPIENT_HANDLE}}"
$RecipientUrl = "{{RECIPIENT_URL}}"
$Occasion = "{{OCCASION}}"
$TargetDate = "{{TARGET_DATE}}"
$Sender = "{{SENDER}}"
$SenderHandle = "{{SENDER_HANDLE}}"
$SenderUrl = "{{SENDER_URL}}"
$GithubUrl = "{{GITHUB_URL}}"
$Version = "{{VERSION}}"
$BannerB64 = "{{BANNER_B64}}"
$CompactBannerB64 = "{{COMPACT_BANNER_B64}}"
$FooterB64 = "{{FOOTER_B64}}"
$PayloadJsonB64 = "{{PAYLOAD_JSON_B64}}"
$InkPlayerGzB64 = "{{INK_PLAYER_GZ_B64}}"

function Find-Node18 {
    $candidates = @()
    $cmd = Get-Command node -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source) { $candidates += $cmd.Source }
    if ($env:ProgramFiles) { $candidates += (Join-Path $env:ProgramFiles "nodejs\node.exe") }
    if ($env:LOCALAPPDATA) {
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\nodejs\node.exe")
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\tw-node\node.exe")
    }
    if ($env:NVM_HOME) {
        Get-ChildItem -Path $env:NVM_HOME -Filter "node.exe" -Recurse -Depth 2 -ErrorAction SilentlyContinue | ForEach-Object { $candidates += $_.FullName }
    }
    if ($env:USERPROFILE) {
        Get-ChildItem -Path (Join-Path $env:USERPROFILE "scoop\apps\nodejs*") -Filter "node.exe" -Recurse -Depth 2 -ErrorAction SilentlyContinue | ForEach-Object { $candidates += $_.FullName }
        $candidates += (Join-Path $env:USERPROFILE ".volta\bin\node.exe")
    }
    foreach ($c in ($candidates | Select-Object -Unique)) {
        if ($c -and (Test-Path $c)) {
            try {
                $verOut = (& $c -p "parseInt(process.versions.node.split('.')[0], 10)" 2>$null)
                if ([int]$verOut -ge 18) { return $c }
            } catch {}
        }
    }
    return $null
}

function Install-NodeLocal {
    try {
        $prevProgress = $ProgressPreference
        $ProgressPreference = 'SilentlyContinue'
        try {
            [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
        } catch {}

        $ver = "v22.14.0"
        $arch = if ([System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture -eq [System.Runtime.InteropServices.Architecture]::Arm64) { "arm64" } else { "x64" }
        $zipUrl = "https://nodejs.org/dist/${ver}/node-${ver}-win-${arch}.zip"
        $destBase = Join-Path $env:LOCALAPPDATA "Programs\tw-node"
        $tmpZip = Join-Path $env:TEMP ("tw-node-" + [System.Guid]::NewGuid().ToString("N").Substring(0, 6) + ".zip")
        $tmpExtract = Join-Path $env:TEMP ("tw-node-ex-" + [System.Guid]::NewGuid().ToString("N").Substring(0, 6))
        Write-Host "  Checking dependencies — installing Node.js $ver (win-$arch) into $destBase..." -ForegroundColor Cyan

        try {
            Invoke-WebRequest -Uri $zipUrl -OutFile $tmpZip -TimeoutSec 45 -UseBasicParsing
            if (Get-Command Expand-Archive -ErrorAction SilentlyContinue) {
                Expand-Archive -Path $tmpZip -DestinationPath $tmpExtract -Force
            } else {
                Add-Type -AssemblyName System.IO.Compression.FileSystem
                if (Test-Path $tmpExtract) { Remove-Item -Path $tmpExtract -Recurse -Force -ErrorAction SilentlyContinue }
                New-Item -ItemType Directory -Path $tmpExtract -Force | Out-Null
                [System.IO.Compression.ZipFile]::ExtractToDirectory($tmpZip, $tmpExtract)
            }
            $inner = Get-ChildItem -Path $tmpExtract -Directory | Select-Object -First 1
            if ($inner) {
                if (Test-Path $destBase) { Remove-Item -Path $destBase -Recurse -Force -ErrorAction SilentlyContinue }
                New-Item -ItemType Directory -Path (Split-Path $destBase) -Force | Out-Null
                Move-Item -Path $inner.FullName -Destination $destBase -Force
            }
        } catch {}

        Remove-Item $tmpZip -Force -ErrorAction SilentlyContinue
        Remove-Item $tmpExtract -Recurse -Force -ErrorAction SilentlyContinue
        $exe = Join-Path $destBase "node.exe"
        if (Test-Path $exe) {
            try {
                $null = (& $exe -v 2>$null)
                if ($LASTEXITCODE -eq 0) {
                    $ProgressPreference = $prevProgress
                    return $exe
                }
            } catch {}
        }

        if (Get-Command winget -ErrorAction SilentlyContinue) {
            Write-Host "  Fallback: installing Node.js LTS via winget..." -ForegroundColor Cyan
            & winget install -e --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements 2>$null | Out-Null
            $found = Find-Node18
            if ($found) {
                $ProgressPreference = $prevProgress
                return $found
            }
        }
        $ProgressPreference = $prevProgress
    } catch {}
    return $null
}

function Optimize-TerminalFullscreen {
    if (($env:TW_NO_FULLSCREEN -eq "1") -or [Console]::IsOutputRedirected -or ($env:TERM -eq "dumb") -or $env:SSH_CONNECTION -or $env:SSH_TTY -or $env:SSH_CLIENT -or (-not [Environment]::UserInteractive) -or ($env:TERM_PROGRAM -eq "vscode")) {
        return
    }
    $esc = [char]27
    $sentToggle = $false
    try {
        if (-not ('TW.WinAPI' -as [type])) {
            $winApiDll = Join-Path $env:TEMP "tw-winapi.dll"
            if (Test-Path $winApiDll) {
                Add-Type -Path $winApiDll
            } else {
                Add-Type -MemberDefinition @'
[StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
[StructLayout(LayoutKind.Sequential)] public struct MONITORINFO { public int cbSize; public RECT rcMonitor; public RECT rcWork; public uint dwFlags; }
[DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow();
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] public static extern bool IsWindowVisible(IntPtr hWnd);
[DllImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
[DllImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
[DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint dwFlags);
[DllImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] public static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO lpmi);
[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
[DllImport("user32.dll", CharSet = CharSet.Auto)] public static extern int GetClassName(IntPtr hWnd, System.Text.StringBuilder lpClassName, int nMaxCount);
'@ -Name WinAPI -Namespace TW -OutputAssembly $winApiDll
                Add-Type -Path $winApiDll
            }
        }
        $hwnd = [IntPtr]::Zero
        if ($env:WT_SESSION) {
            $fg = [TW.WinAPI]::GetForegroundWindow()
            if ($fg -ne [IntPtr]::Zero) {
                $sb = New-Object System.Text.StringBuilder 256
                [void][TW.WinAPI]::GetClassName($fg, $sb, $sb.Capacity)
                if ($sb.ToString() -eq "CASCADIA_HOSTING_WINDOW_CLASS") {
                    $hwnd = $fg
                }
            }
            if ($hwnd -eq [IntPtr]::Zero) {
                $wt = Get-Process -Name "WindowsTerminal" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero } | Select-Object -First 1
                if ($wt) { $hwnd = $wt.MainWindowHandle }
            }
        } else {
            $con = [TW.WinAPI]::GetConsoleWindow()
            if ($con -ne [IntPtr]::Zero -and [TW.WinAPI]::IsWindowVisible($con)) {
                $hwnd = $con
            }
        }
        if ($hwnd -and $hwnd -ne [IntPtr]::Zero) {
            $rect = New-Object TW.WinAPI+RECT
            $mi = New-Object TW.WinAPI+MONITORINFO
            $mi.cbSize = [System.Runtime.InteropServices.Marshal]::SizeOf($mi)
            $hMon = [TW.WinAPI]::MonitorFromWindow($hwnd, 2)
            if ($hMon -ne [IntPtr]::Zero -and [TW.WinAPI]::GetWindowRect($hwnd, [ref]$rect) -and [TW.WinAPI]::GetMonitorInfo($hMon, [ref]$mi)) {
                $isFs = ($rect.Left -ge $mi.rcMonitor.Left) -and ($rect.Top -ge $mi.rcMonitor.Top) -and (($rect.Right - $rect.Left) -ge ($mi.rcMonitor.Right - $mi.rcMonitor.Left)) -and (($rect.Bottom - $rect.Top) -ge ($mi.rcMonitor.Bottom - $mi.rcMonitor.Top))
                if (-not $isFs) {
                    [void][TW.WinAPI]::ShowWindow($hwnd, 3)
                    [void][TW.WinAPI]::SetForegroundWindow($hwnd)
                    Start-Sleep -Milliseconds 60
                    if ($env:WT_SESSION) {
                        # VK_F11 = 0x7A
                        [TW.WinAPI]::keybd_event(0x7A, 0, 0, [UIntPtr]::Zero)
                        [TW.WinAPI]::keybd_event(0x7A, 0, 0x0002, [UIntPtr]::Zero)
                        Start-Sleep -Milliseconds 80
                        # Zoom out 3 levels (Ctrl + '-') for clean fit without flicker or clipping
                        for ($z = 0; $z -lt 3; $z++) {
                            [TW.WinAPI]::keybd_event(0x11, 0, 0, [UIntPtr]::Zero)
                            [TW.WinAPI]::keybd_event(0xBD, 0, 0, [UIntPtr]::Zero)
                            [TW.WinAPI]::keybd_event(0xBD, 0, 0x0002, [UIntPtr]::Zero)
                            [TW.WinAPI]::keybd_event(0x11, 0, 0x0002, [UIntPtr]::Zero)
                            Start-Sleep -Milliseconds 40
                        }
                        $sentToggle = $true
                    } else {
                        # Alt+Enter (VK_MENU = 0x12, VK_RETURN = 0x0D)
                        [TW.WinAPI]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
                        [TW.WinAPI]::keybd_event(0x0D, 0, 0, [UIntPtr]::Zero)
                        [TW.WinAPI]::keybd_event(0x0D, 0, 0x0002, [UIntPtr]::Zero)
                        [TW.WinAPI]::keybd_event(0x12, 0, 0x0002, [UIntPtr]::Zero)
                        $sentToggle = $true
                    }
                }
            }
        }
    } catch {}
    if (-not $sentToggle) {
        Write-Host -NoNewline "${esc}[10;1t${esc}[9;1t"
    }
    Start-Sleep -Milliseconds 300
}

# --- PRIMARY PATH: LAUNCH EMBEDDED INK (REACT) UI (AUTO-SETUP DEFAULT) ---
Optimize-TerminalFullscreen
$nodeBin = $null
if ($InkPlayerGzB64 -and $PayloadJsonB64) {
    $nodeBin = Find-Node18
    if (-not $nodeBin) {
        if (($env:TW_SKIP_INSTALL_PROMPT -ne "1") -and ($env:TW_AUTO_SETUP -ne "0")) {
            if ([Environment]::UserInteractive -or ($env:TW_AUTO_SETUP -eq "1")) {
                $nodeBin = Install-NodeLocal
            }
        }
    }
}
if ($nodeBin) {
    try {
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

            & $nodeBin $playerPath $payloadPath
            exit $LASTEXITCODE
        } finally {
            Remove-Item -Path $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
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

    [string]$chFull = [char]0x2588
    [string]$chTop  = [char]0x2580
    [string]$chBot  = [char]0x2584
    [string]$chStar = [char]0x2726
    [string]$chFlame = [char]0x25B2
    [string]$chDiam = [char]0x25C7
    [string]$chCmd  = [char]0x2318
    [string]$chBul  = [char]0x2022
    [string]$bTL = [char]0x256D; [string]$bTR = [char]0x256E; [string]$bBL = [char]0x2570; [string]$bBR = [char]0x256F
    [string]$bV  = [char]0x2502; [string]$bML = [char]0x251C; [string]$bMR = [char]0x2524

    function Format-Osc8([string]$Url, [string]$Label) {
        if ($Url) { return "${ESC}]8;;${Url}${ESC}\${Label}${ESC}]8;;${ESC}\" }
        return $Label
    }

    function Write-CenteredVis([int]$VisLen, [string]$RichText) {
        $tw = Get-TermWidth
        $p = [Math]::Max(0, [Math]::Floor(($tw - $VisLen) / 2))
        Write-Host ((" " * $p) + $RichText)
    }

    if ($AnimationType -eq "cake") {
        Clear-Host
        $cFrost = "212"; $cBody = "218"; $cCream = "222"; $cCandle = "117"; $cPlate = "252"
        switch ($Theme) {
            "cyberpunk" { $cFrost = "51";  $cBody = "201"; $cCream = "226"; $cCandle = "226" }
            "aurora"    { $cFrost = "121"; $cBody = "147"; $cCream = "219"; $cCandle = "219" }
            "matrix"    { $cFrost = "46";  $cBody = "34";  $cCream = "118"; $cCandle = "118" }
        }
        $rst = "${ESC}[0m"
        $sFrost = "${ESC}[38;5;${cFrost}m"
        $sBody = "${ESC}[38;5;${cBody}m"
        $sDrip = "${ESC}[38;5;${cFrost};48;5;${cCream}m"
        $sSprinkle = "${ESC}[38;5;${cBody};48;5;${cCream}m"
        $sCandle = "${ESC}[38;5;${cCandle}m"
        $sPlate = "${ESC}[38;5;${cPlate}m"
        $sGold = "${ESC}[38;5;220m"
        $sDim = "${ESC}[2m"

        $rTopFrost = "  " + $sFrost + ($chBot * 13) + $rst + "  "
        $rDrip = "  " + $sDrip + (($chFull + $chTop + $chFull + $chBot) * 3) + $chFull + $rst + "  "
        $rBody = " " + $sBody + ($chFull * 15) + $rst + " "
        $rSprinkle = " " + $sSprinkle + (($chFull * 2) + $chTop + ($chFull * 2) + $chTop + ($chFull * 3) + $chTop + ($chFull * 2) + $chTop + ($chFull * 2)) + $rst + " "
        $rPlate = $sPlate + ($chBot * 17) + $rst
        $rShadow = " " + $sDim + ($chTop * 15) + $rst + " "
        $rCandles = "${sCandle}    ${chFull}   ${chFull}   ${chFull}    ${rst}"

        for ($i = 0; $i -lt 6; $i++) {
            Write-Host "${ESC}[H`n" -NoNewline
            $fLine = switch ($i % 3) {
                0 { "${sGold}    ${chStar}   ${chFlame}   ${chStar}    ${rst}" }
                1 { "${sFrost}    ${chFlame}   ${chStar}   ${chFlame}    ${rst}" }
                default { "${sGold}    *   ${chFlame}   *    ${rst}" }
            }
            Write-CenteredVis 17 $fLine
            Write-CenteredVis 17 $rCandles
            Write-CenteredVis 17 $rTopFrost
            Write-CenteredVis 17 $rDrip
            Write-CenteredVis 17 $rBody
            Write-CenteredVis 17 $rSprinkle
            Write-CenteredVis 17 $rPlate
            Write-CenteredVis 17 $rShadow
            Start-Sleep -Milliseconds 160
        }
        if ($InteractiveBlowout) {
            Write-Centered "Make a wish & press [ENTER] or [SPACE] to blow out the candles!" $SecondaryColor
            try { $null = [Console]::ReadKey($true) } catch { Start-Sleep -Milliseconds 1200 }
            Write-Host "${ESC}[H`n" -NoNewline
            Write-CenteredVis 17 "${sDim}    .   )   .    ${rst}"
            Write-CenteredVis 17 $rCandles
            Write-CenteredVis 17 $rTopFrost
            Write-CenteredVis 17 $rDrip
            Write-CenteredVis 17 $rBody
            Write-CenteredVis 17 $rSprinkle
            Write-CenteredVis 17 $rPlate
            Write-CenteredVis 17 $rShadow
            Start-Sleep -Milliseconds 450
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

    if ($RecipientHandle) {
        $recPlain = "$chDiam $RecipientHandle"
        $recLink = Format-Osc8 $RecipientUrl "$chDiam $RecipientHandle"
        $recRich = "${ESC}[35m${recLink}${ESC}[0m"
        Write-CenteredVis $recPlain.Length $recRich
    }

    $boxW = [Math]::Max(28, [Math]::Min($w - 8, 74))
    $innerW = $boxW - 4
    $pad = " " * [Math]::Max(0, [Math]::Floor(($w - $boxW) / 2))
    $hLine = [string]::new([char]0x2500, $boxW - 2)

    Write-Host "${pad}${bTL}${hLine}${bTR}" -ForegroundColor $PrimaryColor
    foreach ($para in ($FinalMessage -split "`r?`n")) {
        $words = $para -split " "
        $cur = ""
        foreach ($wd in $words) {
            if ($cur -and ($cur.Length + 1 + $wd.Length) -gt $innerW) {
                Write-Host ($pad + $bV + " " + $cur.PadRight($innerW) + " " + $bV) -ForegroundColor White
                $cur = $wd
            } else {
                $cur = if ($cur) { "$cur $wd" } else { $wd }
            }
        }
        Write-Host ($pad + $bV + " " + $cur.PadRight($innerW) + " " + $bV) -ForegroundColor White
    }
    if ($FooterB64) {
        Write-Host "${pad}${bML}${hLine}${bMR}" -ForegroundColor $PrimaryColor
        foreach ($fl in ((Decode-Base64Utf8 $FooterB64) -split "`r?`n")) {
            $rightSpaces = " " * [Math]::Max(0, ($innerW - $fl.Length))
            Write-Host "${pad}${bV} " -ForegroundColor $PrimaryColor -NoNewline
            Write-Host "${fl}${rightSpaces}" -ForegroundColor $AccentColor -NoNewline
            Write-Host " ${bV}" -ForegroundColor $PrimaryColor
        }
    }
    Write-Host "${pad}${bBL}${hLine}${bBR}" -ForegroundColor $PrimaryColor

    $metaPlainParts = @()
    $metaRichParts = @()
    if ($SenderHandle) {
        $metaPlainParts += "$chDiam $SenderHandle"
        $metaRichParts += "${ESC}[36m" + (Format-Osc8 $SenderUrl "$chDiam $SenderHandle") + "${ESC}[0m"
    }
    if ($Version) {
        $metaPlainParts += "$chCmd $Version"
        $metaRichParts += "${ESC}[33m" + (Format-Osc8 $GithubUrl "$chCmd $Version") + "${ESC}[0m"
    }
    if ($metaPlainParts.Count -gt 0) {
        $metaPlain = $metaPlainParts -join "   $chBul   "
        $metaRich = $metaRichParts -join "${ESC}[2m   $chBul   ${ESC}[0m"
        Write-CenteredVis $metaPlain.Length $metaRich
    }
    Write-Host ""
} finally {
    [Console]::CursorVisible = $true
}
