# Koyu Tema ve Animasyonlu Yeniden Tasarım Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ana sayfa, kural rehberi ve elle kontrol sayfasını koyu, animasyonlu, profesyonel bir ürün görünümüne taşımak; işlev ve erişilebilirlik aynen kalır.

**Architecture:** `stil.css` yeni koyu tasarım değişkenleriyle yeniden yazılır (baskı kipi beyaz kalır). Yeni `hareket.js` (bağımlılıksız) kaydırınca belirme, sayaç ve menü durumunu yönetir; `prefers-reduced-motion` ve JS'siz durumda içerik hemen görünür. HTML'de yalnızca üst bölüm çizimi, altbilgi ve `data-belir` işaretleri eklenir; mevcut kimlikler korunur.

**Tech Stack:** Saf HTML/CSS/JS, yerel yazı tipleri (Atkinson Hyperlegible Next, IBM Plex Mono), Playwright + node:test, axe-core 4.10.3.

**Spec:** `docs/superpowers/specs/2026-12-22-koyu-tema-yeniden-tasarim-design.md`

## Global Constraints

- CSP değişmez: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:` — dış kaynak, CDN, kütüphane yok; internetsiz çalışır.
- Korunacak kimlik/sınıflar: `#scan-form #site-url #scan-button #cok-sayfa #scan-demo #scan-demo-fixed #scan-section #scan-results #scan-status #cok-sayfa-durdur #diger-araclar #yer-imi #kod-alani #open-report #print-report #download-report .intro-band#arama .ozet .oge-tarif .site-ozeti figure.oge-gorsel .finding .ring .card .page-line .skip-link .brand-version`.
- `deney.html` değişmez.
- Tasarım değişkenleri (koyu zemin üzerinde ölçülen kontrastlar):

| Değişken | Değer | Not |
|---|---|---|
| `--bg` | `#0b1020` | sayfa zemini |
| `--surface` | `#121a2e` | panel/kart |
| `--surface-subtle` | `#1a2440` | tablo başlığı, durum kutusu |
| `--border` | `#26324d` | süs çizgisi |
| `--border-strong` | `#5a6b90` | form alanı kenarı (3,25:1, SC 1.4.11) |
| `--ink` | `#e8edf7` | 13,05:1 en kötü yüzeyde |
| `--ink-secondary` | `#c3cbe0` | 9,44:1 |
| `--ink-muted` | `#9aa6c2` | 6,28:1 |
| `--accent` | `#4cc9f0` | vurgu, odak halkası (9,85:1); üzerinde yazı `#04111f` (9,88:1) |
| `--link` | `#7fd6f5` | bağlantı (9,37:1) |
| `--crit` / `--crit-bg` | `#ff8f8f` / `#2a1418` | 7,9:1 |
| `--ser` / `--ser-bg` | `#ffb37a` / `#2a1b10` | 9,49:1 |
| `--mod` / `--mod-bg` | `#f2d36b` / `#262010` | 11,03:1 |
| `--min` / `--min-bg` | `#9cbcff` / `#121e3a` | 8,68:1 |
| `--ok` / `--ok-bg` | `#6ee7a0` / `#0f2419` | 10,57:1 |

- Baskı (`@media print`): beyaz zemin, koyu yazı; mevcut baskı kuralları korunur.
- `prefers-reduced-motion: reduce` → tüm animasyon/geçiş ~0, `[data-belir]` öğeleri hemen görünür.
- Yeni dosya `hareket.js` `server.cjs` `assets` kümesine ve `araclar/paketle.cjs` `dosyalar` listesine eklenir.
- Sayfa axe denetimi (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice) tam ve web sürümünde 0 ihlal.

## Review Focus

1. Windows Yüksek Kontrast / `forced-colors: active` → düğmeler, alanlar, kartlar kenarlıklarıyla seçilebilir kalır (saydam yerine gerçek `border` kullanılır) (Task 1 testi).
2. 320 px genişlik / %400 yakınlaştırma → üç sayfada yatay kaydırma yok, çizim gizlenir veya küçülür (Task 4 testi).
3. JavaScript kapalı → `[data-belir]` içerik görünür, sayfa okunur (Task 3 testi).
4. Koyu zeminde klavye odağı → `:focus-visible` halkası görünür (outline yok sayılmaz) (Task 1 testi).
5. Uzun URL / uzun bulgu metni / geniş tablo koyu kartlarda taşmaz; yazdırılan rapor beyaz çıkar (Task 1 testi + mevcut 375 px testi).

