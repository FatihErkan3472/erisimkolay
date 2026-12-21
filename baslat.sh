#!/bin/sh
# ErişimKolay tam sürüm — macOS ve Linux başlatıcısı. Kullanım: Terminal'de bu klasörde "sh baslat.sh"
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "[HATA] Node.js bulunamadı."
  echo "Node.js LTS sürümünü https://nodejs.org adresinden kurup bu komutu tekrar çalıştır."
  exit 1
fi
if [ ! -d "node_modules/playwright" ]; then
  echo "İlk çalıştırma: gerekli paket kuruluyor..."
  PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --no-audit --no-fund || exit 1
fi
# Bilgisayarda Microsoft Edge veya Google Chrome yoksa Playwright'ın kendi Chromium'u indirilir (bir kez).
if [ ! -d "/Applications/Google Chrome.app" ] && [ ! -d "/Applications/Microsoft Edge.app" ] \
   && ! command -v google-chrome >/dev/null 2>&1 && ! command -v microsoft-edge >/dev/null 2>&1; then
  echo "Edge veya Chrome bulunamadı; tarama için Chromium indiriliyor..."
  npx playwright install chromium || exit 1
fi
ERISIM_AC=1 node server.cjs
