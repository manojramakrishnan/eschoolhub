@echo off
title SEMS - Create Desktop Shortcuts
echo Creating desktop shortcuts for the School Management System...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0create-shortcuts.ps1"

echo.
echo All done! Close this window and use the new icons on your Desktop.
pause
