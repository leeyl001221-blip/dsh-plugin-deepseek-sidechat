' Portable, windowless launcher for patch-sidebar-session.ps1.
' Resolves the .ps1 relative to THIS file's own folder, so the whole folder can be
' moved or copied anywhere and the scheduled task still works.
Option Explicit

Dim shell, fso, here, scriptPath, command
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

here = fso.GetParentFolderName(WScript.ScriptFullName)
scriptPath = fso.BuildPath(here, "patch-sidebar-session.ps1")

command = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & scriptPath & """"

' 0 = hide window, False = do not wait
shell.Run command, 0, False
