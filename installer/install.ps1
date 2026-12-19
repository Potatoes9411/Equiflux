# Equiflux installer for the Fluxer desktop app (Windows). GPL-3.0-or-later
#
#   install.ps1              install or update Equiflux, then start Fluxer
#   install.ps1 -Uninstall   remove Equiflux and restore Fluxer's files
#   install.ps1 -Repair      run at sign-in: puts Equiflux back if a Fluxer update removed it
#
# Equiflux itself lives in %LOCALAPPDATA%\Equiflux, so Fluxer updates and Equiflux updates never
# wipe it. Fluxer gets a small stub: its archive is moved to resources\_app.asar and a folder named
# app.asar holds the stub (the same layout Equicord uses for Discord). Fluxer's files are moved, never edited.
param([switch]$Uninstall, [switch]$Repair)

$ErrorActionPreference = "Stop"
$Home_ = Join-Path $env:LOCALAPPDATA "Equiflux"
$FluxerRoot = Join-Path $env:LOCALAPPDATA "fluxer_desktop"
$Resources = Join-Path $FluxerRoot "current\resources"
$AppAsar = Join-Path $Resources "app.asar"
$RealAsar = Join-Path $Resources "_app.asar"
$Unpacked = Join-Path $Resources "app.asar.unpacked"
$RealUnpacked = Join-Path $Resources "_app.asar.unpacked"
$Marker = Join-Path $AppAsar ".equiflux"
$RunKey = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
$Payload = @("Equiflux.js", "index.cjs", "preload.cjs", "install.ps1")
# Theme images: copied when present, never required (a theme without them still works, just without its pictures)
$Optional = @("theme-eclipse-nebula.jpg", "theme-stars-1.png", "theme-stars-2.png", "theme-stars-3.png")

function Say($text, $color = "Gray") { if (-not $Repair) { Write-Host $text -ForegroundColor $color } }

function Stop-Fluxer {
    $procs = Get-Process Fluxer -ErrorAction SilentlyContinue
    if (-not $procs) { return $false }
    Say "Closing Fluxer..."
    $procs | ForEach-Object { [void]$_.CloseMainWindow() }
    Start-Sleep -Seconds 3
    Get-Process Fluxer -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 1
    return $true
}

function Start-Fluxer {
    # Velopack's launcher in the install root picks the current version
    $exe = Join-Path $FluxerRoot "Fluxer.exe"
    if (-not (Test-Path $exe)) { $exe = Join-Path $FluxerRoot "current\Fluxer.exe" }
    Start-Process $exe
}

# Reads package.json out of Fluxer's archive (asar: a small binary header, then a JSON index of files)
function Read-AsarPackageJson($asar) {
    $fs = [IO.File]::OpenRead($asar)
    try {
        $br = New-Object IO.BinaryReader($fs)
        [void]$br.ReadUInt32()
        $headerSize = $br.ReadUInt32()
        [void]$br.ReadUInt32()
        $jsonSize = $br.ReadUInt32()
        $index = [Text.Encoding]::UTF8.GetString($br.ReadBytes($jsonSize)) | ConvertFrom-Json
        $entry = $index.files."package.json"
        $fs.Position = 8 + $headerSize + [int64]$entry.offset
        return [Text.Encoding]::UTF8.GetString($br.ReadBytes([int]$entry.size))
    } finally { $fs.Dispose() }
}

function Test-Installed { Test-Path $Marker }
function Test-NeedsRepair { (Test-Path $AppAsar -PathType Leaf) -and (Test-Path (Join-Path $Home_ "index.cjs")) }

