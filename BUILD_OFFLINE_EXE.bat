@echo off
title MY SMART SCHOOL - Windows x64 NSIS Installer Builder
color 0A

echo ============================================================
echo   MY SMART SCHOOL - WINDOWS x64 NSIS INSTALLER BUILDER
echo   (4 GB RAM Safe Mode + Official NSIS Cache Reuse)
echo ============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed on this computer!
    echo Please install Node.js 20/22 LTS from https://nodejs.org/ and try again.
    pause
    exit /b 1
)

REM Optimize memory & DNS for 4 GB RAM Windows PCs
set NODE_OPTIONS=--max-old-space-size=2048 --dns-result-order=ipv4first
set RAYON_NUM_THREADS=2
set UV_THREADPOOL_SIZE=2

echo [1/3] Installing compatible packages (npm install)...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed. Check the message above.
    pause
    exit /b 1
)

echo.
echo [2/3] Checking TypeScript types (npm run lint)...
call npm run lint
if %errorlevel% neq 0 (
    echo [ERROR] TypeScript lint check failed. Check the message above.
    pause
    exit /b 1
)

echo.
echo [3/3] Building production app and Windows x64 NSIS Setup Installer (.exe)...
call npm run build:installer
if %errorlevel% neq 0 (
    echo [ERROR] Windows NSIS Installer build failed. Check the message above.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   SUCCESS! Real Windows x64 NSIS Setup Installer is ready!
echo ============================================================
echo.
echo Check the "release" folder for:
echo   release\MY-SMART-SCHOOL-Setup-[version].exe
echo.
echo Run this Setup EXE on any Windows x64 computer to install
echo MY SMART SCHOOL (100%% Offline, all student data preserved).
echo.
pause
