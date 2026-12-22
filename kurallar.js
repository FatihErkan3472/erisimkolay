// ErişimKolay kural açıklamaları — index.html ve deney.html ortak kullanır.
// [başlık, neden önemli, öneri, hatalı kod, doğru kod, WCAG maddesi]
const explanations={
 'document-title':['Sayfa başlığı eksik','Sekmeler arasında sayfayı ayırt etmek zorlaşır; ekran okuyucu sayfa açıldığında ilk olarak başlığı okur.','head bölümüne sayfayı tanımlayan bir title ekle.','<head>\n  <meta charset="utf-8">\n</head>','<head>\n  <meta charset="utf-8">\n  <title>Siparişlerim — Örnek Mağaza</title>\n</head>','WCAG 2.4.2 Sayfa Başlığı (A)'],
 'html-has-lang':['Sayfanın dili belirtilmemiş','Ekran okuyucu yanlış dilin telaffuzunu kullanabilir; Türkçe metin İngilizce gibi okunabilir.','Türkçe sayfalarda html etiketine lang="tr" ekle.','<html>','<html lang="tr">','WCAG 3.1.1 Sayfanın Dili (A)'],
 'html-lang-valid':['Dil kodu geçerli değil','Yardımcı teknolojiler sayfanın dilini anlayamayabilir.','tr, en veya en-US gibi geçerli bir dil kodu kullan.','<html lang="turkce">','<html lang="tr">','WCAG 3.1.1 Sayfanın Dili (A)'],
 'image-alt':['Görselin metin alternatifi eksik','Görseldeki anlam ekran okuyucuya aktarılamaz; çoğu zaman dosya adı okunur.','Anlamlı görsele açıklayıcı alt ekle; yalnızca dekoratif görselde alt="" kullan.','<img src="kampanya.jpg">','<img src="kampanya.jpg" alt="Tüm ayakkabılarda %30 indirim">\n<!-- Süs görseli: -->\n<img src="cizgi.png" alt="">','WCAG 1.1.1 Metin Dışı İçerik (A)'],
 'button-name':['Düğmenin erişilebilir adı eksik','Kullanıcı düğmenin ne yaptığını anlayamaz; ekran okuyucu yalnızca "düğme" der.','Düğmeye görünür metin ekle. Yalnızca simge varsa aria-label kullan.','<button><svg>…</svg></button>','<button aria-label="Sepete ekle"><svg aria-hidden="true">…</svg></button>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'link-name':['Bağlantının erişilebilir adı eksik','Kullanıcı bağlantının nereye gittiğini anlayamaz.','Bağlantıya hedefini açıklayan metin ekle. Simge bağlantılarında aria-label kullan.','<a href="/sepet"><i class="icon-cart"></i></a>','<a href="/sepet" aria-label="Sepetim"><i class="icon-cart" aria-hidden="true"></i></a>','WCAG 2.4.4 Bağlantı Amacı (A), 4.1.2 (A)'],
 'label':['Form alanının etiketi eksik','Kullanıcı hangi bilgiyi girmesi gerektiğini anlayamaz. Yanındaki metin görsel olarak etiket gibi dursa da alana bağlı değildir. Yer tutucu (placeholder) metin de yazmaya başlayınca kaybolduğu için iyi bir etiket değildir.','label etiketini for ve input id değerleriyle ilişkilendir.','<p>E-posta adresi</p>\n<input type="email">','<label for="eposta">E-posta adresi</label>\n<input id="eposta" type="email">','WCAG 1.3.1 Bilgi ve İlişkiler (A), 4.1.2 (A)'],
 'color-contrast':['Yazı ile arka planın kontrastı yetersiz','Az gören kişiler ve güneş altında telefon kullananlar yazıyı okumakta zorlanır.','Renkleri koyulaştır. Normal metinde en az 4,5:1; büyük metinde en az 3:1 kontrast hedefle.','<p style="color:#aaaaaa;background:#ffffff">','<p style="color:#595959;background:#ffffff"> <!-- 7:1 -->','WCAG 1.4.3 Minimum Kontrast (AA)'],
 'empty-heading':['Başlık etiketi boş','Ekran okuyucu kullanıcıları başlıklar arasında gezinerek sayfayı tarar; boş başlık bu gezinmeyi bozar.','Başlığa içerik ekle veya görsel boşluk için başlık etiketi yerine CSS kullan.','<h2></h2>','<h2>Kargo seçenekleri</h2>','İyi uygulama (WCAG 1.3.1 ile ilişkili)'],
 'heading-order':['Başlık düzeyleri atlanmış','Başlık yapısı içindekiler tablosu gibi kullanılır; h2\'den h4\'e atlamak bölümler arasındaki ilişkiyi belirsizleştirir.','Düzeyleri sırayla kullan. Görünüm için başlık düzeyini değil CSS\'i değiştir.','<h2>Ürünler</h2>\n<h4>Ayakkabılar</h4>','<h2>Ürünler</h2>\n<h3>Ayakkabılar</h3>','İyi uygulama'],
 'page-has-heading-one':['Sayfada ana başlık (h1) yok','Kullanıcı sayfanın ana konusuna doğrudan atlayamaz.','Sayfanın ana konusunu anlatan tek bir h1 ekle.','<div class="baslik">Hakkımızda</div>','<h1>Hakkımızda</h1>','İyi uygulama'],
 'select-name':['Açılır listenin etiketi eksik','Kullanıcı listeden neyin seçileceğini anlayamaz.','select öğesini bir label ile ilişkilendir.','<select>\n  <option>İstanbul</option>\n</select>','<label for="il">Teslimat ili</label>\n<select id="il">\n  <option>İstanbul</option>\n</select>','WCAG 1.3.1 (A), 4.1.2 (A)'],
 'input-image-alt':['Görsel düğmenin açıklaması eksik','type="image" bir düğmedir; açıklama olmadan ne yaptığı anlaşılmaz.','alt niteliğine düğmenin yaptığı işi yaz.','<input type="image" src="ara.png">','<input type="image" src="ara.png" alt="Ara">','WCAG 1.1.1 (A), 4.1.2 (A)'],
 'meta-viewport':['Yakınlaştırma engellenmiş','Az gören kişiler mobilde metni büyütemez.','user-scalable=no ve küçük maximum-scale değerlerini kaldır.','<meta name="viewport" content="width=device-width, user-scalable=no">','<meta name="viewport" content="width=device-width, initial-scale=1">','WCAG 1.4.4 Metnin Yeniden Boyutlandırılması (AA)'],
 'frame-title':['İç çerçevenin (iframe) başlığı eksik','Ekran okuyucu kullanıcısı çerçevenin içinde ne olduğunu bilmeden içine girmek zorunda kalır.','iframe öğesine içeriğini anlatan bir title ekle.','<iframe src="https://maps.example/…"></iframe>','<iframe src="https://maps.example/…" title="Mağaza konumu haritası"></iframe>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'list':['Liste yapısı hatalı','ul/ol içinde li dışında öğe olunca ekran okuyucu liste uzunluğunu ve öğeleri yanlış bildirir.','ul ve ol öğelerinin doğrudan çocukları yalnızca li olsun.','<ul>\n  <div>Ücretsiz kargo</div>\n</ul>','<ul>\n  <li>Ücretsiz kargo</li>\n</ul>','WCAG 1.3.1 Bilgi ve İlişkiler (A)']
};
const ruleNames={'document-title':'Sayfa başlığı','html-has-lang':'Sayfa dili','html-lang-valid':'Geçerli dil kodu','image-alt':'Görsel açıklaması','button-name':'Düğme adı','link-name':'Bağlantı adı','label':'Form etiketi','color-contrast':'Renk kontrastı','empty-heading':'Boş başlık','heading-order':'Başlık sırası','page-has-heading-one':'Ana başlık (h1)','select-name':'Açılır liste adı','input-image-alt':'Görsel düğme açıklaması','meta-viewport':'Yakınlaştırma izni','frame-title':'İç çerçeve başlığı','list':'Liste yapısı'};
const impacts={critical:'Kritik',serious:'Yüksek',moderate:'Orta',minor:'Düşük'};

// Aile ve Sosyal Hizmetler Bakanlığı "Web Siteleri ve Mobil Uygulamaların Erişilebilirliği Kontrol Listesi - A Seviyesi"
// (V2.2.30.01, Ankara 2026; WCAG 2.2 A, 31 başarı kriteri, 126 soru). [BK no, başlık, WCAG no, elle kontrol notu]
const bakanlikSurum='V2.2.30.01 (2026)';
const bakanlikBK=[
 [1,'Metinsel Olmayan İçerik','1.1.1','Alt metinler görselin anlamını gerçekten anlatıyor mu? Dekoratif görseller alt="" mi? CAPTCHA için alternatif var mı?'],
 [2,'Sadece Ses ve Sadece Video (Önceden Kaydedilmiş)','1.2.1','Ses kayıtları için metin dökümü, sessiz videolar için metin veya sesli anlatım var mı?'],
 [3,'Altyazılar (Önceden Kaydedilmiş)','1.2.2','Önceden kaydedilmiş videolarda konuşmaları ve önemli sesleri veren doğru altyazı var mı?'],
 [4,'Sesli Betimleme veya Medya Alternatifi (Önceden Kaydedilmiş)','1.2.3','Videoda yalnızca görüntüyle verilen bilgiler sesli betimleme veya metinle de sunuluyor mu?'],
 [5,'Bilgi ve İlişkiler','1.3.1','Veri tabloları th ile, ilişkili form alanları fieldset/legend ile, gezinti bölümü nav ile işaretli mi? Vurgular yalnızca görsel biçimle mi verilmiş?'],
 [6,'Anlamlı Sıralama','1.3.2','CSS kapatıldığında içerik anlamlı bir sırada okunuyor mu?'],
 [7,'Duyusal Özellikler','1.3.3','Talimatlar yalnızca renk, şekil veya konuma ("sağdaki yeşil düğme") dayanmıyor mu?'],
 [8,'Renk Kullanımı','1.4.1','Hata, zorunlu alan veya seçili durum yalnızca renkle mi gösteriliyor?'],
 [9,'Ses Kontrolü','1.4.2','3 saniyeden uzun, kendiliğinden başlayan ses durdurulabiliyor mu?'],
 [10,'Klavye Erişimi','2.1.1','Menü, düğme, form, medya oynatıcı ve diyaloglar yalnızca klavyeyle (Tab, Enter, Boşluk, oklar) kullanılabiliyor mu?'],
 [11,'Klavye Kilitlenmesinin Olmaması','2.1.2','Klavyeyle girilen bir bileşenden (açılır pencere, harita, gömülü içerik) yine klavyeyle çıkılabiliyor mu?'],
 [12,'Klavye Kısayolları','2.1.4','Tek karakterli kısayollar kapatılabiliyor, değiştirilebiliyor veya yalnızca odaktayken mi çalışıyor?'],
 [13,'Zaman Kontrolü','2.2.1','Süre sınırı olan işlemlerde kullanıcı süreyi uzatabiliyor veya kapatabiliyor mu?'],
 [14,'Duraklatma, Durdurma, Gizleme','2.2.2','5 saniyeden uzun kayan veya kendiliğinden güncellenen içerik (slayt gösterisi, haber bandı) durdurulabiliyor mu?'],
 [15,'Üç Kere veya Aşağısı Yanıp Sönme Eşiği','2.3.1','Saniyede 3 kereden fazla yanıp sönen içerik var mı?'],
 [16,'Tekrarlanan Blokların Atlanabilmesi','2.4.1','"Ana içeriğe geç" bağlantısı veya başlık/landmark yapısıyla tekrar eden menüler atlanabiliyor mu?'],
 [17,'Sayfa / Ekran Başlığı','2.4.2','Başlık sayfanın konusunu açık ve ayırt edici biçimde anlatıyor mu? (Başlığın varlığı otomatik kontrol edilir.)'],
 [18,'Odaklama Sırası','2.4.3','Tab ile gezinirken odak mantıklı bir sırada ilerliyor mu?'],
 [19,'Bağlantının Maksadı','2.4.4','"Tıklayın", "devamı" gibi bağlantıların amacı metinden veya bağlamından anlaşılıyor mu? (Adı olmayan bağlantılar otomatik bulunur.)'],
 [20,'İşaretçi Hareketleri','2.5.1','Kaydırma veya çok parmaklı hareket gerektiren işlevlerin tek dokunuşlu alternatifi var mı?'],
 [21,'İşaretçi İptali','2.5.2','İşlemler basıldığı anda değil bırakıldığında mı gerçekleşiyor; yanlışlıkla tetiklenme geri alınabiliyor mu?'],
 [22,'İsimlerin Kullanılan Etiketi İçermesi','2.5.3','Görünür etiketi olan bileşenlerin erişilebilir adı bu etiketi içeriyor mu? (Ör. "Ara" yazan düğmenin aria-label değeri.)'],
 [23,'Hareket ile Çalıştırma','2.5.4','Cihazı sallama veya eğme ile yapılan işlemlerin alternatifi var mı, bu özellik kapatılabiliyor mu?'],
 [24,'Varsayılan İçerik Dili','3.1.1','Otomatik kontrol edilir; sayfa dili içerikle uyumlu mu diye bir kez bak.'],
 [25,'Odaklanma Üzerine','3.2.1','Bir öğeye yalnızca odaklanınca sayfa kendiliğinden değişiyor veya açılır pencere çıkıyor mu?'],
 [26,'Girdi Üzerine','3.2.2','Bir seçim yapınca önceden haber verilmeden sayfa değişiyor veya form gönderiliyor mu?'],
 [27,'Tutarlı Yardım','3.2.6','İletişim, yardım veya sohbet bağlantıları her sayfada aynı sırada ve yerde mi?'],
 [28,'Hata Tanımlaması','3.3.1','Form hataları metinle, nedeni ve ilgili alanıyla birlikte bildiriliyor mu?'],
 [29,'Etiketler ve Talimatlar','3.3.2','Biçim kuralları (ör. GG.AA.YYYY) ve zorunlu alanlar önceden belirtiliyor mu? (Etiketin varlığı otomatik kontrol edilir.)'],
 [30,'Tekrarlanan Giriş','3.3.7','Aynı işlem içinde daha önce girilen bilgi yeniden isteniyor mu?'],
 [31,'İsim, Rol, Değer','4.1.2','Sekme, akordeon, açılır menü gibi özel bileşenlerin rolü ve durumu (açık/kapalı, seçili) ekran okuyucuya bildiriliyor mu? (Düğme, bağlantı, form alanı ve iframe adları otomatik kontrol edilir.)']
];
// Kural → [[BK no, [soru no]]]. Boş dizi: kural Bakanlık A listesinde yok.
const bakanlikMap={
 'image-alt':[[1,[3]]],
 'input-image-alt':[[1,[16]],[31,[124]]],
 'button-name':[[1,[16]],[31,[124]]],
 'link-name':[[19,[89,92]],[31,[124]]],
 'label':[[5,[39]],[29,[116]],[31,[124]]],
 'select-name':[[5,[39]],[29,[116]],[31,[124]]],
 'frame-title':[[31,[124]]],
 'list':[[5,[30]]],
 'empty-heading':[[5,[28]]],
 'heading-order':[[5,[28]]],
 'page-has-heading-one':[[5,[28]]],
 'document-title':[[17,[84]]],
 'html-has-lang':[[24,[104]]],
 'html-lang-valid':[[24,[104]]],
 'color-contrast':[],
 'meta-viewport':[]
};
function bakanlikText(id){
 const m=bakanlikMap[id];
 if(!m)return '';
 if(!m.length)return 'Bakanlık A seviyesi listesinde yok (WCAG AA önerisi).';
 return 'Bakanlık kontrol listesi: '+m.map(([bk,qs])=>`BK ${bk} ${bakanlikBK[bk-1][1]}${qs.length?` (Soru ${qs.join(', ')})`:''}`).join('; ');
}
// Bir rapordaki sonuçlara göre 31 kriterin durumu.
function bakanlikDurum(report){
 const has=(list,id)=>list.some(x=>(x.id||x)===id);
 return bakanlikBK.map(([bk,ad,wcag,not])=>{
  const ids=Object.keys(bakanlikMap).filter(id=>bakanlikMap[id].some(([b])=>b===bk)&&report.rules.includes(id));
  let durum='elle';
  if(ids.some(id=>has(report.violations,id)))durum='sorun';
  else if(ids.some(id=>has(report.incomplete,id)))durum='incele';
  else if(ids.some(id=>has(report.passes,id)))durum='gecti';
  else if(ids.length)durum='yok';
  return {bk,ad,wcag,not,ids,durum};
 });
}

// Sürüm 0.5: Bakanlık A listesindeki diğer kriterleri kapsayan 20 kural daha (hepsi WCAG 2.2 A).
Object.assign(explanations,{
 'th-has-data-cells':['Tablo başlığı hiçbir veri hücresine bağlı değil','Ekran okuyucu bir hücreyi okurken hangi başlığa ait olduğunu söyleyemez; tablo anlamsız sayılar dizisine dönüşür.','Her th öğesinin altında veya yanında ona ait veri hücreleri olsun; düzen için tablo kullanma.','<table>\n  <tr><th>Ürün</th><th>Fiyat</th></tr>\n</table>','<table>\n  <tr><th>Ürün</th><th>Fiyat</th></tr>\n  <tr><td>Kitap</td><td>120 TL</td></tr>\n</table>','WCAG 1.3.1 Bilgi ve İlişkiler (A)'],
 'td-headers-attr':['Tablo hücresinin headers değeri hatalı','headers niteliği aynı tabloda olmayan bir id gösteriyorsa hücre yanlış başlıkla ya da başlıksız okunur.','headers içindeki her id aynı tablodaki bir th öğesine ait olsun.','<td headers="fiyat-yok">120 TL</td>','<th id="fiyat">Fiyat</th>\n…\n<td headers="fiyat">120 TL</td>','WCAG 1.3.1 Bilgi ve İlişkiler (A)'],
 'listitem':['Liste öğesi bir listenin içinde değil','Tek başına duran li öğesini ekran okuyucu liste olarak tanımaz; kaç madde olduğu bildirilmez.','li öğelerini ul veya ol içine al.','<li>Ücretsiz kargo</li>','<ul>\n  <li>Ücretsiz kargo</li>\n</ul>','WCAG 1.3.1 Bilgi ve İlişkiler (A)'],
 'bypass':['Tekrarlanan menüleri atlama yolu yok','Klavye ve ekran okuyucu kullanıcıları her sayfada aynı menüyü baştan sona geçmek zorunda kalır.','Sayfa başına "Ana içeriğe geç" bağlantısı ekle ve ana içeriği main ile işaretle.','<body>\n  <div class="menu">…</div>\n  <div class="icerik">…</div>\n</body>','<body>\n  <a href="#ana">Ana içeriğe geç</a>\n  <nav>…</nav>\n  <main id="ana">…</main>\n</body>','WCAG 2.4.1 Blokları Atlama (A)'],
 'role-img-alt':['Görsel rolündeki öğenin açıklaması eksik','role="img" verilen öğe ekran okuyucuya görsel olarak bildirilir ama ne gösterdiği söylenmez.','aria-label veya aria-labelledby ile görselin anlamını yaz.','<div role="img" class="grafik"></div>','<div role="img" class="grafik" aria-label="2025 satışları: ilk çeyrekte %20 artış"></div>','WCAG 1.1.1 Metin Dışı İçerik (A)'],
 'svg-img-alt':['SVG görselin açıklaması eksik','role="img" taşıyan SVG ekran okuyucuya isimsiz bir görsel olarak gelir.','SVG içine title ekle veya aria-label kullan.','<svg role="img" viewBox="0 0 24 24">…</svg>','<svg role="img" viewBox="0 0 24 24" aria-label="Uyarı">…</svg>','WCAG 1.1.1 Metin Dışı İçerik (A)'],
 'object-alt':['Gömülü nesnenin metin alternatifi eksik','object ile eklenen içerik (PDF, eski oynatıcılar) ekran okuyucuya açıklamasız gelir.','object öğesine aria-label veya title ekle; mümkünse içeriğe bir de metin bağlantısı ver.','<object data="brosur.pdf"></object>','<object data="brosur.pdf" title="2026 ürün broşürü (PDF)"></object>','WCAG 1.1.1 Metin Dışı İçerik (A)'],
 'aria-required-attr':['Zorunlu ARIA özelliği eksik','Örneğin role="checkbox" verilen öğede aria-checked yoksa ekran okuyucu kutunun işaretli olup olmadığını söyleyemez.','Kullandığın rolün zorunlu özelliklerini ekle ve durum değişince güncelle. Mümkünse yerleşik HTML öğesini kullan.','<div role="checkbox" tabindex="0">Kabul ediyorum</div>','<div role="checkbox" tabindex="0" aria-checked="false">Kabul ediyorum</div>\n<!-- Daha iyisi: -->\n<label><input type="checkbox"> Kabul ediyorum</label>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-valid-attr-value':['ARIA özelliğinin değeri geçersiz','Geçersiz değer (ör. aria-expanded="evet") yardımcı teknolojilere yanlış veya hiç bilgi vermez.','ARIA değerlerini kurala uygun yaz: true/false, var olan bir id gibi.','<button aria-expanded="evet">Menü</button>','<button aria-expanded="false">Menü</button>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-roles':['Geçersiz ARIA rolü','Var olmayan bir rol (ör. role="dugme") yok sayılır; öğenin ne olduğu bildirilmez.','Geçerli bir ARIA rolü kullan veya doğrudan uygun HTML öğesini seç.','<div role="dugme">Gönder</div>','<button>Gönder</button>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-hidden-focus':['Gizlenmiş alanda odaklanılabilir öğe var','aria-hidden="true" içindeki bağlantıya Tab ile gelinir ama ekran okuyucu hiçbir şey söylemez; kullanıcı boşlukta kalır.','Gizlenen alandaki öğeleri odaklanamaz yap (tabindex="-1" veya inert) ya da aria-hidden kullanma.','<div aria-hidden="true">\n  <a href="/kampanya">Kampanya</a>\n</div>','<div aria-hidden="true" inert>\n  <a href="/kampanya">Kampanya</a>\n</div>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'nested-interactive':['İç içe etkileşimli öğe','Düğme içindeki bağlantı gibi iç içe öğeler ekran okuyucuda duyurulmaz ve klavyeyle ulaşılamayabilir.','Etkileşimli öğeleri iç içe koyma; yan yana yerleştir.','<button>Sepete ekle <a href="/detay">Detay</a></button>','<button>Sepete ekle</button>\n<a href="/detay">Detay</a>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-input-field-name':['ARIA giriş alanının adı eksik','role="combobox" veya role="searchbox" gibi özel giriş alanlarının ne için olduğu bildirilmez.','aria-label veya aria-labelledby ile alana ad ver.','<div role="combobox" tabindex="0"></div>','<span id="il-etiket">Teslimat ili</span>\n<div role="combobox" tabindex="0" aria-labelledby="il-etiket"></div>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-toggle-field-name':['Aç/kapa bileşeninin adı eksik','role="switch" veya role="checkbox" verilen öğe adsızsa kullanıcı neyi açıp kapattığını bilemez.','Bileşene görünür metin veya aria-label ekle.','<div role="switch" aria-checked="false" tabindex="0"></div>','<div role="switch" aria-checked="false" tabindex="0" aria-label="Bildirimler"></div>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'scrollable-region-focusable':['Kaydırılabilir alan klavyeyle kullanılamıyor','Fareyle kaydırılan bir kutunun içeriğine klavye kullanıcısı ulaşamaz.','Kaydırılabilir alana tabindex="0" ve bir ad ver ya da içinde odaklanılabilir öğe olsun.','<div style="overflow:auto;height:200px">Uzun sözleşme metni…</div>','<div style="overflow:auto;height:200px" tabindex="0" role="region" aria-label="Sözleşme metni">Uzun sözleşme metni…</div>','WCAG 2.1.1 Klavye (A)'],
 'link-in-text-block':['Metin içindeki bağlantı yalnızca renkle ayırt ediliyor','Renk ayırt edemeyen kullanıcılar paragrafın içindeki bağlantıyı göremez.','Bağlantıya alt çizgi ekle veya çevresindeki metinle en az 3:1 kontrast sağla.','<p>Koşullar için <a href="/kosullar" style="text-decoration:none">buraya</a> bak.</p>','<p>Koşullar için <a href="/kosullar">kullanım koşullarına</a> bak.</p>\n<!-- Alt çizgi korunur. -->','WCAG 1.4.1 Renk Kullanımı (A)'],
 'marquee':['Kayan yazı (marquee) kullanılmış','Sürekli kayan metni okumak dikkat ve görme güçlüğü olanlar için çok zordur ve durdurulamaz.','marquee kullanma; metni sabit göster ya da durdurma düğmesi olan bir alan kullan.','<marquee>Tüm ürünlerde indirim!</marquee>','<p class="duyuru">Tüm ürünlerde indirim!</p>','WCAG 2.2.2 Duraklatma, Durdurma, Gizleme (A)'],
 'blink':['Yanıp sönen yazı (blink) kullanılmış','Yanıp sönen metin okunmayı zorlaştırır ve dikkati dağıtır.','blink kullanma; önemli bilgiyi kalın yazı veya bir uyarı kutusuyla vurgula.','<blink>Son gün!</blink>','<p><strong>Son gün!</strong></p>','WCAG 2.2.2 Duraklatma, Durdurma, Gizleme (A)'],
 'meta-refresh':['Sayfa kendiliğinden yenileniyor veya yönlendiriyor','Kullanıcı okumayı bitirmeden sayfa değişir; ekran okuyucu baştan okumaya başlar.','Otomatik yenilemeyi kaldır; yönlendirme gerekiyorsa sunucu tarafında yap veya kullanıcıya bir düğme sun.','<meta http-equiv="refresh" content="30">','<!-- Otomatik yenileme yok -->\n<button>Sonuçları yenile</button>','WCAG 2.2.1 Zamanlamanın Ayarlanabilmesi (A)'],
 'form-field-multiple-labels':['Form alanının birden fazla etiketi var','Ekran okuyucular birden fazla etiketten yalnızca birini veya karışık bir metni okuyabilir.','Her alanın tek bir label öğesi olsun; ek açıklama için aria-describedby kullan.','<label for="tel">Telefon</label>\n<label for="tel">Zorunlu</label>\n<input id="tel">','<label for="tel">Telefon (zorunlu)</label>\n<input id="tel" aria-describedby="tel-ipucu">\n<p id="tel-ipucu">Örnek: 0532 000 00 00</p>','WCAG 3.3.2 Etiketler veya Talimatlar (A)']
});
Object.assign(ruleNames,{'th-has-data-cells':'Tablo başlığı ilişkisi','td-headers-attr':'Tablo hücresi başlıkları','listitem':'Liste öğesi yeri','bypass':'Blokları atlama','role-img-alt':'Görsel rolü açıklaması','svg-img-alt':'SVG açıklaması','object-alt':'Gömülü nesne açıklaması','aria-required-attr':'Zorunlu ARIA özelliği','aria-valid-attr-value':'ARIA değeri','aria-roles':'ARIA rolü','aria-hidden-focus':'Gizli alanda odak','nested-interactive':'İç içe etkileşim','aria-input-field-name':'ARIA giriş alanı adı','aria-toggle-field-name':'Aç/kapa bileşeni adı','scrollable-region-focusable':'Kaydırılabilir alan','link-in-text-block':'Metin içi bağlantı','marquee':'Kayan yazı','blink':'Yanıp sönen yazı','meta-refresh':'Otomatik yenileme','form-field-multiple-labels':'Çoklu form etiketi'});
Object.assign(bakanlikMap,{
 'th-has-data-cells':[[5,[33,35]]],
 'td-headers-attr':[[5,[35]]],
 'listitem':[[5,[30]]],
 'bypass':[[16,[83]]],
 'role-img-alt':[[1,[3]]],
 'svg-img-alt':[[1,[3]]],
 'object-alt':[[1,[3]]],
 'aria-required-attr':[[31,[125]]],
 'aria-valid-attr-value':[[31,[125]]],
 'aria-roles':[[31,[124]]],
 'aria-hidden-focus':[[31,[124]]],
 'nested-interactive':[[31,[124]]],
 'aria-input-field-name':[[29,[116]],[31,[124]]],
 'aria-toggle-field-name':[[31,[124]]],
 'scrollable-region-focusable':[[10,[]]],
 'link-in-text-block':[[8,[52]]],
 'marquee':[[14,[78]]],
 'blink':[[14,[78]]],
 'meta-refresh':[[13,[74]]],
 'form-field-multiple-labels':[[29,[116]]]
});

// Sürüm 0.9: axe-core'un diğer WCAG A kuralları, üç WCAG AA kuralı ve iki iyi uygulama kuralı.
// Deney modu kendi sabit 36 kuralını kullanmaya devam eder (scanner.cjs: DENEY_KURALLARI).
Object.assign(explanations,{
 'area-alt':['Görsel haritadaki tıklanabilir alanın metni eksik','Tıklanabilir bölgelere ayrılmış bir görselde (usemap) alt metni olmayan area bağlantısının nereye gittiği ekran okuyucuya söylenmez.','Her area öğesine hedefini anlatan bir alt metni ekle.','<img src="harita.png" usemap="#iller" alt="Türkiye haritası">\n<map name="iller">\n  <area shape="rect" coords="0,0,80,60" href="/ankara">\n</map>','<img src="harita.png" usemap="#iller" alt="Türkiye haritası">\n<map name="iller">\n  <area shape="rect" coords="0,0,80,60" href="/ankara" alt="Ankara">\n</map>','WCAG 2.4.4 Bağlantı Amacı (A), 4.1.2 (A)'],
 'aria-allowed-attr':['Bu role izin verilmeyen ARIA özelliği','Öğenin rolüyle uyumsuz bir ARIA özelliği (ör. bağlantıda aria-checked) yardımcı teknolojilerce yok sayılır ya da çelişkili bilgi verir.','Yalnızca öğenin rolünün desteklediği ARIA özelliklerini kullan; gerekiyorsa uygun öğeyi veya rolü seç.','<a href="/bildirim" aria-checked="true">Bildirimler</a>','<button type="button" role="switch" aria-checked="true">Bildirimler</button>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-command-name':['ARIA düğmesinin veya bağlantısının adı eksik','role="button", role="link" ya da role="menuitem" verilen öğe adsızsa ekran okuyucu yalnızca "düğme" der; ne yaptığı anlaşılmaz.','Öğeye görünür metin, aria-label veya aria-labelledby ekle. Mümkünse gerçek button veya a öğesini kullan.','<div role="button" tabindex="0"><span class="ikon-sil"></span></div>','<button type="button" aria-label="Sil"><span class="ikon-sil" aria-hidden="true"></span></button>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-hidden-body':['Sayfanın tamamı ekran okuyucudan gizlenmiş','body öğesinde aria-hidden="true" varsa ekran okuyucu sayfada hiçbir şey okuyamaz.','body öğesinden aria-hidden niteliğini kaldır. Açılır pencere açıkken yalnızca arka plandaki bölümleri gizle (ör. inert ile).','<body aria-hidden="true">','<body>','WCAG 1.3.1 Bilgi ve İlişkiler (A), 4.1.2 (A)'],
 'aria-meter-name':['Ölçer bileşeninin adı eksik','role="meter" olan öğenin neyi ölçtüğü söylenmezse "yüzde 70" gibi bir değer anlamsız kalır.','aria-label veya aria-labelledby ile ölçerin ne gösterdiğini yaz.','<div role="meter" aria-valuenow="70" aria-valuemin="0" aria-valuemax="100"></div>','<div role="meter" aria-valuenow="70" aria-valuemin="0" aria-valuemax="100" aria-label="Depolama alanı kullanımı"></div>','WCAG 1.1.1 Metin Dışı İçerik (A)'],
 'aria-progressbar-name':['İlerleme çubuğunun adı eksik','Kullanıcı ilerleme çubuğunun hangi işleme ait olduğunu bilemez.','aria-label veya aria-labelledby ile işlemin adını yaz.','<div role="progressbar" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100"></div>','<div role="progressbar" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100" aria-label="Dosya yükleniyor"></div>','WCAG 1.1.1 Metin Dışı İçerik (A)'],
 'aria-prohibited-attr':['Bu öğede kullanılamayan ARIA özelliği','Rolü olmayan bir span veya div için aria-label çoğu ekran okuyucuda okunmaz; verilmek istenen bilgi kaybolur.','Ad vermek istediğin öğeye uygun bir rol ver ya da bilgiyi görünür metin olarak yaz.','<span aria-label="Yeni ürün">●</span>','<span role="img" aria-label="Yeni ürün">●</span>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-required-children':['ARIA rolünün gerekli alt öğeleri eksik','role="tablist" içinde role="tab", role="list" içinde role="listitem" yoksa yapı ekran okuyucuya aktarılmaz.','Rolün gerektirdiği alt rolleri ekle ya da yerleşik HTML öğelerini (ul ve li gibi) kullan.','<div role="tablist">\n  <button>Açıklama</button>\n</div>','<div role="tablist">\n  <button role="tab" aria-selected="true">Açıklama</button>\n</div>','WCAG 1.3.1 Bilgi ve İlişkiler (A)'],
 'aria-required-parent':['ARIA rolü gereken üst öğenin içinde değil','role="tab" veya role="listitem" gibi roller doğru üst öğenin içinde değilse ekran okuyucu grubu tanımaz.','Öğeyi gerekli rolü taşıyan bir üst öğenin içine al.','<button role="tab">Yorumlar</button>','<div role="tablist">\n  <button role="tab" aria-selected="false">Yorumlar</button>\n</div>','WCAG 1.3.1 Bilgi ve İlişkiler (A)'],
 'aria-tooltip-name':['İpucu (tooltip) metni boş','role="tooltip" olan öğe adsızsa kullanıcıya hiçbir açıklama okunmaz.','İpucunun içine görünür metin yaz veya aria-label ekle.','<div role="tooltip" id="ipucu"></div>','<div role="tooltip" id="ipucu">Şifre en az 8 karakter olmalı</div>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'aria-valid-attr':['Geçersiz ARIA özelliği adı','Yanlış yazılmış bir özellik (ör. aria-labeledby) yok sayılır; öğe adsız veya bilgisiz kalır.','Özellik adını ARIA belirtimindeki gibi yaz.','<input aria-labeledby="ara-baslik">','<input aria-labelledby="ara-baslik">','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'definition-list':['Tanım listesinin yapısı hatalı','dl içinde dt ve dd dışında öğe varsa ekran okuyucu terimi açıklamasıyla eşleştiremez.','dl öğesinin doğrudan içinde yalnızca dt, dd veya bunları saran div bulunsun.','<dl>\n  <p>Kargo</p>\n  <dd>2 iş günü</dd>\n</dl>','<dl>\n  <dt>Kargo</dt>\n  <dd>2 iş günü</dd>\n</dl>','WCAG 1.3.1 Bilgi ve İlişkiler (A)'],
 'dlitem':['Terim veya açıklama bir tanım listesinin içinde değil','dl dışında duran dt ve dd öğeleri liste olarak tanınmaz.','dt ve dd öğelerini bir dl içine al.','<dt>İade süresi</dt>\n<dd>14 gün</dd>','<dl>\n  <dt>İade süresi</dt>\n  <dd>14 gün</dd>\n</dl>','WCAG 1.3.1 Bilgi ve İlişkiler (A)'],
 'duplicate-id-aria':['Etiketleme için kullanılan id birden fazla öğede var','label for ve aria-labelledby gibi bağlantılar aynı id değerini taşıyan ilk öğeye gider; diğer alan yanlış etiketlenir.','Her id değerini sayfada yalnızca bir kez kullan.','<label for="ad">Ad</label><input id="ad">\n<label for="ad">Soyad</label><input id="ad">','<label for="ad">Ad</label><input id="ad">\n<label for="soyad">Soyad</label><input id="soyad">','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'frame-title-unique':['Birden fazla iç çerçeve aynı başlığı taşıyor','Ekran okuyucu kullanıcısı aynı adlı çerçeveleri birbirinden ayırt edemez.','Her iframe için içeriğini anlatan farklı bir title yaz.','<iframe src="video1.html" title="Video"></iframe>\n<iframe src="video2.html" title="Video"></iframe>','<iframe src="video1.html" title="Kurulum videosu"></iframe>\n<iframe src="video2.html" title="Kullanım videosu"></iframe>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'input-button-name':['Giriş düğmesinin metni eksik','value değeri olmayan input type="button" düğmesinin ne yaptığı ekran okuyucuya söylenmez.','value niteliğine düğmenin ne yaptığını yaz.','<input type="button">','<input type="button" value="Sepeti güncelle">','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'no-autoplay-audio':['Ses kendiliğinden çalıyor','Kendiliğinden başlayan ses ekran okuyucunun sesini bastırır; kullanıcı sayfayı dinleyemez.','autoplay niteliğini kaldır. Gerekiyorsa sesi 3 saniyeden kısa tut ya da görünür bir durdurma veya sesi kapatma denetimi sun.','<audio src="reklam.mp3" autoplay></audio>','<audio src="reklam.mp3" controls></audio>','WCAG 1.4.2 Ses Kontrolü (A)'],
 'summary-name':['Açılır bölümün başlığı (summary) boş','details ve summary ile yapılan açılır bölümde summary boşsa kullanıcı neyi açacağını bilemez.','summary içine bölümün konusunu yaz.','<details>\n  <summary></summary>\n  İade koşulları…\n</details>','<details>\n  <summary>İade koşulları</summary>\n  İade koşulları…\n</details>','WCAG 4.1.2 Ad, Rol, Değer (A)'],
 'video-caption':['Videoda altyazı yok','İşitme engelli kullanıcılar konuşmaları ve önemli sesleri takip edemez.','video öğesine kind="captions" olan bir track ekle; altyazının doğruluğunu elle kontrol et.','<video src="tanitim.mp4" controls></video>','<video src="tanitim.mp4" controls>\n  <track kind="captions" src="tanitim.tr.vtt" srclang="tr" label="Türkçe">\n</video>','WCAG 1.2.2 Altyazılar (A)'],
 'autocomplete-valid':['autocomplete değeri geçersiz','Tarayıcı ve yardımcı teknolojiler alanın amacını (ad, e-posta, telefon) anlayamaz; otomatik doldurma çalışmaz ve yazma yükü artar.','autocomplete için standart değerleri kullan: name, email, tel, street-address, postal-code gibi.','<input type="email" autocomplete="eposta">','<input type="email" autocomplete="email">','WCAG 1.3.5 Girdi Amacının Belirlenmesi (AA)'],
 'valid-lang':['Bölüm dili için geçersiz dil kodu','Başka dildeki bir alıntının lang değeri geçersizse ekran okuyucu doğru telaffuza geçemez.','lang niteliğinde en, de, fr gibi geçerli dil kodları kullan.','<p lang="ingilizce">Accessibility matters.</p>','<p lang="en">Accessibility matters.</p>','WCAG 3.1.2 Bölümlerin Dili (AA)'],
 'target-size':['Tıklama veya dokunma hedefi çok küçük','Küçük ve birbirine yakın düğmelere el titremesi olan ya da telefon kullanan kişiler isabetle dokunamaz.','Tıklanabilir öğeleri en az 24×24 piksel yap veya aralarında yeterli boşluk bırak.','<button style="width:16px;height:16px">×</button>','<button style="min-width:24px;min-height:24px" aria-label="Kapat">×</button>','WCAG 2.5.8 Hedef Boyutu (Asgari) (AA)'],
 'tabindex':['Sıfırdan büyük tabindex kullanılmış','tabindex="1" gibi değerler doğal odak sırasını bozar; klavye kullanıcısı sayfada beklenmedik yerlere atlar.','tabindex için yalnızca 0 veya -1 kullan; odak sırasını HTML kaynak sırasıyla belirle.','<input tabindex="3">\n<button tabindex="1">Ara</button>','<input>\n<button>Ara</button>','İyi uygulama'],
 'skip-link':['"Ana içeriğe geç" bağlantısının hedefi yok','Atlama bağlantısı sayfada olmayan bir id gösterirse klavye kullanıcısı yine bütün menüyü geçmek zorunda kalır.','Bağlantının href değerindeki id sayfada bulunsun (ör. main id="ana").','<a href="#icerik">Ana içeriğe geç</a>\n<main id="ana">…</main>','<a href="#ana">Ana içeriğe geç</a>\n<main id="ana">…</main>','İyi uygulama']
});
Object.assign(ruleNames,{'area-alt':'Görsel harita alanı','aria-allowed-attr':'İzin verilen ARIA özelliği','aria-command-name':'ARIA komut adı','aria-hidden-body':'Gizlenmiş sayfa gövdesi','aria-meter-name':'Ölçer adı','aria-progressbar-name':'İlerleme çubuğu adı','aria-prohibited-attr':'Yasak ARIA özelliği','aria-required-children':'Gerekli ARIA alt öğeleri','aria-required-parent':'Gerekli ARIA üst öğesi','aria-tooltip-name':'İpucu metni','aria-valid-attr':'ARIA özellik adı','definition-list':'Tanım listesi yapısı','dlitem':'Tanım listesi öğesi','duplicate-id-aria':'Tekrarlanan etiket id','frame-title-unique':'Benzersiz çerçeve başlığı','input-button-name':'Giriş düğmesi metni','no-autoplay-audio':'Kendiliğinden çalan ses','summary-name':'Açılır bölüm başlığı','video-caption':'Video altyazısı','autocomplete-valid':'Otomatik doldurma değeri','valid-lang':'Bölüm dili','target-size':'Hedef boyutu','tabindex':'Odak sırası (tabindex)','skip-link':'Atlama bağlantısı hedefi'});
Object.assign(bakanlikMap,{
 'area-alt':[[19,[]],[31,[]]],
 'aria-allowed-attr':[[31,[]]],
 'aria-command-name':[[31,[]]],
 'aria-hidden-body':[[5,[]],[31,[]]],
 'aria-meter-name':[[1,[]]],
 'aria-progressbar-name':[[1,[]]],
 'aria-prohibited-attr':[[31,[]]],
 'aria-required-children':[[5,[]]],
 'aria-required-parent':[[5,[]]],
 'aria-tooltip-name':[[31,[]]],
 'aria-valid-attr':[[31,[]]],
 'definition-list':[[5,[]]],
 'dlitem':[[5,[]]],
 'duplicate-id-aria':[[31,[]]],
 'frame-title-unique':[[31,[]]],
 'input-button-name':[[31,[]]],
 'no-autoplay-audio':[[9,[]]],
 'summary-name':[[31,[]]],
 'video-caption':[[3,[]]],
 'autocomplete-valid':[],
 'valid-lang':[],
 'target-size':[],
 'tabindex':[[18,[]]],
 'skip-link':[[16,[]]]
});
// Klavye testi. axe-core kuralı değildir: tam sürüm sayfada gerçek Tab tuşuyla gezinir (klavye.cjs).
// Web sürümü, kod kontrolü ve yer imi bu kuralları çalıştıramaz; axeKurallari onların listesidir.
const klavyeKurallari=['klavye-tuzagi','klavye-ulasilamaz','odak-gorunmuyor'];
Object.assign(explanations,{
 'klavye-tuzagi':['Klavye tuzağı: odak bir yerden çıkamıyor','Fare kullanamayan kişi Tab tuşuyla buraya girince bir daha çıkamaz. Sayfanın geri kalanını kullanamaz, çoğu zaman sekmeyi kapatmak zorunda kalır.','Tab ve Shift+Tab tuşlarını engelleyen kodu kaldır. Odağı bilerek içinde tutan bir pencere varsa Esc tuşuyla veya bir Kapat düğmesiyle çıkılabilsin.','<input id="kupon" aria-label="Kupon kodu">\n<script>\n  kupon.addEventListener(\'keydown\', e => {\n    if (e.key === \'Tab\') e.preventDefault();\n  });\n</script>','<input id="kupon" aria-label="Kupon kodu">\n<!-- Tab tuşu engellenmez: odak sıradaki öğeye geçer. -->','WCAG 2.1.2 Klavye Kilitlenmesinin Olmaması (A)'],
 'klavye-ulasilamaz':['Klavyeyle ulaşılamayan öğe','Tıklanabilir görünen bu öğeye Tab tuşuyla gidilemiyor. Yalnızca klavye veya ekran okuyucu kullananlar bu işlevi hiç kullanamaz.','Tıklanan işler için gerçek button ya da a etiketi kullan. Başka bir etiket şartsa tabindex="0" ekle ve Enter ile Boşluk tuşlarında da çalıştır. Bağlantı ve düğmelere tabindex="-1" verme.','<div class="sepet" onclick="sepeteEkle()">Sepete ekle</div>\n<a href="/yardim" tabindex="-1">Yardım</a>','<button type="button" onclick="sepeteEkle()">Sepete ekle</button>\n<a href="/yardim">Yardım</a>','WCAG 2.1.1 Klavye (A)'],
 'odak-gorunmuyor':['Klavye odağı görünmüyor','Tab ile gezinen kişi o an hangi bağlantıda ya da düğmede olduğunu göremez; yanlış yere basar veya sayfada kaybolur.','Odak çerçevesini kaldırma (outline: none). Kendi tasarımını kullanacaksan :focus-visible ile belirgin bir çerçeve ver. Odak, ekranda görünmeyen bir öğeye gitmesin.','a:focus {\n  outline: none;\n}','a:focus-visible {\n  outline: 3px solid #0b57d0;\n  outline-offset: 2px;\n}','WCAG 2.4.7 Odak Görünürlüğü (AA)']
});
Object.assign(ruleNames,{'klavye-tuzagi':'Klavye tuzağı','klavye-ulasilamaz':'Klavyeyle ulaşılamayan öğe','odak-gorunmuyor':'Odak görünürlüğü'});
Object.assign(bakanlikMap,{'klavye-tuzagi':[[11,[]]],'klavye-ulasilamaz':[[10,[]]],'odak-gorunmuyor':[]});
const axeKurallari=Object.keys(explanations).filter(id=>!klavyeKurallari.includes(id));
// Bakanlık kontrol listesinin yayımlandığı resmî sayfa.
const bakanlikKaynak='https://www.aile.gov.tr/eyhgm/sayfalar/erisilebilirlik/';

// Her kuralın ihlali en çok kimi zorlar? Özetteki "Kimler etkileniyor" bölümü bunu kullanır.
const etkilenenGruplar={'ekran-okuyucu':'Ekran okuyucu kullananlar','az-goren':'Az görenler ve renk ayırt edemeyenler','klavye':'Yalnızca klavye kullananlar','isitme':'İşitme engelliler','bilissel':'Dikkat ve öğrenme güçlüğü yaşayanlar','motor':'El hareketi kısıtlı olanlar'};
const etkilenenler=(()=>{
 const E='ekran-okuyucu',A='az-goren',K='klavye',I='isitme',B='bilissel',M='motor';
 const harita={
  'document-title':[E,B],'heading-order':[E,B],'label':[E,B],'meta-refresh':[B,E],'no-autoplay-audio':[E,B],
  'color-contrast':[A],'meta-viewport':[A],'link-in-text-block':[A],'marquee':[B,A],'blink':[B,A],
  'bypass':[K,E],'skip-link':[K],'tabindex':[K],'scrollable-region-focusable':[K],'aria-hidden-focus':[K,E],'nested-interactive':[E,K],
  'klavye-tuzagi':[K,E],'klavye-ulasilamaz':[K,E,M],'odak-gorunmuyor':[K,A],
  'video-caption':[I],'target-size':[M],'autocomplete-valid':[B,M]
 };
 return Object.fromEntries(Object.keys(explanations).map(id=>[id,harita[id]||[E]]));
})();

// Rapordan sunum özetini çıkarır: puan, önce düzeltilecek 3 sorun, etkilenen gruplar.
function raporOzeti(report){
 const has=(list,id)=>list.some(x=>(x.id||x)===id);
 const uygulanabilen=report.rules.filter(id=>has(report.violations,id)||has(report.passes,id)||has(report.incomplete,id));
 const sorunsuz=uygulanabilen.filter(id=>!has(report.violations,id)).length;
 const puan=uygulanabilen.length?Math.round(sorunsuz/uygulanabilen.length*100):100;
 const sira=['critical','serious','moderate','minor'];
 const derece=i=>{const s=sira.indexOf(i);return s<0?sira.length:s;};
 const oncelikli=report.violations.map(v=>({id:v.id,impact:v.impact,adet:(v.nodes||[]).length}))
  .sort((a,b)=>derece(a.impact)-derece(b.impact)||b.adet-a.adet).slice(0,3);
 const sayac={};
 report.violations.forEach(v=>(etkilenenler[v.id]||[]).forEach(g=>{sayac[g]=(sayac[g]||0)+1;}));
 const etkilenen=Object.entries(sayac).filter(([,s])=>s>0).sort((a,b)=>b[1]-a[1]).map(([grup,sorun])=>({grup,ad:etkilenenGruplar[grup],sorun}));
 return {puan,uygulanabilen:uygulanabilen.length,sorunsuz,oncelikli,etkilenen};
}
