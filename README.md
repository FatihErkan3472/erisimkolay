# ErişimKolay

Türkçe web erişilebilirliği kontrol aracı (öğrenci araştırma projesi). Bir sayfayı axe-core ile 60 kurala göre tarar. Her bulgu için Türkçe açıklama, hatalı ve doğru kod örneği, WCAG maddesi ve Aile ve Sosyal Hizmetler Bakanlığı **A seviyesi kontrol listesindeki** karşılığı gösterilir.

**Web sürümü:** https://fatiherkan3472.github.io/erisimkolay/

## Neler yapar?

| Özellik | Web sürümü | Tam sürüm |
|---|:-:|:-:|
| Hatalı ve düzeltilmiş deneme sayfalarını tarama, önce/sonra karşılaştırması | ✓ | ✓ |
| Yer imiyle açık olan herhangi bir sayfayı tarama (giriş gerektiren sayfalar dahil) | ✓ | ✓ |
| Kendi HTML kodunu kontrol etme (bulguların satır numarasıyla) | ✓ | ✓ |
| Kural rehberi, elle kontrol listesi (31 Bakanlık kriteri), PDF/JSON/CSV rapor, tarama geçmişi | ✓ | ✓ |
| Adres yazarak tarama ve sorunlu öğelerin ekran görüntüsü | | ✓ |
| Deney modu (Türkçe rehber ile standart teknik raporu karşılaştıran kullanıcı çalışması) | | ✓ |

Web sürümünde hiçbir sayfa içeriği bir sunucuya gönderilmez. Fontlar ve kontrol motoru sitenin kendisinden yüklenir.

## Tam sürümü çalıştırma

Gerekenler: [Node.js](https://nodejs.org) 20 veya üstü, Microsoft Edge ya da Google Chrome.

- **Windows:** `BASLAT.cmd` dosyasına çift tıkla. Tarayıcıda http://erisimkolay.localhost açılır.
- **macOS / Linux:** Terminal'de `sh baslat.sh` yaz. Tarayıcıda http://localhost:8765 (ya da http://localhost) açılır.

Sunucu yalnızca `127.0.0.1` adresini dinler. Adres taramasında özel ağ adresleri (IPv4 ve IPv6) engellenir; her istek DNS çözümüne sabitlenir.

## Geliştirme

```sh
npm install          # PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 ile kurulursa bilgisayardaki Edge/Chrome kullanılır
npm test             # kural tutarlılığı, ağ güvenliği, yardımcılar ve gerçek tarayıcıyla tarama testleri
npm start            # yerel sunucu
npm run paket        # erisimkolay-tam-surum.zip dosyasını depodaki dosyalardan yeniden üretir
```

**Önemli:** Tam sürüme giren bir dosyayı değiştirdiysen, commit atmadan önce `npm run paket` çalıştır. Web sürümündeki "Tam sürümü indir" bağlantısı bu zip'i indirir.

### Dosyalar

| Dosya | Görevi |
|---|---|
| `kurallar.js` | Kuralların Türkçe açıklamaları, kod örnekleri, WCAG maddeleri ve Bakanlık eşlemesi. Kural listesinin tek kaynağıdır. |
| `ortak.js` | Sürüm numarası (`SURUM`), ortak arayüz yardımcıları, rapor doğrulama, satır numarası işaretleme |
| `index.html` | Tarama, kod kontrolü, yer imi, rapor ve geçmiş |
| `rehber.html` | Kural rehberi (`?ara=` ile arama yapılabilir) |
| `elle-kontrol.html` | 31 Bakanlık kriteri için elle kontrol listesi |
| `deney.html` | Deney modu (yalnızca tam sürümde) |
| `yer-imi.js` | Yer imiyle başka sayfalarda çalışan betik |
| `tarayici-tarama.js` | Web sürümünde kodu yalıtılmış bir çerçevede tarar |
| `scanner.cjs`, `server.cjs` | Tam sürümün tarayıcı motoru (Playwright) ve yerel sunucusu |
| `araclar/paketle.cjs` | Tam sürüm zip'ini üretir |
| `test/` | `node --test` testleri |

### Kural eklerken

1. `kurallar.js` içinde `explanations`, `ruleNames` ve `bakanlikMap` alanlarına kuralı ekle.
2. `yer-imi.js` içindeki `KURALLAR` listesine aynı kimliği ekle.
3. `npm test` çalıştır. Test, kural listelerinin birbiriyle aynı olduğunu ve düzeltilmiş deneme sayfasının bütün kurallardan geçtiğini denetler.

Deney modu, araştırma süresince sonuçlar karşılaştırılabilir kalsın diye sabit 36 kuralla çalışır (`scanner.cjs` → `DENEY_KURALLARI`). Kural eklemek deney modunu etkilemez.

## Sınırlar

Otomatik kontroller erişilebilirlik sorunlarının yalnızca bir kısmını bulur. Bu araç resmî uygunluk tespiti yapmaz ve Erişilebilirlik Logosu başvurusunun yerine geçmez. Bakanlık kontrol listesi: [aile.gov.tr](https://www.aile.gov.tr/eyhgm/sayfalar/erisilebilirlik/).

## Lisanslar

- Kontrol motoru [axe-core](https://github.com/dequelabs/axe-core): MPL 2.0 (`vendor/AXE-LICENSE.txt`)
- Atkinson Hyperlegible Next ve IBM Plex Mono fontları: SIL Open Font License 1.1 (`fonts/OFL-*.txt`)
