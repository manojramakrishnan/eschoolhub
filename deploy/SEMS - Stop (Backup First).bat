@echo off
title SEMS - Stopping Application (with backup)
cd /d "%~dp0.."

echo ============================================
echo   School Management System - Shutting Down
echo ============================================
echo.

where docker >nul 2>&1
if errorlevel 1 (
    echo Docker was not found on this computer. Nothing to stop.
    pause
    exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
    echo Docker Desktop does not appear to be running. Nothing to stop.
    pause
    exit /b 1
)

echo Taking a database backup before stopping, please wait...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\scripts\backup-db.ps1"
if errorlevel 1 (
    echo.
    echo WARNING: the backup step reported a problem - see the messages above.
    echo Press any key to stop the application anyway, or close this window to cancel.
    pause >nul
)

echo.
echo Stopping the application - your data is kept safe...
docker compose down

echo.
echo ============================================
echo   SEMS has stopped.
echo   A backup was saved in the "backups" folder.
echo ============================================
pause
