# Creates Desktop shortcuts so the client never has to open this folder
# (or a terminal) again after the first setup.

$WshShell = New-Object -ComObject WScript.Shell
$Desktop = [Environment]::GetFolderPath('Desktop')
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

$StartShortcut = $WshShell.CreateShortcut("$Desktop\SEMS - Start.lnk")
$StartShortcut.TargetPath = Join-Path $ScriptDir "SEMS - Start.bat"
$StartShortcut.WorkingDirectory = $ScriptDir
$StartShortcut.IconLocation = "shell32.dll,137"
$StartShortcut.Description = "Start the School Management System"
$StartShortcut.Save()

$StopShortcut = $WshShell.CreateShortcut("$Desktop\SEMS - Stop (Backup First).lnk")
$StopShortcut.TargetPath = Join-Path $ScriptDir "SEMS - Stop (Backup First).bat"
$StopShortcut.WorkingDirectory = $ScriptDir
$StopShortcut.IconLocation = "shell32.dll,27"
$StopShortcut.Description = "Safely stop the School Management System (backs up data first)"
$StopShortcut.Save()

$UpdateShortcut = $WshShell.CreateShortcut("$Desktop\SEMS - Update to Latest Version.lnk")
$UpdateShortcut.TargetPath = Join-Path $ScriptDir "SEMS - Update to Latest Version.bat"
$UpdateShortcut.WorkingDirectory = $ScriptDir
$UpdateShortcut.IconLocation = "shell32.dll,44"
$UpdateShortcut.Description = "Pull the latest code from GitHub and restart the application"
$UpdateShortcut.Save()

Write-Host ""
Write-Host "Desktop shortcuts created:"
Write-Host "  - SEMS - Start"
Write-Host "  - SEMS - Stop (Backup First)"
Write-Host "  - SEMS - Update to Latest Version"
Write-Host ""
Write-Host "You can now use those icons on the Desktop from now on."