---

### Task 1: Koyu tema temeli

**Files:**
- Modify: `stil.css` (renk değişkenleri ve tüm bileşenler: başlık, panel, form, düğme, `.finding`, rozetler, `.card`, `.ring`, tablolar, `details`, kod alanı, `.ozet`, `.site-ozeti`, `.ek-*` elle kontrol stilleri, `.notice/.summary/.loading` durum kutuları, baskı)
- Test: `test/arayuz.test.cjs`

**Interfaces:**
- Produces: Global Constraints tablosundaki CSS değişken adları (sonraki görevler bunları kullanır).

- [ ] **Step 1: Write the failing tests**

```js
test('koyu tema: zemin koyu, odak halkası görünür',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const sayfa of ['index.html','rehber.html','elle-kontrol.html']){
  const page=await sayfaAc(tam.adres+'/'+sayfa);
  const zemin=await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
  assert.equal(zemin,'rgb(11, 16, 32)',sayfa);
  await page.context().close();
 }
 const page=await sayfaAc(tam.adres+'/');
 await page.focus('#site-url');
 const o=await page.evaluate(()=>{const s=getComputedStyle(document.activeElement);return {stil:s.outlineStyle,genislik:parseFloat(s.outlineWidth),golge:s.boxShadow};});
 assert.ok((o.stil!=='none'&&o.genislik>=2)||o.golge!=='none',JSON.stringify(o));
 await page.context().close();
});

test('baskı kipinde rapor beyaz',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await page.emulateMedia({media:'print'});
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
 await page.context().close();
});

test('yüksek kontrast kipinde düğme ve alan kenarlıkları var',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await page.emulateMedia({forcedColors:'active'});
 for(const s of ['#site-url','#scan-button','#scan-demo-fixed']){
  const g=await page.evaluate(s=>parseFloat(getComputedStyle(document.querySelector(s)).borderTopWidth),s);
  assert.ok(g>=1,s);
 }
 await page.context().close();
});
```

- [ ] **Step 2: Run to verify failure** — Run: `node --test test/arayuz.test.cjs` · Expected: FAIL `koyu tema` (zemin `rgb(245, 247, 250)`); diğer ikisi geçebilir (mevcut davranışı sabitler).

- [ ] **Step 3: Implement** — `:root` değişkenlerini tablodaki değerlerle değiştir; açık renk sabit kodlanmış tüm `#fff`, `#ffffff`, `#f…` değerlerini değişkenlere çevir (baskı bloğu hariç). Odak: `:focus-visible{outline:3px solid var(--accent);outline-offset:2px}`. Birincil düğme `background:var(--accent);color:#04111f`. Saydam kenarlık kullanma (Review Focus 1). Kod düzenleyici zemini `--bg`'den bir ton koyu (`#070b16`).

- [ ] **Step 4: Run to verify pass** — Run: `npm test` · Expected: tümü PASS (axe testi kontrastı da doğrular).

- [ ] **Step 5: Commit** — `git commit -am "Koyu tema temeli"`

---

### Task 2: Üst bölüm çizimi, menü ve altbilgi

**Files:**
- Modify: `index.html` (`.intro-inner` içine `<div class="hero-gorsel" aria-hidden="true"><svg …></svg></div>`; altbilgi), `rehber.html`, `elle-kontrol.html` (altbilgi + `hareket.js` betiği), `stil.css`, `server.cjs` (`assets`), `araclar/paketle.cjs` (`dosyalar`)
- Create: `hareket.js`
- Test: `test/arayuz.test.cjs`

**Interfaces:**
- Produces: `hareket.js` — tarayıcı betiği, global ad bırakmaz; `<html>` öğesine `js-hareket` sınıfı ekler; `scrollY>8` iken `.site-header` öğesine `kaydirildi` sınıfı ekler. Task 3 aynı dosyaya ekleme yapar.
- `footer.site-footer` üç sayfada aynı içerik: proje adı + `.brand-version`, "WCAG 2.2", "Aile ve Sosyal Hizmetler Bakanlığı A seviyesi kontrol listesi", "axe-core (MPL 2.0)".

