@echo off
setlocal enabledelayedexpansion
title SEMS - Starting Application
cd /d "%~dp0.."

echo ============================================
echo   School Management System - Starting Up
echo ============================================
echo.

where docker >nul 2>&1
if errorlevel 1 goto nodocker

docker info >nul 2>&1
if errorlevel 1 goto startdockerdesktop
goto dockerready

:nodocker
echo Docker Desktop was not found on this computer.
echo.
echo This app needs Docker Desktop installed once before it can run.
echo Opening the download page for you now...
start https://www.docker.com/products/docker-desktop/
echo After installing Docker Desktop, restart your computer once,
echo then double-click this icon again.
pause
exit /b 1

:startdockerdesktop
echo Docker Desktop is installed but not running yet.
echo Starting Docker Desktop now, this can take a minute...
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
    start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
) else (
    echo Could not find Docker Desktop automatically.
    echo Please start it yourself from the Start Menu.
)

set /a WAITED=0
:waitdocker
timeout /t 5 /nobreak >nul
docker info >nul 2>&1
if not errorlevel 1 goto dockerready
set /a WAITED+=5
if !WAITED! GEQ 180 goto dockertimeout
echo   still waiting for Docker Desktop... (!WAITED!s)
goto waitdocker

:dockertimeout
echo.
echo Docker Desktop is taking longer than expected to start.
echo Please open Docker Desktop manually, wait until it shows
echo "Docker Desktop is running", then run this icon again.
pause
exit /b 1

:dockerready
echo Docker is ready.
echo.

echo Starting School Management System...
echo (the very first start can take several minutes while everything is
echo  downloaded and prepared - later starts are much faster)
echo.
docker compose up -d --build
if errorlevel 1 goto startfailed
goto waitforapp

:startfailed
echo.
echo Something went wrong while starting the application.
echo Please check the messages above, or contact support with this window's text.
pause
exit /b 1

:waitforapp
echo.
echo Waiting for the application to finish starting...
set /a WAITED=0

:waitapp
set "STATUS="
for /f "delims=" %%A in ('curl -s -o nul -w "%%{http_code}" http://localhost:8080/api/auth/accounts 2^>nul') do set "STATUS=%%A"
if "!STATUS!"=="200" goto ready
set /a WAITED+=3
if !WAITED! GEQ 180 goto openbrowser
timeout /t 3 /nobreak >nul
goto waitapp

:ready
echo Application is ready!

:openbrowser
echo.
echo Opening School Management System in your browser...
start http://localhost:3000

echo.
echo ============================================
echo   SEMS is running. You can close this window.
echo   When you are done for the day, use the
echo   "SEMS - Stop (Backup First)" icon to shut down safely.
echo ============================================
pause
