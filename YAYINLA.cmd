@echo off
cd /d "%~dp0"
rem Siteyi gunceller: tam surum zip'ini yeniden uretir, degisiklikleri GitHub'a gonderir.
call npm run -s paket
if errorlevel 1 goto hata
if exist "ALAN-ADI.txt" copy /y "ALAN-ADI.txt" "CNAME" >nul
git add -A
git diff --cached --quiet
if not errorlevel 1 (
  echo Degisiklik yok, gonderilecek bir sey yok.
  goto son
)
git commit -q -m "Siteyi guncelle"
git push -q
if errorlevel 1 goto hata
echo Gonderildi. Site birkac dakika icinde guncellenir.
goto son
:hata
echo [HATA] Islem tamamlanamadi. Yukaridaki mesaja bak.
:son
pause