- [ ] **Step 1: Write the failing tests**

```js
test('üst bölüm çizimi geniş ekranda görünür, dar ekranda taşmaz',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 let page=await sayfaAc(tam.adres+'/');
 assert.ok(await page.locator('.hero-gorsel svg').isVisible());
 assert.equal(await page.locator('.hero-gorsel').getAttribute('aria-hidden'),'true');
 await page.context().close();
 page=await sayfaAc(tam.adres+'/',375);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=375);
 await page.context().close();
});

test('menü kaydırınca belirginleşir, altbilgi standartları anar',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const sayfa of ['index.html','rehber.html','elle-kontrol.html']){
  const page=await sayfaAc(tam.adres+'/'+sayfa);
  assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('js-hareket')),true,sayfa);
  await page.evaluate(()=>scrollTo(0,400));
  await page.waitForFunction(()=>document.querySelector('.site-header').classList.contains('kaydirildi'));
  const alt=await page.locator('footer.site-footer').innerText();
  for(const ifade of ['WCAG 2.2','Bakanlığı','axe-core'])assert.ok(alt.includes(ifade),sayfa+': '+ifade);
  await page.context().close();
 }
});
```
`test/kurallar.test.cjs` içine:
```js
test('hareket.js sunucuda ve pakette',()=>{
 assert.match(oku('server.cjs'),/'\/hareket\.js'/);
 assert.match(oku('araclar/paketle.cjs'),/'hareket\.js'/);
});
```

- [ ] **Step 2: Run to verify failure** — Run: `npm test` · Expected: FAIL (`.hero-gorsel` yok, `hareket.js` yok).

- [ ] **Step 3: Implement**
  - SVG çizim (satır içi, ~360×260): koyu tarayıcı penceresi çerçevesi, içinde başlık/görsel/düğme/metin satırı blokları; yukarıdan aşağı geçen yatay `.tarama-cizgisi`; iki bloğun çevresinde sırayla beliren kırmızı (`--crit`) kesik çerçeve `.isaret`; köşede "3 sorun" benzeri rozet. Animasyonlar CSS `@keyframes` (döngü 6–8 sn). `max-width:900px` altında `.hero-gorsel{display:none}`.
  - Üst bölüm zemini: `--bg` üzerinde çok hafif ızgara (`background-image: linear-gradient` çizgileri, opaklık ≤ .06) ve tek bir yumuşak vurgu ışığı; degrade yazı yok.
  - `.site-header`: `position:sticky`, `background: rgb(11 16 32 / .72)` + `backdrop-filter: blur(10px)`; `.kaydirildi` iken alt kenarlık ve gölge.
  - `hareket.js` Interfaces'teki davranışlar (pasif `scroll` dinleyicisi).

- [ ] **Step 4: Run to verify pass** — Run: `npm test` · Expected: PASS.

- [ ] **Step 5: Commit** — `git add hareket.js && git commit -am "Ust bolum cizimi, yapiskan menu ve altbilgi"`

---

### Task 3: Hareketler (belirme, sayaç, halka, tarama ilerlemesi)

**Files:**
- Modify: `hareket.js`, `stil.css`, `index.html` (bölümlere `data-belir`; `summaryCards` sonrası `window.erisimHareket?.say(kok)` çağrısı), `rehber.html`, `elle-kontrol.html` (`data-belir`)
- Test: `test/arayuz.test.cjs`

**Interfaces:**
- Consumes: Task 2 `hareket.js`, `js-hareket` sınıfı.
- Produces:
  - `[data-belir]` öğeleri: `html.js-hareket [data-belir]:not(.gorundu)` saydam ve 12px aşağıda; IntersectionObserver görünce `gorundu` ekler. Hareketi azalt kipinde ya da IntersectionObserver yoksa hepsine hemen `gorundu`.
  - `window.erisimHareket={say(kok:Element)}` — `kok` içindeki `[data-say]` öğelerinin metnini 0'dan `data-say` değerine ~700 ms'de sayar (önek/sonek korunur, ör. `%`); hareketi azalt kipinde hemen son değeri yazar. `summaryCards` halka içindeki `%NN` ve kart sayılarına `data-say` verir.
  - `.ring` dolumu: CSS `@property --p` ile `--p` 0'dan değerine geçiş.
  - `#scan-status.loading`: akan ilerleme çubuğu (`::after`).