function Install-Stub {
    if (-not (Test-Installed)) {
        if (-not (Test-Path $AppAsar -PathType Leaf)) { throw "Fluxer's app.asar is missing or was changed by something else. Reinstall Fluxer and try again." }
        if (Test-Path $RealAsar) { Remove-Item $RealAsar -Force } # left over from an older Fluxer version
        if (Test-Path $RealUnpacked) { Remove-Item $RealUnpacked -Recurse -Force }
        Move-Item $AppAsar $RealAsar
        if (Test-Path $Unpacked) { Move-Item $Unpacked $RealUnpacked }
        New-Item -ItemType Directory $AppAsar | Out-Null
    }
    # Anything else in the folder came from a developer install; the stub replaces it
    Get-ChildItem $AppAsar | Remove-Item -Recurse -Force

    $pkg = Read-AsarPackageJson $RealAsar | ConvertFrom-Json
    # Same name and version as Fluxer's, so Electron keeps using Fluxer's data folder (and you stay signed in)
    $pkg.main = "index.cjs"
    $utf8 = New-Object Text.UTF8Encoding($false)
    [IO.File]::WriteAllText((Join-Path $AppAsar "package.json"), ($pkg | ConvertTo-Json -Depth 20), $utf8)
    $target = (Join-Path $Home_ "index.cjs") | ConvertTo-Json
    [IO.File]::WriteAllText((Join-Path $AppAsar "index.cjs"), "// Equiflux stub, made by the installer`nglobalThis.__EQUIFLUX_RESOURCES = require(`"node:path`").join(__dirname, `"..`");`nrequire($target);`n", $utf8)
    [IO.File]::WriteAllText($Marker, "Installed by Equiflux. Run Uninstall Equiflux to restore Fluxer.`n", $utf8)
}

function Remove-Stub {
    if (-not (Test-Installed)) { return }
    Remove-Item $AppAsar -Recurse -Force
    Move-Item $RealAsar $AppAsar
    if (Test-Path $RealUnpacked) { Move-Item $RealUnpacked $Unpacked }
}

try {
    if ($Repair) {
        if (-not (Test-NeedsRepair)) { exit 0 }
        $wasRunning = Stop-Fluxer
        Install-Stub
        if ($wasRunning) { Start-Fluxer }
        exit 0
    }

    if (-not (Test-Path $Resources)) { throw "Fluxer isn't installed (no $Resources). Install Fluxer from fluxer.app first." }

    if ($Uninstall) {
        Say "Uninstalling Equiflux..." Cyan
        $wasRunning = Stop-Fluxer
        Remove-Stub
        Remove-ItemProperty $RunKey -Name "EquifluxRepair" -ErrorAction SilentlyContinue
        if (Test-Path $Home_) { Remove-Item $Home_ -Recurse -Force }
        Say "Equiflux is removed and Fluxer is back to normal. Your Equiflux settings are kept in case you reinstall." Green
        if ($wasRunning) { Start-Fluxer }
        exit 0
    }

    Say "Installing Equiflux..." Cyan
    foreach ($f in $Payload) {
        if (-not (Test-Path (Join-Path $PSScriptRoot $f))) { throw "$f is missing next to the installer. Extract the whole zip first, then run Install Equiflux again." }
    }
    [void](Stop-Fluxer)
    New-Item -ItemType Directory $Home_ -Force | Out-Null
    if ((Resolve-Path $PSScriptRoot).Path -ne (Resolve-Path $Home_).Path) {
        foreach ($f in $Payload) { Copy-Item (Join-Path $PSScriptRoot $f) $Home_ -Force }
        foreach ($f in $Optional) { $src = Join-Path $PSScriptRoot $f; if (Test-Path $src) { Copy-Item $src $Home_ -Force } }
    }
    Install-Stub

    # At sign-in, put Equiflux back if a Fluxer update replaced its files
    $cmd = "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$(Join-Path $Home_ 'install.ps1')`" -Repair"
    Set-ItemProperty $RunKey -Name "EquifluxRepair" -Value $cmd

    Say "Done! Starting Fluxer. In Fluxer, open Settings > Equiflux > Plugins to pick your plugins." Green
    Start-Fluxer
} catch {
    if ($Repair) { exit 1 }
    Write-Host "Install failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
