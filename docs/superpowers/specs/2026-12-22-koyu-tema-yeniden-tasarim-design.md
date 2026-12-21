# Koyu tema ve animasyonlu yeniden tasarım — tasarım notu

Tarih: 2026-12-22 · Dal: `sunum-hazir` üzerinden yeni dal

## Amaç ve neden

ErişimKolay okul projesi olarak hocaya sunulacak. Araç artık işlevsel olarak hazır (adresle tarama, özet, çoklu sayfa). Görünüm ise sade bir "çalışma tezgâhı" gibi duruyor. Kullanıcı, sitenin "gerçek bir ürün" gibi profesyonel görünmesini; koyu renkli teknoloji havası ve animasyonlar istiyor. Başarı: ilk ekranda hocanın "bu gerçek bir ürün" demesi, ama aracın kendisinin erişilebilirlik testlerinden geçmeye devam etmesi.

## Hedefler

1. Ana sayfa, kural rehberi ve elle kontrol sayfası koyu temaya geçer (tek tema, geçiş düğmesi yok).
2. Ana sayfanın üst bölümü: büyük başlık + adres kutusu solda; sağda animasyonlu SVG "tarama" çizimi (bir sayfa taslağı üzerinde tarama çizgisi geçer, sorunlu öğeler kırmızı çerçeveyle işaretlenir, rozetler belirir). Dar ekranda çizim formun altına iner veya gizlenir.
3. Hareketler:
   - Bölümler kaydırıldıkça hafifçe belirir (IntersectionObserver ile sınıf eklenir; JS yoksa içerik zaten görünür).
   - Tarama sürerken `#scan-status` içinde canlı ilerleme göstergesi (dönen/akan çizgi).
   - Puan halkası 0'dan değerine dolar; özet sayıları sayarak gelir.
   - Düğmelerde ve kartlarda kısa, sakin geçişler (hover/focus).
4. Üst menü yarı saydam, kaydırınca belirginleşen yapışkan çubuk.
5. Altbilgi genişler: proje adı, sürüm, kullanılan standartlar (WCAG 2.2, Bakanlık A listesi), axe-core lisans notu.

## Hedef dışı

- Yeni bir JavaScript çatısı, derleme adımı veya dış CDN.
- Açık/koyu tema geçişi.
- Tarama mantığında, sunucuda veya rapor verisinde değişiklik.
- Deney modu (`deney.html`, kendi satır içi stili var) — araştırma tutarlılığı için olduğu gibi kalır.

## Anti-hedefler (çalışsa bile başarısızlık sayılır)

- Sayfanın kendi axe denetiminden (wcag2a/aa, 21a/aa, 22aa, best-practice) geçmemesi; özellikle koyu arka planda renk kontrastı hatası.
- "Hareketi azalt" ayarında animasyonların sürmesi.
- Yazdırılan / PDF raporun koyu çıkması (baskı beyaz ve okunaklı kalır).
- Klavye odağının koyu zeminde görünmez olması.
- Hazır "yapay zekâ sitesi" klişeleri: mor-pembe degrade yazılar, bulanık renk lekeleri, parlayan cam kartlar yığını.

## Kısıtlar

- CSP: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:` — her şey yerel.
- İnternetsiz çalışma (sunum kendi bilgisayarında).
- Mevcut kimlikler ve sınıflar korunur (`#scan-form`, `#site-url`, `#scan-button`, `#cok-sayfa`, `#scan-demo`, `#scan-results`, `#scan-status`, `#diger-araclar`, `.ozet`, `.oge-tarif`, `.site-ozeti`, `figure.oge-gorsel` …); mevcut 37 test geçmeye devam eder.
- Yazı tipleri yerel: Atkinson Hyperlegible Next (gövde) ve IBM Plex Mono (kod, sayılar).
- Önem renkleri (kritik/yüksek/orta/düşük) koyu zeminde AA kontrastla yeniden ayarlanır.
- `og-gorsel.png` ve favicon yeni renklere uyarlanabilir (isteğe bağlı).

## Yaklaşımlar

1. **Yerinde koyu tema (seçilen).** `stil.css` yeni tasarım değişkenleriyle baştan yazılır; HTML'de yalnızca üst bölüm (SVG çizim), altbilgi ve hareket için küçük eklemeler. Saf CSS animasyonları + kısa bir `hareket.js` (görünürlük, sayaç). Bedeli düşük, testler korur.
2. React/Vite ile yeniden yazım — daha zengin animasyon kütüphaneleri, ama derleme adımı, zip ve internetsiz çalışma bozulur, testler yeniden yazılır. Reddedildi.
3. Açık/koyu tema geçişi — iki temanın kontrastı ayrı ayrı tutturulmalı; kullanıcı koyu istedi. Reddedildi.

Kullanıcı yönü seçti ("koyu renkli teknoloji havası"), uygulama biçimini bana bıraktı ("sen seç").

## Benim kararlarım (kullanıcı kontrol edebilir)

- Renk: çok koyu lacivert-gri zemin (ör. `#0b1020` civarı), bir katman açık yüzeyler, tek vurgu rengi camgöbeği/elektrik mavisi; başarı yeşili, sorun kırmızısı/turuncusu. Degrade yalnızca üst bölümde çok hafif ızgara/ışık olarak.
- Kod düzenleyici zaten koyu; yeni temaya uyumlu hale gelir.
- `design-system/erisimkolay/MASTER.md` güncellenir: eski "koyu hero ve giriş animasyonu yok" kuralı kullanıcının kararıyla kaldırılır, yeni renk tablosu ve kontrast oranları yazılır.
- Yeni test: arayüz testine "hareketi azalt" kipinde animasyon süresinin ~0 olduğu ve baskı kipinde arka planın beyaz olduğu kontrolleri eklenir.

## Uygulayıcıya bırakılanlar

Tam renk değerleri (kontrast oranları doğrulanarak), SVG çizimin ayrıntısı, animasyon süreleri ve gecikmeleri, kart/tablo/rozet ayrıntıları, rehber ve elle kontrol sayfalarının yerleşim düzeltmeleri.
