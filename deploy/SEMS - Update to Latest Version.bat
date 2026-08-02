@echo off
setlocal enabledelayedexpansion
title SEMS - Updating to Latest Version
cd /d "%~dp0.."

set "REPO_URL=https://github.com/manojramakrishnan/eschoolhub.git"

echo ============================================
echo   School Management System - Update
echo ============================================
echo.

REM --- 1. Make sure Git is installed ---
where git >nul 2>&1
if errorlevel 1 goto nogit
goto checkrepo

:nogit
echo Git was not found on this computer.
echo.
echo Getting updates from GitHub needs Git installed once.
echo Opening the download page for you now...
start https://git-scm.com/downloads
echo After installing Git, restart your computer once,
echo then double-click this icon again.
pause
exit /b 1

REM --- 2. Make sure this folder is actually a clone of the repo ---
:checkrepo
git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 goto notarepo
goto dogitpull

:notarepo
echo This folder was not set up from GitHub, so it can't be auto-updated.
echo.
echo To switch to an auto-updatable copy, close this window and run,
echo from a Command Prompt, in the folder where you want the project:
echo.
echo     git clone %REPO_URL%
echo.
echo Then use the new "eschoolhub" folder from now on ^(see README.md^).
pause
exit /b 1

:dogitpull
echo Checking Docker is available for the safety backup...
where docker >nul 2>&1
if errorlevel 1 goto skipbackup
docker info >nul 2>&1
if errorlevel 1 goto skipbackup

echo Taking a database backup before updating, please wait...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\scripts\backup-db.ps1"
goto pullcode

:skipbackup
echo Docker/database is not currently running - skipping pre-update backup.
echo (Take a manual backup later once the app is running, if you want one for this point in time.)

:pullcode
echo.
echo Fetching the latest code from GitHub...
git pull
if errorlevel 1 (
    echo.
    echo The update could not be completed automatically.
    echo This usually means there are local changes to project files that
    echo conflict with the update. Please contact your developer for help,
    echo or run "git status" from a Command Prompt in this folder to see details.
    pause
    exit /b 1
)

echo.
echo Code updated. Rebuilding and restarting the application...
where docker >nul 2>&1
if errorlevel 1 goto nodockerforbuild
docker info >nul 2>&1
if errorlevel 1 goto nodockerforbuild

docker compose up -d --build
if errorlevel 1 (
    echo.
    echo The application code was updated, but restarting it failed.
    echo Please check the messages above, or contact support.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   Update complete! SEMS is running the latest version.
echo   Opening it in your browser...
echo ============================================
start http://localhost:3000
pause
exit /b 0

:nodockerforbuild
echo.
echo ============================================
echo   Code updated successfully.
echo   Docker Desktop is not running, so the app was not restarted.
echo   Use the "SEMS - Start" icon next time you want to run it.
echo ============================================
pause
