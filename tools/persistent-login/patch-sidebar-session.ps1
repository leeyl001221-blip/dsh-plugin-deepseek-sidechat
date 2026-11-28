<#
.SYNOPSIS
    Persistent sidebar login patch for DeepSeek Harness (portable version).

.DESCRIPTION
    DSH creates its sidebar browser guest in an in-memory Electron partition, so
    the DeepSeek web login is lost on every DSH restart. This script rewrites that
    one line to a disk-backed `persist:` partition keyed by a hash of the workspace.

    It auto-detects the DSH install location (registry -> running process -> common
    paths), is idempotent, and only ever edits the one known stock line. It is
    designed to be called by run-hidden.vbs from a scheduled task.

.PARAMETER MainJs
    Optional explicit path to main.js. If omitted, auto-detection is used.

.PARAMETER StateDir
    Optional directory for backups and patch.log. Defaults to a folder next to
    this script, so a portable copy keeps its own state.
#>

[CmdletBinding()]
param(
    [string]$MainJs,
    [string]$StateDir
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# This script lives in <tool>/auto-patch; state goes beside it unless told otherwise.
if ([string]::IsNullOrWhiteSpace($StateDir)) {
    $StateDir = $PSScriptRoot
}

$stockLine    = 'partition = `dsh-sidebar-browser-${randomUUID()}`;'
$patchedLine  = 'partition = `persist:dsh-sidebar-browser-${createHash("sha256").update(workspace).digest("hex").slice(0, 32)}`;'
$patchedMarker = 'persist:dsh-sidebar-browser-'

New-Item -ItemType Directory -Path $StateDir -Force | Out-Null
$logPath = Join-Path $StateDir 'patch.log'

function Write-Log([string]$Message) {
    $line = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Add-Content -LiteralPath $logPath -Value $line -Encoding UTF8
    Write-Host $line
}

<#
    Locate DSH's main.js. Several independent signals, most authoritative first:
      1. Registry uninstall entry (InstallLocation + version)
      2. Running DeepSeek Harness process path
      3. Common per-user / machine install roots
    Returns the main.js path, or $null.
#>
function Find-DshMainJs {
    param([string]$Explicit)

    if (-not [string]::IsNullOrWhiteSpace($Explicit)) {
        if (Test-Path -LiteralPath $Explicit) { return $Explicit }
        return $null
    }

    $candidates = [System.Collections.Generic.List[string]]::new()

    # 1. Registry uninstall entries (HKLM + WOW6432 + HKCU).
    $regRoots = @(
        'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
    )
    foreach ($root in $regRoots) {
        Get-ItemProperty $root -ErrorAction SilentlyContinue |
            Where-Object { $_.PSObject.Properties.Name -contains 'DisplayName' -and $_.PSObject.Properties.Name -contains 'InstallLocation' -and $_.DisplayName -match 'DeepSeek Harness' -and $_.InstallLocation } |
            ForEach-Object { $candidates.Add($_.InstallLocation) }
    }

    # 2. Running processes.
    Get-Process -ErrorAction SilentlyContinue |
        Where-Object { $_.ProcessName -match 'DeepSeek' -and $_.Path } |
        ForEach-Object {
            $exe = $_.Path
            $dir = Split-Path $exe -Parent
            # Walk up at most four levels looking for resources\app\lib\main.js.
            $cur = $dir
            for ($i = 0; $i -lt 5 -and $cur; $i++) {
                $candidates.Add($cur)
                $cur = Split-Path $cur -Parent
            }
        }

    # 3. Common install roots.
    $candidates.Add("$env:LOCALAPPDATA\Programs\DeepSeek Harness")
    $candidates.Add("$env:PROGRAMFILES\DeepSeek Harness")
    $candidates.Add("${env:PROGRAMFILES(X86)}\DeepSeek Harness")
    if ($env:DSH_INSTALL_DIR) { $candidates.Add($env:DSH_INSTALL_DIR) }

    foreach ($dir in $candidates) {
        if ([string]::IsNullOrWhiteSpace($dir)) { continue }
        $candidate = Join-Path $dir 'resources\app\lib\main.js'
        if (Test-Path -LiteralPath $candidate) { return $candidate }
    }
    return $null
}

try {
    $resolved = Find-DshMainJs -Explicit $MainJs
    if ($resolved -eq $null) {
        Write-Log 'SKIP DSH main.js not found (registry / process / common paths all failed)'
        exit 0
    }

    $text = [System.IO.File]::ReadAllText($resolved, [System.Text.UTF8Encoding]::new($false))

    if ($text.Contains($patchedMarker)) {
        Write-Log "OK already patched: $resolved"
        exit 0
    }

    $count = [regex]::Matches($text, [regex]::Escape($stockLine)).Count
    if ($count -eq 0) {
        Write-Log 'SKIP stock line not found and no patch marker; DSH version may have changed'
        exit 0
    }
    if ($count -ne 1) {
        Write-Log "SKIP expected 1 stock line, found $count; refusing to guess"
        exit 0
    }

    # Permission check: actually try to open the file for writing. This is more
    # reliable than ACL inspection and works in both Windows PowerShell 5.1 and 7.
    try {
        $probe = [System.IO.File]::Open($resolved, 'Open', 'Write', 'None')
        $probe.Close()
    } catch {
        Write-Log "SKIP no write permission on main.js (run as administrator?): $($_.Exception.Message)"
        exit 0
    }
    $backup = Join-Path $StateDir ('main.js.backup-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Copy-Item -LiteralPath $resolved -Destination $backup -Force
    Write-Log "BACKUP $backup"

    $updated = $text.Replace($stockLine, $patchedLine)
    if (-not $updated.Contains($patchedMarker)) {
        Write-Log 'FAIL substitution produced no marker; original left untouched'
        exit 1
    }

    [System.IO.File]::WriteAllText($resolved, $updated, [System.Text.UTF8Encoding]::new($false))
    Write-Log "PATCHED $resolved"
}
catch {
    Write-Log ('ERROR ' + $_.Exception.Message)
    exit 1
}
