<#
.SYNOPSIS
    Install the persistent-sidebar-session scheduled task for DSH.

.DESCRIPTION
    - Detects the DSH install location
    - Checks prerequisites (PowerShell, VBS, main.js, stock line, permissions)
    - Creates a scheduled task (logon + every 6 hours) that calls run-hidden.vbs
    - Never modifies main.js itself; that is the task's job

    The task stores the ABSOLUTE path of run-hidden.vbs (Windows Scheduler needs
    it), but the VBS resolves the .ps1 relative to itself, so moving the folder
    afterwards only requires re-running this installer.
#>

[CmdletBinding()]
param(
    [string]$TaskName = 'DSH-PersistSidebarSession',
    [int]$RepeatHours = 6,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$here = $PSScriptRoot
$vbs  = Join-Path $here 'run-hidden.vbs'
$ps1  = Join-Path $here 'patch-sidebar-session.ps1'

function Fail([string]$msg) { Write-Error $msg; exit 1 }
function Info([string]$msg) { Write-Host $msg }

# --- 1. prerequisites ---------------------------------------------------------
Info 'Checking prerequisites...'
foreach ($f in @($vbs, $ps1)) {
    if (-not (Test-Path -LiteralPath $f)) { Fail "Missing required file: $f" }
}
try { $null = Get-Command wscript.exe -ErrorAction Stop } catch { Fail 'wscript.exe not found (Windows Script Host unavailable)' }

$principal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
$isAdmin = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
Info ("Administrator: " + $isAdmin)

# --- 2. locate DSH main.js ----------------------------------------------------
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
if (-not $mainJs) { Fail 'DSH main.js not found. Install DSH first, or pass a path via -MainJs in the patch script.' }
Info ("DSH main.js: " + $mainJs)

# --- 3. read file and verify the stock line -----------------------------------
$text = [System.IO.File]::ReadAllText($mainJs, [System.Text.UTF8Encoding]::new($false))
$stockLine = 'partition = `dsh-sidebar-browser-${randomUUID()}`;'
$marker = 'persist:dsh-sidebar-browser-'
if ($text.Contains($marker)) {
    Info 'main.js is already patched.'
} else {
    $count = [regex]::Matches($text, [regex]::Escape($stockLine)).Count
    if ($count -eq 0) { Fail 'Stock line not found and no patch marker. DSH version may be incompatible.' }
    if ($count -ne 1) { Fail "Expected exactly 1 stock line, found $count. Refusing to proceed." }
    Info 'Stock line found exactly once; patch is safe to apply.'
}

# --- 4. write-permission probe -------------------------------------------------
# Try opening for append without saving; if this throws, the task would fail too.
try {
    $stream = [System.IO.File]::Open($mainJs, 'Open', 'Write', 'None')
    $stream.Close()
    Info 'Write permission: OK'
} catch {
    Fail "No write permission on main.js: $($_.Exception.Message). Re-run installer as Administrator."
}

# --- 5. existing task ----------------------------------------------------------
$existing = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
if ($existing -and -not $Force) {
    Fail "Task '$TaskName' already exists. Use -Force to replace it."
}

# --- 6. create task ------------------------------------------------------------
Info ("Creating task '$TaskName' ...")
if ($existing) { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false }

$action = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ('"' + $vbs + '"')
$triggers = @(
    (New-ScheduledTaskTrigger -AtLogOn),
    (New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Hours $RepeatHours))
)
$principalObj = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -Hidden -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $triggers -Principal $principalObj -Settings $settings -Description "Re-apply DSH persistent sidebar session patch" | Out-Null

Info 'Task created.'
Info "  Logon trigger + every $RepeatHours hours"
Info "  Action: wscript.exe `"$vbs`""
Info ''
Info 'Done. The patch itself will be applied by the task at the next trigger.'
Write-Host ("To apply immediately: schtasks /Run /TN `"" + $TaskName + "`"")
