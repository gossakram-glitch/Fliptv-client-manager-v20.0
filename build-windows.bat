@echo off
setlocal
cd /d "%~dp0"
title Client Manager - Windows x64 Build

echo.
echo ==========================================
echo   Client Manager - Windows x64 Build
echo ==========================================
echo.

if not exist "package.json" (
  echo ERROR: package.json not found.
  echo Put this BAT file in the project folder.
  pause
  exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js is not installed.
  echo Install Node.js LTS, then run this file again.
  pause
  exit /b 1
)

echo Node version:
node -v
echo.

echo [1/3] Installing dependencies...
call npm install --registry=https://registry.npmjs.org/
if errorlevel 1 (
  echo.
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo.
echo [2/3] Building Windows x64 installer...
call npx electron-builder --win nsis --x64
if errorlevel 1 (
  echo.
  echo ERROR: Windows build failed.
  pause
  exit /b 1
)

echo.
echo [3/3] Build finished.
echo.
echo Open the "dist" folder.
echo The installer should be there.
echo.
pause
endlocal
