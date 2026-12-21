# Sunuma hazır tam sürüm — kısa tasarım

## Amaç ve neden
ErişimKolay bir okul projesi; kullanıcı (proje sahibi) kendi bilgisayarından hocaya sunacak. Senaryo: BASLAT.cmd ile tam sürümü açar, kendi sitesinin (ör. tripyon.com) adresini yazar, hataları görür ve nasıl düzelteceğini anlar. Bugün adres kutusu ikinci planda, rapor teknik (CSS seçicileri, "kural/öğe" dili) ve gereksiz "tarama sınırlı" uyarısı veriyor; yalnızca tek sayfa taranıyor.

## Hedefler
1. Açılış ekranı adres kutusuyla başlar; deneme sayfaları, kod kontrolü, yer imi "Diğer araçlar" bölümüne iner.
2. Rapor başında özet: puan, "Önce bunları düzelt" (en önemli 3 sorun), "Kimler etkileniyor".
3. Sorunlu öğe insan diliyle tarif edilir ("'Keşfet' yazan düğme"), ekran görüntüsü doğrudan görünür; seçici "teknik ayrıntı"da.
4. "Tarama sınırlı" uyarısı yalnızca sayfa gerçekten eksik yüklendiyse (yükleme zaman aşımı, çok az metin, ana belge sorunları); güvenlik için engellenen GET dışı istekler sessiz not olur.
5. İsteğe bağlı "Diğer sayfaları da tara": ana sayfadaki aynı siteye ait bağlantılardan en fazla 5 sayfa, sayfa başına özet. Varsayılan kapalı.
6. Web sürümünde (GitHub Pages) adres kutusu görünür; tarama denenirse "bu özellik bilgisayara kurulan sürümde çalışır" açıklaması ve zip bağlantısı.
7. İnternet yokken deneme sayfaları çalışmaya devam eder (zaten çalışıyor; açılış ekranında bağlantı olarak durur).

## Hedef olmayanlar
Bulut tarama sunucusu, tarayıcı eklentisi, çok kullanıcılı/herkese açık hizmet, kötüye kullanım sınırları, hesap/oturum.

## Kısıtlar
- Deney modu ve onun 36 kuralı değişmez (araştırma tutarlılığı).
- Mevcut güvenlik önlemleri (sandbox, ölü vekil, DNS sabitleme, bütçeler) korunur; çoklu sayfa taraması aynı bütçe ve doğrulamalardan geçer, yalnızca aynı alan adına izin verir.
- Bağımlılık eklenmez; mevcut tasarım sistemi (stil.css) kullanılır.
- Testler (`npm test`) ve sitenin kendi axe denetimi temiz kalır.

## Yaklaşımlar
- **Tam sürümü sunuma hazırlamak (seçilen):** motor zaten link tarıyor; eksik olan arayüz ve rapor dili. Sunum kullanıcının bilgisayarında yapılacağı için yeterli.
- Bulut tarama sunucusu (Render ücretsiz): "herkes kullanabilsin" için düşünülmüştü; okul sunumu için gereksiz maliyet ve karmaşa. Elendi.
- Tarayıcı eklentisi: kurulum ve mağaza onayı gerektirir; sunum senaryosuna katkısı yok. Elendi.

## Kullanıcının kararları
Yaklaşım ve yukarıdaki 7 madde onaylandı (2026-12-21). Çoklu sayfa taraması varsayılan kapalı, en fazla 5 sayfa.

## Uygulayıcıya kalanlar
- "Kimler etkileniyor" eşlemesi (kural → etkilenen gruplar) ve öğe tarifinin nasıl üretileceği (görünen metin, alt, aria-label, title, value, rol).
- Puan hesabı mevcut "uygulanabilen kurallarda sorunsuz oranı" ile aynı kalır.
- Çoklu sayfa bağlantı seçimi: aynı köken, `#`, `mailto:`, dosya uzantıları (pdf, jpg…) hariç, tekrarlar elenmiş ilk 5.