- [ ] **Step 1: Write the failing tests**

```js
test('hareketi azalt: içerik hemen görünür, animasyon yok',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const context=await tarayici.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 const page=await context.newPage();await page.goto(tam.adres+'/');
 assert.ok(await page.locator('[data-belir]').count()>=3);
 assert.equal(await page.evaluate(()=>[...document.querySelectorAll('[data-belir]')].every(e=>getComputedStyle(e).opacity==='1')),true);
 const sure=await page.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.hero-gorsel .tarama-cizgisi')).animationDuration));
 assert.ok(sure<0.001,String(sure));
 await context.close();
});

test('JavaScript kapalıyken içerik görünür',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const context=await tarayici.newContext({javaScriptEnabled:false});
 const page=await context.newPage();await page.goto(tam.adres+'/');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('diger-araclar')).opacity),'1');
 await context.close();
});

test('puan sayacı doğru değerde biter, bölümler kaydırınca belirir',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('kod-alani')).opacity),'0');
 await page.click('#scan-demo');
 await page.waitForSelector('#scan-results .ring',{timeout:60000});
 await page.waitForTimeout(1500);
 const etiket=await page.locator('#scan-results .ring').getAttribute('aria-label');
 const yuzde=/yüzde (\d+)/.exec(etiket)[1];
 assert.equal(await page.locator('#scan-results .ring strong').innerText(),'%'+yuzde);
 await page.locator('#kod-alani').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>getComputedStyle(document.getElementById('kod-alani')).opacity==='1');
 await page.context().close();
});
```

- [ ] **Step 2: Run to verify failure** — Run: `node --test test/arayuz.test.cjs` · Expected: FAIL (`[data-belir]` yok, `.tarama-cizgisi` süresi > 0 değil ise hata; `#kod-alani` opaklığı `1`).

- [ ] **Step 3: Implement** Interfaces; `data-belir` en az `#scan-section`, `#diger-araclar`, `#kod-alani` ve geçmiş/sürüm panellerine; mevcut `prefers-reduced-motion` bloğu korunur ve `[data-belir]{opacity:1;transform:none}` eklenir.

- [ ] **Step 4: Run to verify pass** — Run: `npm test` · Expected: PASS.

- [ ] **Step 5: Commit** — `git commit -am "Hareketler: belirme, sayac, halka, tarama ilerlemesi"`

---

### Task 4: Rehber ve elle kontrol uyumu, kimlik, paket

**Files:**
- Modify: `rehber.html`, `elle-kontrol.html` (gerekirse yerleşim sınıfları), `stil.css`, `favicon.svg`, `og-gorsel.png` (yeni renklerle yeniden üretim), `design-system/erisimkolay/MASTER.md`, `erisimkolay-tam-surum.zip`
- Test: `test/arayuz.test.cjs`

- [ ] **Step 1: Write the failing test**

```js
test('320px: üç sayfada yatay taşma yok',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const sayfa of ['index.html','rehber.html','elle-kontrol.html']){
  const page=await sayfaAc(tam.adres+'/'+sayfa,320);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=320,sayfa);
  await page.context().close();
 }
});
```

- [ ] **Step 2: Run** — Run: `node --test test/arayuz.test.cjs` · Expected: geçerse mevcut davranışı sabitler; kalırsa taşan öğe düzeltilir.

- [ ] **Step 3: Implement** — rehber kartları ve elle kontrol alanları koyu temada ekran görüntüsüyle elle gözden geçirilir (1280 ve 375 px); `MASTER.md` renk tablosu Global Constraints'teki değerlerle, "koyu üst bölüm ve giriş animasyonu yok" kuralı kaldırılmış olarak güncellenir; favicon ve paylaşım görseli yeni renklerle; `npm run paket`.

- [ ] **Step 4: Run** — Run: `npm run paket && npm test` · Expected: zip üretildi, tümü PASS.

- [ ] **Step 5: Commit** — `git commit -am "Rehber ve elle kontrol uyumu, kimlik, paket"`
