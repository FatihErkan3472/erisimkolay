# Sunuma Hazır Tam Sürüm — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tam sürüm açıldığında kullanıcı önce adres kutusunu görür, sitesini tarar ve anlaşılır bir rapor alır (özet, öğenin insan diliyle tarifi, isteğe bağlı 5 sayfalık site taraması).

**Architecture:** Mevcut dosyalar korunur. Saf mantık (öğe tarifi, rapor özeti, bağlantı seçimi, sayfa döngüsü) `ortak.js`/`kurallar.js`/`scanner.cjs` içinde dışa aktarılan fonksiyonlardır ve Node'da test edilir. Arayüz `index.html` içinde bu fonksiyonları kullanır; arayüz testleri `server.cjs`'yi test portunda başlatıp Playwright ile sayfayı açar.

**Tech Stack:** Düz HTML/CSS/JS, Node 20+ (`node:test`), Playwright 1.62 (Edge/Chrome), axe-core 4.10.3. Yeni bağımlılık yok.

**Spec:** `docs/superpowers/specs/2026-12-21-sunum-hazir-tam-surum-design.md`

## Global Constraints

- Deney modu ve `DENEY_KURALLARI` (36 kural) değişmez; `deney.html` dokunulmaz.
- Güvenlik önlemleri korunur: sandbox, ölü vekil, DNS sabitleme, `budget` sınırları. Çoklu sayfa taraması her sayfa için mevcut `/api/scan` yolunu kullanır.
- Çoklu sayfa: yalnızca aynı köken, en fazla 5 sayfa, varsayılan kapalı.
- Bağımlılık eklenmez; yeni stiller `stil.css` tasarım belirteçleriyle (`var(--…)`) yazılır.
- `npm test` geçer; `index.html`, `rehber.html`, `elle-kontrol.html` sitenin kendi axe denetiminden (wcag2a/aa, wcag21a/aa, wcag22aa, best-practice) 0 ihlalle çıkar.
- Arayüz metinleri Türkçe, sade ("kural/öğe" yerine "sorun/yer" dili raporun özet kısmında).

## Review Focus

1. Site 403/bot koruması döndürür veya bir alt sayfa taranamaz → çoklu taramada o satır "Taranamadı: …" gösterir, diğer sayfalar devam eder (Task 4 testi).
2. İnternet yok / alan adı çözülmüyor → "Adres bulunamadı veya internet bağlantısı yok." Türkçe hata, İngilizce `ENOTFOUND` değil (Task 3 testi).
3. Öğe HTML'i 1800 karakterde kesilmiş, yalnızca simge/SVG içeriyor veya varlık (`&amp;`) içeriyor → tarif makul kalır (Task 1 testi).
4. Ana sayfada 50 bağlantı, dış siteler, `#çapa`, `mailto:`, PDF, aynı sayfanın sorgulu hali → seçim tekrarsız ilk 5 iç sayfa (Task 4 testi).
5. Sayfa yalnızca GET dışı istekleri engellenmiş ama tam yüklenmiş → "sınırlı" sayılmaz (Task 3 testi).

---

### Task 1: Öğenin insan diliyle tarifi

**Files:**
- Modify: `ortak.js` (yeni fonksiyon + `module.exports`)
- Test: `test/ortak.test.cjs`

