<#
.SYNOPSIS
    Remove the persistent-sidebar-session scheduled task and optionally restore main.js.

.DESCRIPTION
    - Removes the scheduled task (so it stops re-applying the patch)
    - With -Restore, restores main.js from the newest backup in this folder
    - Without -Restore, leaves the patch in place but stops the auto re-apply
#>

[CmdletBinding()]
param(
    [string]$TaskName = 'DSH-PersistSidebarSession',
    [switch]$Restore
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$here = $PSScriptRoot

function Info([string]$msg) { Write-Host $msg }

# --- 1. remove the task -------------------------------------------------------
$existing = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
if ($existing) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
    Info "Removed scheduled task '$TaskName'."
} else {
    Info "Task '$TaskName' not found; nothing to remove."
}

# --- 2. optional restore ------------------------------------------------------
if (-not $Restore) {
    Info 'main.js left as-is (patch still applied). Re-run with -Restore to roll it back.'
    exit 0
}

$mainJs = $null
$regRoots = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
)
foreach ($root in $regRoots) {
    Get-ItemProperty $root -ErrorAction SilentlyContinue |
        Where-Object { $_.PSObject.Properties.Name -contains 'DisplayName' -and $_.PSObject.Properties.Name -contains 'InstallLocation' -and $_.DisplayName -match 'DeepSeek Harness' -and $_.InstallLocation } |
        ForEach-Object {
            $candidate = Join-Path $_.InstallLocation 'resources\app\lib\main.js'
            if (Test-Path -LiteralPath $candidate) { $mainJs = $candidate }
        }
}
if (-not $mainJs) {
    Get-Process -ErrorAction SilentlyContinue |
        Where-Object { $_.ProcessName -match 'DeepSeek' -and $_.Path } |
        ForEach-Object {
            $cur = Split-Path $_.Path -Parent
            for ($i=0; $i -lt 5 -and $cur; $i++) {
                $candidate = Join-Path $cur 'resources\app\lib\main.js'
                if (Test-Path -LiteralPath $candidate) { $mainJs = $candidate; break }
                $cur = Split-Path $cur -Parent
            }
        }
}
if (-not $mainJs) {
    foreach ($d in @("$env:LOCALAPPDATA\Programs\DeepSeek Harness","$env:PROGRAMFILES\DeepSeek Harness","${env:PROGRAMFILES(X86)}\DeepSeek Harness")) {
        $candidate = Join-Path $d 'resources\app\lib\main.js'
        if (Test-Path -LiteralPath $candidate) { $mainJs = $candidate }
    }
}
if (-not $mainJs) { Write-Error 'DSH main.js not found; cannot restore.'; exit 1 }

$backup = Get-ChildItem -LiteralPath $here -Filter 'main.js.backup-*' -File -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $backup) { Write-Error 'No backup found in this folder; cannot restore.'; exit 1 }

Copy-Item -LiteralPath $backup.FullName -Destination $mainJs -Force
Info ("Restored main.js from: " + $backup.Name)
Info 'Restart DSH for the rollback to take effect.'
