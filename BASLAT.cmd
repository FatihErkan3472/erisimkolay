@echo off
chcp 65001 >nul
cd /d "%~dp0"
title ErisimKolay sunucusu
node --version >nul 2>&1
if errorlevel 1 (
  echo.
  echo [HATA] Node.js bulunamadi.
  echo Node.js LTS surumunu https://nodejs.org adresinden kurup BASLAT.cmd'yi tekrar ac.
  echo.
  pause
  exit /b 1
)
if not exist "node_modules\playwright" (
  echo Ilk calistirma: gerekli paket kuruluyor...
  set "PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1"
  call npm install --no-audit --no-fund
)
rem Sunucu hazir olunca tarayiciyi kendisi acar (http://erisimkolay.localhost).
rem Tarama icin Microsoft Edge kullanilir; yoksa Google Chrome denenir.
set "ERISIM_AC=1"
node server.cjs
pause