**Interfaces:**
- Produces: `ogeTarifi(html: string) -> string` (tarayıcıda global, Node'da `require('../ortak.js').ogeTarifi`). Saf metin işlemi; DOM kullanmaz.

- [ ] **Step 1: Write the failing test** — `test/ortak.test.cjs` içine:

```js
test('öğe insan diliyle tarif edilir',()=>{
 const {ogeTarifi}=require('../ortak.js');
 assert.equal(ogeTarifi('<button class="x">Keşfet <svg></svg></button>'),'"Keşfet" yazan düğme');
 assert.equal(ogeTarifi('<button type="button"><svg aria-hidden="true"><path d="M1"/></svg></button>'),'yazısı olmayan düğme');
 assert.equal(ogeTarifi('<a href="/sepet" aria-label="Sepetim"></a>'),'"Sepetim" etiketli bağlantı');
 assert.equal(ogeTarifi('<img src="k.jpg" alt="Galata Kulesi">'),'"Galata Kulesi" açıklamalı görsel');
 assert.equal(ogeTarifi('<img src="k.jpg">'),'açıklaması olmayan görsel');
 assert.equal(ogeTarifi('<input type="email" placeholder="E-posta">'),'"E-posta" yer tutuculu form alanı');
 assert.equal(ogeTarifi('<input type="button" value="Gönder">'),'"Gönder" yazan düğme');
 assert.equal(ogeTarifi('<select><option>İstanbul</option></select>'),'"İstanbul" yazan açılır liste');
 assert.equal(ogeTarifi('<h2>Tur &amp; Gezi</h2>'),'"Tur & Gezi" yazan başlık (h2)');
 assert.equal(ogeTarifi('<html><head></head><body>…'),'sayfanın kendisi');
 assert.equal(ogeTarifi('<div role="button" tabindex="0"></div>'),'yazısı olmayan düğme');
 assert.equal(ogeTarifi('<p style="color:#aaa">'+'çok uzun yazı '.repeat(20)),'"'+('çok uzun yazı '.repeat(20)).trim().slice(0,60)+'…" yazan metin');
 assert.equal(ogeTarifi(''),'öğe');
});
```

- [ ] **Step 2: Run test to verify it fails** — Run: `node --test test/ortak.test.cjs` · Expected: FAIL, `ogeTarifi is not a function`.

- [ ] **Step 3: Implement `ogeTarifi(html)` in `ortak.js`**
  - İlk etiketi ve niteliklerini düzenli ifadeyle oku (tırnaklı/tırnaksız değerler). `role` nitelik varsa tür ona göre seçilir.
  - Tür adları: button / `role=button` / input type button|submit|reset → `düğme`; `a`, `role=link` → `bağlantı`; img, svg, `role=img` → `görsel`; select → `açılır liste`; input, textarea → `form alanı`; h1–h6 → `başlık (hN)`; iframe → `iç çerçeve`; ul, ol → `liste`; li → `liste öğesi`; p, span, label, td, th → `metin`; html, body → sayfa (`sayfanın kendisi` döner); diğer → `öğe`.
  - Ad sırası: görünen metin (script/style içeriği ve etiketler silinmiş, `&amp; &lt; &gt; &quot; &#39; &nbsp; &#N;` çözülmüş, boşluk sadeleşmiş) → `"X" yazan T` (sadeleştirme, trim, sonra kesme; kesmeden sonra tekrar trim yok); `aria-label` → `"X" etiketli T`; `alt` → `"X" açıklamalı T`; input `value` → `"X" yazan T`; `title` → `"X" başlıklı T`; `placeholder` → `"X" yer tutuculu T`.
  - 60 karakteri aşan ad `slice(0,60)+'…'`.
  - Ad yoksa: düğme/bağlantı → `yazısı olmayan T`, görsel → `açıklaması olmayan görsel`, form alanı/açılır liste → `etiketi olmayan T`, diğer → `T`.
  - Boş girdi → `öğe`.

- [ ] **Step 4: Run test to verify it passes** — Run: `node --test test/ortak.test.cjs` · Expected: PASS.

- [ ] **Step 5: Commit** — `git add ortak.js test/ortak.test.cjs && git commit -m "Ogenin insan diliyle tarifi"`

---

### Task 2: Rapor özeti ve "Kimler etkileniyor" verisi

**Files:**
- Modify: `kurallar.js` (yeni `etkilenenGruplar`, `etkilenenler`, `raporOzeti`)
- Test: `test/kurallar.test.cjs` (`yardimci.cjs` dönüş nesnesine `etkilenenGruplar, etkilenenler, raporOzeti` eklenir)

**Interfaces:**
- Produces:
  - `etkilenenGruplar: {[anahtar]: string}` = `{'ekran-okuyucu':'Ekran okuyucu kullananlar','az-goren':'Az görenler ve renk ayırt edemeyenler','klavye':'Yalnızca klavye kullananlar','isitme':'İşitme engelliler','bilissel':'Dikkat ve öğrenme güçlüğü yaşayanlar','motor':'El hareketi kısıtlı olanlar'}`
  - `etkilenenler: {[kuralId]: string[]}` — her kural için 1+ grup anahtarı.
  - `raporOzeti(report) -> {puan:number, uygulanabilen:number, sorunsuz:number, oncelikli:[{id,impact,adet}], etkilenen:[{grup,ad,sorun}]}`. `puan` mevcut `summaryCards` hesabıyla aynı (uygulanabilen kurallarda sorunsuz oranı, uygulanabilen 0 ise 100). `oncelikli`: önem sırası critical>serious>moderate>minor, eşitlikte öğe sayısı çok olan önce, en fazla 3. `etkilenen`: ihlallerdeki sorun türü sayısına göre azalan, 0 olanlar yok.

- [ ] **Step 1: Write the failing tests**

```js
test('her kuralın etkilediği gruplar tanımlı',()=>{
 const gruplar=Object.keys(k.etkilenenGruplar);
 assert.equal(gruplar.length,6);
 for(const id of kimlikler){
  assert.ok(Array.isArray(k.etkilenenler[id])&&k.etkilenenler[id].length,id+': grup yok');
  k.etkilenenler[id].forEach(g=>assert.ok(gruplar.includes(g),id+': '+g));
 }
 assert.ok(k.etkilenenler['image-alt'].includes('ekran-okuyucu'));
 assert.ok(k.etkilenenler['color-contrast'].includes('az-goren'));
 assert.ok(k.etkilenenler['scrollable-region-focusable'].includes('klavye'));
 assert.ok(k.etkilenenler['video-caption'].includes('isitme'));
 assert.ok(k.etkilenenler['target-size'].includes('motor'));
 assert.ok(k.etkilenenler['marquee'].includes('bilissel'));
});

test('rapor özeti öncelik ve etkilenenleri çıkarır',()=>{
 const n=a=>Array.from({length:a},()=>({target:['x'],html:'<x>'}));
 const rapor={rules:['image-alt','color-contrast','button-name','label','document-title'],
  violations:[{id:'color-contrast',impact:'serious',nodes:n(12)},{id:'button-name',impact:'critical',nodes:n(3)},{id:'label',impact:'critical',nodes:n(5)},{id:'image-alt',impact:'critical',nodes:n(1)}],
  incomplete:[],passes:['document-title'],inapplicable:[]};
 const o=k.raporOzeti(rapor);
 assert.equal(o.uygulanabilen,5);assert.equal(o.sorunsuz,1);assert.equal(o.puan,20);
 assert.deepEqual(o.oncelikli.map(x=>x.id),['label','button-name','image-alt']);
 assert.equal(o.oncelikli[0].adet,5);
 assert.equal(o.etkilenen[0].grup,'ekran-okuyucu');
 assert.ok(o.etkilenen.every(e=>e.sorun>0&&e.ad));
 assert.deepEqual(k.raporOzeti({rules:['x'],violations:[],incomplete:[],passes:[],inapplicable:['x']}).puan,100);
});
```

- [ ] **Step 2: Run tests to verify they fail** — Run: `node --test test/kurallar.test.cjs` · Expected: FAIL (`etkilenenGruplar` undefined).

- [ ] **Step 3: Implement in `kurallar.js`** — sabitler yukarıdaki değerlerle; 60 kuralın eşlemesini kuralın "Neden önemli?" metnine göre seç (ör. `link-in-text-block`: az-goren; `aria-hidden-focus`: klavye+ekran-okuyucu; `meta-refresh`: bilissel+ekran-okuyucu). `raporOzeti` Interfaces'teki tanıma göre.

- [ ] **Step 4: Run tests to verify they pass** — Run: `npm test` · Expected: tümü PASS.

- [ ] **Step 5: Commit** — `git commit -am "Rapor ozeti ve etkilenen gruplar"`

---

### Task 3: Tarama kalitesi ve Türkçe ağ hataları

**Files:**
- Modify: `scanner.cjs`
- Test: `test/ag.test.cjs`

**Interfaces:**
- Produces: `taramaSinirliMi({blocked:number, loadTimedOut:boolean, textLength:number}) -> boolean` (dışa aktarılır). `true` yalnızca `blocked>0 || loadTimedOut || textLength<20`. `pageErrors` ve GET dışı / medya atlamaları sınırlı saydırmaz.
- `scan()` içinde: GET dışı ve medya atlamaları `note(request, reason, false)`; `quality.limited = taramaSinirliMi({...})`.
- `publicAddress()`: `dns.lookup` hatası `ENOTFOUND`/`EAI_AGAIN`/`ENODATA` → `Error('Adres bulunamadı veya internet bağlantısı yok. Adresi kontrol et.')`.

- [ ] **Step 1: Write the failing tests**

```js
test('sınırlı tarama yalnızca gerçek eksik yüklemede',()=>{
 const {taramaSinirliMi}=require('../scanner.cjs');
 assert.equal(taramaSinirliMi({blocked:0,loadTimedOut:false,textLength:4195}),false);
 assert.equal(taramaSinirliMi({blocked:2,loadTimedOut:false,textLength:4195}),true);
 assert.equal(taramaSinirliMi({blocked:0,loadTimedOut:true,textLength:4195}),true);
 assert.equal(taramaSinirliMi({blocked:0,loadTimedOut:false,textLength:10}),true);
});

test('çözülemeyen adres Türkçe hata verir',async()=>{
 const {scan}=require('../scanner.cjs');
 await assert.rejects(scan('bu-alan-adi-yok-erisimkolay.invalid'),/Adres bulunamadı veya internet bağlantısı yok/);
});
```

- [ ] **Step 2: Run to verify failure** — Run: `node --test test/ag.test.cjs` · Expected: FAIL (`taramaSinirliMi` not a function; hata mesajı `ENOTFOUND`).

- [ ] **Step 3: Implement** the Interfaces above in `scanner.cjs` (satır ~162–206 ve `publicAddress`).

- [ ] **Step 4: Run to verify pass** — Run: `npm test` · Expected: PASS. Ek kontrol: `node -e "require('./scanner.cjs').scan('tripyon.com').then(r=>console.log(r.quality.limited))"` → `false`.

- [ ] **Step 5: Commit** — `git commit -am "Gercek eksik yuklemede sinirli tarama, Turkce ag hatalari"`

---

### Task 4: Çoklu sayfa mantığı

**Files:**
- Modify: `scanner.cjs` (bağlantı toplama + `baglantiSec`), `ortak.js` (`sayfalariTara`)
- Test: `test/ag.test.cjs`, `test/ortak.test.cjs`

**Interfaces:**
- Produces:
  - `baglantiSec(hrefler: string[], tabanUrl: string, sinir=5) -> string[]` (scanner.cjs, dışa aktarılır): aynı köken, http(s), `#` kısmı atılmış, `tabanUrl` ile aynı sayfa (yol+sorgu) hariç, uzantısı `pdf|jpe?g|png|gif|svg|webp|zip|rar|docx?|xlsx?|pptx?|mp4|mp3|webm` olanlar hariç, tekrarsız, ilk `sinir` tane.
  - `scan()` sonucu yeni alan `baglantilar: string[]` = `baglantiSec(sayfadaki tüm a[href].href, son URL)`. Demo taramada `[]`.
  - `sayfalariTara(adresler: string[], tara: (url)=>Promise<rapor>, ilerleme?: (sira:number, toplam:number, url:string)=>void, durdurulduMu?: ()=>boolean) -> Promise<Array<{url, rapor?, hata?: string}>>` (ortak.js): sırayla tarar, hata yakalayıp `hata` yazar ve devam eder, `durdurulduMu()` true ise kalanları atlar.

- [ ] **Step 1: Write the failing tests**

```js
// test/ag.test.cjs
test('site içi bağlantılar seçilir',()=>{
 const {baglantiSec}=require('../scanner.cjs');
 const t='https://tripyon.com/';
 const h=['https://tripyon.com/','https://tripyon.com/#ust','https://tripyon.com/turlar','https://tripyon.com/turlar#a','https://tripyon.com/turlar?sayfa=2',
  'https://baska.com/x','mailto:a@b.c','tel:123','https://tripyon.com/brosur.PDF','https://tripyon.com/hakkimizda','http://tripyon.com/iletisim',
  'https://tripyon.com/blog','https://tripyon.com/sss','https://tripyon.com/fazla','javascript:void(0)'];
 assert.deepEqual(baglantiSec(h,t),['https://tripyon.com/turlar','https://tripyon.com/turlar?sayfa=2','https://tripyon.com/hakkimizda','https://tripyon.com/blog','https://tripyon.com/sss']);
 assert.deepEqual(baglantiSec(['::bozuk::'],t),[]);
 assert.equal(baglantiSec(Array.from({length:50},(_,i)=>t+'s'+i),t).length,5);
});
```
```js
// test/ortak.test.cjs
test('sayfalar sırayla taranır, hata diğerlerini durdurmaz',async()=>{
 const {sayfalariTara}=require('../ortak.js');
 const ilerleme=[];
 const s=await sayfalariTara(['a','b','c'],async u=>{if(u==='b')throw Error('Site HTTP 403 yanıtı verdi.');return {url:u};},(i,n,u)=>ilerleme.push(`${i}/${n} ${u}`));
 assert.deepEqual(s,[{url:'a',rapor:{url:'a'}},{url:'b',hata:'Site HTTP 403 yanıtı verdi.'},{url:'c',rapor:{url:'c'}}]);
 assert.deepEqual(ilerleme,['1/3 a','2/3 b','3/3 c']);
 let dur=false;
 const d=await sayfalariTara(['a','b'],async u=>{dur=true;return {url:u};},null,()=>dur);
 assert.equal(d.length,1);
});
```
Not: `http://tripyon.com/iletisim` farklı köken (http) sayılır ve atlanır.

- [ ] **Step 2: Run to verify failure** — Run: `npm test` · Expected: FAIL (fonksiyonlar yok).

- [ ] **Step 3: Implement** Interfaces; `scan()` içinde axe'tan sonra `page.$$eval('a[href]', as=>as.map(a=>a.href))`.

- [ ] **Step 4: Run to verify pass** — Run: `npm test` · Expected: PASS.

- [ ] **Step 5: Commit** — `git commit -am "Coklu sayfa: baglanti secimi ve sirali tarama"`

---

### Task 5: Adresle başlayan açılış ekranı

**Files:**
- Modify: `index.html` (yerleşim ve metinler), `stil.css`
- Create: `test/arayuz.test.cjs`; Modify: `test/yardimci.cjs` (`sunucuBaslat()`)

**Interfaces:**
- Consumes: `server.cjs` (`module.exports={server}`, `PORT` ortam değişkeni).
- Produces: `yardimci.sunucuBaslat() -> Promise<{adres:string, kapat:()=>Promise}>` — `process.env.PORT` boş bir porta ayarlanıp `server.cjs` yüklenir; `adres` = `http://127.0.0.1:PORT`. `yardimci.statikSunucu() -> Promise<{adres, kapat}>` — depo klasörünü `node:http` ile olduğu gibi sunar (web sürümü kipi).
- Sayfa yapısı (kimlikler korunur, `#scan-form`, `#site-url`, `#scan-button`, `#scan-demo`, `#scan-demo-fixed`, `#scan-results`, `#scan-status` aynı kalır):
  - `.intro-band` içinde: h1 `Sitende erişilebilirlik hatası var mı?`, kısa açıklama, `#scan-form` (etiket `Sitenin adresi`, `#site-url` placeholder `örnek: tripyon.com`, `#scan-button` "Tara"), altında onay kutusu `#cok-sayfa` "Diğer sayfaları da tara (en fazla 5 sayfa, birkaç dakika sürebilir)" (varsayılan kapalı), altında bağlantı-düğme `#scan-demo` "İnternet yoksa: hatalı örnek sayfayı tara". `.spec-ledger` kaldırılır.
  - `#scan-section`: `#scan-status`, sonuç araç çubuğu (`#print-report`, `#download-report`), `#scan-results`, "Kapsam ve sınırlar".
  - Yeni `<section id="diger-araclar">` h2 "Diğer araçlar": düzeltilmiş/hatalı deneme düğmeleri (`#scan-demo-fixed` burada; hatalı olan hero'da), `#open-report`, yer imi bölümü, kod kontrolüne bağlantı. Ardından mevcut kod kontrolü, geçmiş, sürüm bilgisi bölümleri.
  - `.capabilities` kartları kaldırılır.
  - Web sürümünde `#site-url` ve "Tara" görünür (`.sunucu` sınıfı kaldırılır); taranırsa `#scan-status` metni: `Adres yazarak tarama bilgisayara kurulan sürümde çalışır. Tam sürümü indir (zip) ya da açık olduğun sayfayı yer imiyle tara.` + zip bağlantısı.

- [ ] **Step 1: Write the failing UI tests** — `test/arayuz.test.cjs` (tarayıcı yoksa `t.skip`):

```js
test('tam sürüm: ilk ekranda adres kutusu ve Tara düğmesi',async t=>{
 // 1280x800 görünümde #site-url ve #scan-button görünür ve üst kenarları < 800
 // #cok-sayfa var ve işaretsiz; .spec-ledger ve .capabilities yok; #diger-araclar var
});
test('web sürümü: adres kutusu görünür, taranınca tam sürüm açıklaması',async t=>{
 // statikSunucu ile /index.html; #site-url görünür; 'tripyon.com' yaz, Tara → #scan-status /bilgisayara kurulan sürümde/ içerir ve zip bağlantısı vardır
});
test('sayfa kendi erişilebilirlik denetiminden geçer (tam ve web)',async t=>{
 // index.html, rehber.html, elle-kontrol.html; axe wcag2a/aa,21a/aa,22aa,best-practice → violations []
});
test('mobil 375px: yatay taşma yok',async t=>{
 // index.html scrollWidth <= 375
});
```

- [ ] **Step 2: Run to verify failure** — Run: `node --test test/arayuz.test.cjs` · Expected: FAIL (ilk test: `.spec-ledger` var / `#cok-sayfa` yok).

- [ ] **Step 3: Implement** yerleşim ve metinleri; hero formu için `stil.css`'e `.hero-form` stili (geniş giriş, 44px+ yükseklik, mobilde alt alta).

- [ ] **Step 4: Run to verify pass** — Run: `npm test` · Expected: PASS.

- [ ] **Step 5: Commit** — `git commit -am "Adresle baslayan acilis ekrani"`

---

### Task 6: Anlaşılır rapor ve site özeti arayüzü

**Files:**
- Modify: `index.html` (`renderFinding`, `summaryCards` yanına özet, çoklu sayfa akışı), `stil.css`
- Test: `test/arayuz.test.cjs`

**Interfaces:**
- Consumes: `ogeTarifi` (Task 1), `raporOzeti`, `etkilenenGruplar` (Task 2), `baglantilar` alanı ve `sayfalariTara` (Task 4).
- Rapor başı (`raporuGoster` içinde, `summaryCards`'tan önce): `<section class="ozet">` → h3 "Önce bunları düzelt" + `ol` (her madde: kuralın Türkçe başlığı, `N yerde`, bulguya bağlantı `#bulgu-<id>`), h3 "Kimler etkileniyor" + gruplar listesi (`ad — N sorun`). İhlal yoksa yalnızca "Otomatik kontrollerde sorun bulunmadı" ve elle kontrol listesine bağlantı.
- `renderFinding`: `article` id'si `bulgu-<id>` (kod sonuçlarında `kod-bulgu-<id>`). Her yer için: `p.oge-tarif` → `strong` ile `ogeTarifi(node.html)` (+ varsa `Satır N`), varsa ekran görüntüsü `figure` doğrudan görünür, `details` "Teknik ayrıntı (kod ve seçici)" içinde seçici ve HTML; "Satır N: koda git" düğmesi `details` dışında.
- Çoklu sayfa: `#cok-sayfa` işaretli ve tam sürümse, ana sayfa raporundan sonra `sayfalariTara(report.baglantilar, url=>/api/scan çağrısı, ilerleme)`; ilerleme `#scan-status`'ta `Sayfa 2/5 taranıyor: <url>`; "Durdur" düğmesi `#cok-sayfa-durdur` tarama sırasında görünür. Sonunda `#scan-results` başına `section.site-ozeti`: tablo (Sayfa, Puan, Sorun türü, Sorunlu yer, düğme "Raporu göster" → o sayfanın raporunu `raporuGoster` ile gösterir ve site özetini üstte korur). Taranamayan sayfa satırı: `Taranamadı: <hata>`.

- [ ] **Step 1: Write the failing UI tests** — `test/arayuz.test.cjs`:

```js
test('demo raporu: özet, etkilenenler ve insan diliyle tarif',async t=>{
 // tam sürüm, #scan-demo tıkla, tamamlanmayı bekle
 // '.ozet' içinde 'Önce bunları düzelt' ve 3 madde; ilk maddenin bağlantısı mevcut bir article id'sine gider
 // 'Kimler etkileniyor' altında en az 1 grup
 // en az bir .oge-tarif /"Kabul ediyorum" yazan|yazısı olmayan düğme/ içerir
 // en az bir figure.oge-gorsel img açık details olmadan görünür (isVisible)
 // .oge-tarif metinlerinde 'data-ek-satir' ve ':nth-child' geçmez
});
test('kod kontrolü: tarif ve koda git',async t=>{
 // #run → #results .oge-tarif içinde 'Satır'; 'koda git' düğmesi details açılmadan görünür
});
```

- [ ] **Step 2: Run to verify failure** — Run: `node --test test/arayuz.test.cjs` · Expected: FAIL (`.ozet` yok).

- [ ] **Step 3: Implement** Interfaces; stiller `.ozet`, `.oge-tarif`, `.site-ozeti`.

- [ ] **Step 4: Run to verify pass** — Run: `npm test` · Expected: PASS. Elle kontrol: `npm start`, tripyon.com + "Diğer sayfaları da tara" → site özeti tablosu 1+5 satır (veya daha az bağlantı varsa o kadar), "Raporu göster" çalışır, "Durdur" kalanları atlar.

- [ ] **Step 5: Commit** — `git commit -am "Anlasilir rapor: ozet, tarif, site ozeti"`

---

### Task 7: Sunum notu, paket ve yayın

**Files:**
- Modify: `README.md` (yeni "Sunum için" bölümü), `BENIOKU.txt`, `erisimkolay-tam-surum.zip` (yeniden üretim)

- [ ] **Step 1:** README'ye "Sunum için" bölümü: 1) BASLAT.cmd, 2) adresi yaz (ör. tripyon.com) ve Tara, 3) "Önce bunları düzelt" ve "Kimler etkileniyor"u göster, 4) bir bulguda ekran görüntüsü ve hatalı/doğru kodu göster, 5) internet yoksa "hatalı örnek sayfa" ve ardından düzeltilmiş sayfa (önce/sonra karşılaştırması), 6) elle kontrol listesi. BENIOKU'ya "Diğer sayfaları da tara" bir satır.
- [ ] **Step 2:** Run: `npm run paket && npm test` · Expected: zip yeniden üretildi, tüm testler PASS.
- [ ] **Step 3:** Commit: `git commit -am "Sunum notu ve paket"`; push: `git push fork main:surum-0.9` (PR #1 güncellenir).
