// Arayüz testleri: tam sürüm (server.cjs) ve web sürümü (statik dosyalar) gerçek tarayıcıda açılır. Tarayıcı yoksa atlanır.
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {kok,sunucuBaslat,statikSunucu}=require('./yardimci.cjs');

let tarayici=null,tam=null,web=null;
test.before(async()=>{
 for(const secenek of [{channel:'msedge'},{channel:'chrome'},{}]){try{tarayici=await chromium.launch({headless:true,...secenek});break;}catch{}}
 if(!tarayici)return;
 tam=await sunucuBaslat();web=await statikSunucu();
});
test.after(async()=>{await tarayici?.close();await tam?.kapat();await web?.kapat();await require('../scanner.cjs').kapat();});
async function sayfaAc(adres,genislik=1280,secenek={}){
 const context=await tarayici.newContext({viewport:{width:genislik,height:800},...secenek});
 const page=await context.newPage();
 await page.goto(adres,{waitUntil:'load'});
 return page;
}

test('tam sürüm: ilk ekranda adres kutusu ve Tara düğmesi',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 for(const s of ['#site-url','#scan-button']){
  assert.ok(await page.locator(s).isVisible(),s+' görünmüyor');
  const b=await page.locator(s).boundingBox();
  assert.ok(b.y+b.height<800,s+' ilk ekranda değil: '+b.y);
 }
 assert.equal(await page.locator('#cok-sayfa').count(),1);
 assert.equal(await page.locator('#cok-sayfa').isChecked(),false);
 assert.equal(await page.locator('.spec-ledger').count(),0);
 assert.equal(await page.locator('.capabilities').count(),0);
 assert.equal(await page.locator('#diger-araclar').count(),1);
 await page.context().close();
});

test('web sürümü: adres kutusu görünür, taranınca tam sürüm açıklaması',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(web.adres+'/index.html');
 assert.ok(await page.locator('#site-url').isVisible());
 await page.fill('#site-url','tripyon.com');
 await page.click('#scan-button');
 assert.match(await page.locator('#scan-status').innerText(),/bilgisayara kurulan sürümde/);
 assert.equal(await page.locator('#scan-status a[href$=".zip"]').count(),1);
 await page.context().close();
});

test('sayfa kendi erişilebilirlik denetiminden geçer (tam ve web)',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const taban of [tam.adres,web.adres]){
  for(const sayfa of ['index.html','rehber.html','elle-kontrol.html']){
   // Hareketi azalt kipi: kaydırınca belirecek bölümler de görünür olsun ki axe kontrastlarını denetlesin.
   const page=await sayfaAc(taban+'/'+sayfa,1280,{reducedMotion:'reduce'});
   await page.addScriptTag({path:path.join(kok,'vendor/axe.min.js')});
   const ihlaller=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})).violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).join(', ')));
   assert.deepEqual(ihlaller,[],taban+'/'+sayfa);
   await page.context().close();
  }
 }
});

test('mobil 375px: yatay taşma yok',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const taban of [tam.adres,web.adres]){
  const page=await sayfaAc(taban+'/index.html',375);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=375,taban);
  await page.context().close();
 }
});

test('demo raporu: özet, etkilenenler ve insan diliyle tarif',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await page.click('#scan-demo');
 await page.waitForSelector('#scan-results article.finding',{timeout:60000});
 const ozet=page.locator('#scan-results .ozet');
 assert.match(await ozet.innerText(),/Önce bunları düzelt/);
 const maddeler=ozet.locator('ol > li');
 assert.equal(await maddeler.count(),3);
 const hedef=await maddeler.first().locator('a').getAttribute('href');
 assert.match(hedef,/^#bulgu-/);
 assert.equal(await page.locator(hedef).count(),1,hedef+' bulunamadı');
 assert.match(await ozet.innerText(),/Kimler etkileniyor/);
 assert.ok(await ozet.locator('ul > li').count()>=1);
 const tarifler=await page.locator('#scan-results .oge-tarif').allInnerTexts();
 assert.ok(tarifler.some(x=>/"Kabul ediyorum" yazan|yazısı olmayan düğme/.test(x)),tarifler.join(' | '));
 assert.ok(tarifler.every(x=>!/data-ek-satir|:nth-child/.test(x)));
 assert.ok(await page.locator('#scan-results figure.oge-gorsel img').first().isVisible(),'ekran görüntüsü görünmüyor');
 await page.context().close();
});

test('kod kontrolü: tarif ve koda git',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await page.click('#run');
 await page.waitForSelector('#results article.finding',{timeout:30000});
 assert.match((await page.locator('#results .oge-tarif').allInnerTexts()).join(' '),/Satır \d+/);
 assert.ok(await page.locator('#results button',{hasText:'koda git'}).first().isVisible());
 assert.match(await page.locator('#results article.finding').first().getAttribute('id'),/^kod-bulgu-/);
 await page.context().close();
});

test('atlama bağlantısı adres formuna götürür',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 const hedef=await page.locator('.skip-link').getAttribute('href');
 assert.equal(await page.locator(hedef+' #site-url').count(),1,hedef);
 await page.context().close();
});

// Sahte /api/scan ile çoklu sayfa akışı: Taranamadı satırı, geçmiş, odak, Durdur.
function sahteRapor(url,baglantilar=[]){return {url,time:new Date().toISOString(),version:'4.10.3',rules:['image-alt','document-title'],violations:[{id:'image-alt',impact:'critical',help:'',description:'',helpUrl:'',nodes:[{target:['img'],html:'<img src="a.jpg">',failureSummary:''}]}],incomplete:[],passes:['document-title'],inapplicable:[],blocked:0,resourceIssues:[],quality:{limited:false,pageInfo:{textLength:500}},baglantilar};}
async function sahteSite(page,gecikme=0){
 await page.route('**/api/scan',async route=>{
  const {url}=JSON.parse(route.request().postData());
  if(url!=='ornek.com')await new Promise(r=>setTimeout(r,gecikme));
  if(url==='https://ornek.com/b')return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Site HTTP 403 yanıtı verdi.'})});
  const rapor=url==='ornek.com'?sahteRapor('https://ornek.com/',['https://ornek.com/a','https://ornek.com/b','https://ornek.com/c']):sahteRapor(url);
  route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rapor)});
 });
}
test('çoklu sayfa: taranamayan satır, geçmiş ve odak korunur',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await page.evaluate(()=>localStorage.clear());
 await sahteSite(page);
 await page.fill('#site-url','ornek.com');await page.check('#cok-sayfa');await page.click('#scan-button');
 await page.waitForSelector('.site-ozeti',{timeout:30000});
 assert.equal(await page.locator('.site-ozeti tbody tr').count(),4);
 assert.match(await page.locator('.site-ozeti').innerText(),/Taranamadı: Site HTTP 403/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('erisimkolay-gecmis-v1')).length),3);
 await page.locator('.site-ozeti button').nth(1).focus();await page.keyboard.press('Enter');
 assert.match(await page.locator('.page-line').innerText(),/ornek\.com\/a/);
 assert.equal(await page.locator('.site-ozeti').count(),1);
 assert.notEqual(await page.evaluate(()=>document.activeElement.tagName),'BODY');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('erisimkolay-gecmis-v1')).length),3);
 await page.context().close();
});
test('çoklu sayfa: Durdur kalanları atlar, odak kaybolmaz',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await sahteSite(page,1500);
 await page.fill('#site-url','ornek.com');await page.check('#cok-sayfa');await page.click('#scan-button');
 await page.waitForSelector('#cok-sayfa-durdur:visible',{timeout:30000});
 await page.locator('#cok-sayfa-durdur').focus();await page.keyboard.press('Enter');
 await page.waitForSelector('.site-ozeti',{timeout:30000});
 assert.match(await page.locator('#scan-status').innerText(),/durduruldu/);
 assert.ok(await page.locator('.site-ozeti tbody tr').count()<4);
 assert.notEqual(await page.evaluate(()=>document.activeElement.tagName),'BODY');
 await page.context().close();
});

test('zemin beyaz, odak halkası görünür',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const sayfa of ['index.html','rehber.html','elle-kontrol.html']){
  const page=await sayfaAc(tam.adres+'/'+sayfa);
  const zemin=await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
  assert.equal(zemin,'rgb(255, 255, 255)',sayfa);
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

test('baskıda menü, form ve araçlar gizlenir',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await page.emulateMedia({media:'print'});
 for(const s of ['.site-header','.intro-band','#diger-araclar','#kod-alani','footer'])
  assert.equal(await page.evaluate(s=>getComputedStyle(document.querySelector(s)).display,s),'none',s);
 await page.context().close();
});

test('rehber ve elle kontrol özet kutusu düzenli',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const sayfa of ['rehber.html','elle-kontrol.html']){
  const page=await sayfaAc(tam.adres+'/'+sayfa);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.spec-ledger')).display),'grid',sayfa);
  await page.context().close();
 }
});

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
  await page.waitForFunction(()=>document.querySelector('.site-header').classList.contains('kaydirildi'),{},{timeout:5000});
  const alt=await page.locator('footer.site-footer').innerText();
  for(const ifade of ['WCAG 2.2','Bakanlığı','axe-core'])assert.ok(alt.includes(ifade),sayfa+': '+ifade);
  await page.context().close();
 }
});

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

test('320px: üç sayfada yatay taşma yok',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const sayfa of ['index.html','rehber.html','elle-kontrol.html']){
  const page=await sayfaAc(tam.adres+'/'+sayfa,320);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=320,sayfa);
  await page.context().close();
 }
});

test('klavye odağı belirmemiş bölümü hemen görünür yapar',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('kod-alani')).opacity),'0');
 await page.focus('#bad');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('kod-alani')).opacity),'1');
 await page.context().close();
});

test('birincil düğmeye klavyeyle basılıyken yazı okunur',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/',1280,{reducedMotion:'reduce'});
 await page.focus('#scan-button');await page.keyboard.down('Space');await page.waitForTimeout(300);
 const [zemin,yazi]=await page.evaluate(()=>{const s=getComputedStyle(document.getElementById('scan-button'));return [s.backgroundColor,s.color];});
 await page.keyboard.up('Space');
 const L=c=>{const [r,g,b]=c.match(/\d+/g).slice(0,3).map(x=>{x/=255;return x<=0.03928?x/12.92:((x+0.055)/1.055)**2.4;});return 0.2126*r+0.7152*g+0.0722*b;};
 const [a,b]=[L(zemin),L(yazi)].sort((x,y)=>y-x);
 assert.ok((a+0.05)/(b+0.05)>=4.5,zemin+' / '+yazi);
 await page.context().close();
});

test('hareketi azalt: tarama ilerleme çizgisi donmuş halde görünmez',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/',1280,{reducedMotion:'reduce'});
 await page.evaluate(()=>{document.getElementById('scan-status').className='loading';});
 assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('scan-status'),'::after').display),'none');
 await page.context().close();
});

// Tasarım iyileştirmesi: adımlar bandı, boş sonuç örneği, bulgu kartı düzeni, tek parça kod bölümü.
test('nasıl çalışır: üç adım görünür, baskıda gizli',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const taban of [tam.adres,web.adres]){
  const page=await sayfaAc(taban+'/index.html',1280,{reducedMotion:'reduce'});
  const adimlar=page.locator('#nasil-calisir ol > li');
  assert.equal(await adimlar.count(),3,taban);
  assert.ok(await adimlar.first().locator('p:visible').count()===1,'birinci adımda tek açıklama görünmeli: '+taban);
  await page.emulateMedia({media:'print'});
  assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('nasil-calisir')).display),'none');
  await page.context().close();
 }
});

test('boş sonuç alanı örnek bulgu gösterir, rapor gelince kaybolur',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/',1280,{reducedMotion:'reduce'});
 const bos=page.locator('#bos-durum');
 assert.ok(await bos.isVisible());
 assert.match(await bos.innerText(),/Örnek bulgu/);
 assert.match(await bos.innerText(),/Sepete ekle, düğme/);
 await page.emulateMedia({media:'print'});assert.equal(await bos.isVisible(),false,'baskıda örnek bulgu olmamalı');
 await page.emulateMedia({media:'screen'});
 await page.click('#bos-demo');
 await page.waitForSelector('#scan-results article.finding',{timeout:60000});
 assert.equal(await bos.isVisible(),false);
 // Odak, kaybolan düğmeyle birlikte yitmemeli.
 assert.notEqual(await page.evaluate(()=>document.activeElement.tagName),'BODY');
 await page.context().close();
});

test('bulgu kartı: renkli başlık, metnin yanında görüntü, kalan yerler ayrıntıda',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/',1280,{reducedMotion:'reduce'});
 await page.click('#scan-demo');
 await page.waitForSelector('#scan-results article.finding',{timeout:60000});
 const olcu=await page.evaluate(()=>[...document.querySelectorAll('#scan-results article.finding')].map(a=>{
  const bas=a.querySelector('.bulgu-bas'),img=a.querySelector('.bulgu-govde figure img'),metin=a.querySelector('.bulgu-metin').getBoundingClientRect();
  return {id:a.id,renk:getComputedStyle(bas).backgroundColor,simge:!!bas.querySelector('svg[aria-hidden="true"]'),genis:img?img.naturalWidth:0,olcek:img?img.getBoundingClientRect().width/img.naturalWidth:1,yanYana:img?img.getBoundingClientRect().left>=metin.right:null,acikYer:a.querySelectorAll('.bulgu-govde .oge-yer').length};
 }));
 assert.ok(olcu.every(o=>o.simge&&o.renk!=='rgb(255, 255, 255)'&&o.renk!=='rgba(0, 0, 0, 0)'),JSON.stringify(olcu));
 assert.ok(olcu.some(o=>o.yanYana===true)&&olcu.every(o=>!o.genis||o.yanYana===(o.genis<=520)),JSON.stringify(olcu));
 assert.ok(olcu.every(o=>o.olcek>=0.75),'ekran görüntüsü okunmayacak kadar küçülmemeli: '+JSON.stringify(olcu));
 assert.ok(olcu.every(o=>o.acikYer===1),'yalnızca ilk yer açık olmalı');
 const diger=page.locator('#scan-results details.diger-yerler');
 assert.ok(await diger.count()>=1);
 assert.equal(await diger.first().evaluate(d=>d.open),false);
 await page.context().close();
});

test('rapor ekranı kendi denetiminden geçer ve telefonda taşmaz',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const genislik of [1280,375]){
  const page=await sayfaAc(tam.adres+'/',genislik,{reducedMotion:'reduce'});
  await page.click('#scan-demo');await page.waitForSelector('#scan-results article.finding',{timeout:60000});
  await page.click('#run');await page.waitForSelector('#results article.finding',{timeout:30000});
  await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=genislik,'taşma '+genislik);
  await page.addScriptTag({path:path.join(kok,'vendor/axe.min.js')});
  const ihlaller=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})).violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target.join(' ')).join(', ')));
  assert.deepEqual(ihlaller,[],String(genislik));
  await page.context().close();
 }
});

test('kod bölümü tek parça: boşken neye bakıldığını anlatır, sonuç gelince çekilir',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/',1280,{reducedMotion:'reduce'});
 assert.ok(await page.locator('.kod-bos').isVisible());
 const fark=await page.evaluate(()=>{const k=document.getElementById('kod-alani').getBoundingClientRect(),s=document.querySelector('#kod-alani > section:last-child').getBoundingClientRect();return Math.abs(k.bottom-s.bottom);});
 assert.ok(fark<=2,'sonuç sütunu kutunun altına kadar inmeli: '+fark);
 await page.click('#run');await page.waitForSelector('#results article.finding',{timeout:30000});
 assert.equal(await page.locator('.kod-bos').isVisible(),false);
 await page.context().close();
});

test('üst bölüm ve adım animasyonları 5 saniye içinde biter (WCAG 2.2.2)',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 await page.evaluate(()=>document.querySelectorAll('[data-belir]').forEach(e=>e.classList.add('gorundu')));
 const uzun=await page.evaluate(()=>document.getAnimations().map(a=>({ad:a.animationName||a.transitionProperty,son:a.effect.getComputedTiming().endTime})).filter(a=>!(a.son<=5000)));
 assert.deepEqual(uzun,[]);
 await page.context().close();
});

test('logo: bütün sayfalarda aynı, sürüm yazısı ve üst rozet yok, açılışta ve üzerine gelince canlanır',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const cizimler=new Set();
 for(const sayfa of ['index.html','rehber.html','elle-kontrol.html','deney.html']){
  const context=await tarayici.newContext({viewport:{width:1280,height:800}});
  // Açılış animasyonu kısa sürer; yavaş bilgisayarda kaçmasın diye başlayanlar sayfa açılmadan önce kaydedilmeye başlanır.
  await context.addInitScript(()=>{window.baslayan=[];document.addEventListener('animationstart',e=>{if(e.target.closest?.('svg.logo'))window.baslayan.push(e.animationName);},true);});
  const page=await context.newPage();await page.goto(tam.adres+'/'+sayfa,{waitUntil:'load'});
  assert.equal((await page.locator('a.brand').innerText()).trim(),'ErişimKolay',sayfa);
  assert.equal(await page.locator('.brand-version,.ust-etiket').count(),0,sayfa);
  cizimler.add(await page.locator('a.brand svg.logo').innerHTML());
  const adlar=()=>page.evaluate(()=>document.querySelector('svg.logo').getAnimations({subtree:true}).map(a=>a.animationName).sort());
  await page.waitForFunction(()=>window.baslayan.length>=3&&document.querySelector('svg.logo').getAnimations({subtree:true}).length===0,{},{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>window.baslayan.sort()),['logo-bas-in','logo-ciz','logo-zemin-in'],sayfa);
  await page.hover('a.brand');
  assert.deepEqual(await adlar(),['logo-bas-zipla','logo-govde-zipla'],sayfa+' üzerine gelince');
  // İmleç çekilince açılış animasyonu baştan oynamamalı.
  await page.mouse.move(600,700);assert.ok(!(await adlar()).includes('logo-ciz'),sayfa);
  await page.context().close();
 }
 assert.equal(cizimler.size,1);
});

// Bekleme ekranı: lazer taraması. Site görüntüsü, sorun kutuları ve aşamalar sunucunun /api/durum yanıtından gelir.
const KUCUK_JPEG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
async function bekleyenSayfa(genislik=1280,secenek={},{gecikme=4000,durum={asama:'goruntuler',no:1,goruntu:KUCUK_JPEG,sayi:7,kutular:[{x:10,y:20,g:30,b:10},{x:50,y:60,g:20,b:8}]},hata=null}={}){
 const page=await sayfaAc(tam.adres+'/',genislik,secenek);
 await page.route('**/api/scan',async route=>{await new Promise(r=>setTimeout(r,gecikme));route.fulfill(hata?{status:400,contentType:'application/json',body:JSON.stringify({error:hata})}:{status:200,contentType:'application/json',body:JSON.stringify(sahteRapor('https://ornek.com/'))}).catch(()=>{});});
 await page.route('**/api/durum',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(durum)}).catch(()=>{}));
 await page.fill('#site-url','https://www.ornek.com/urunler');await page.click('#scan-button');
 return page;
}
test('bekleme ekranı: site görüntüsü, sorun kutuları, aşama ve süre görünür; rapor gelince kapanır',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await bekleyenSayfa();
 const bekle=page.locator('#bekle');
 await bekle.waitFor({state:'visible',timeout:3000});
 assert.equal(await page.locator('#bekle-adres').textContent(),'www.ornek.com/urunler');
 await page.waitForSelector('#bekle-goruntu:visible',{timeout:3000});
 assert.equal(await page.locator('#bekle-kutular > *').count(),2);
 assert.match(await page.locator('#bekle-bulunan').innerText(),/7 sorunlu yer/);
 assert.equal(await page.locator('.asamalar li[aria-current="step"]').getAttribute('data-asama'),'goruntuler');
 assert.equal(await page.locator('.asamalar li.bitti').count(),3);
 await page.waitForFunction(()=>Number(document.getElementById('bekle-sure').textContent)>=2,{},{timeout:4000});
 await page.locator('#bekle-durdur').focus();
 await page.waitForSelector('#scan-results article.finding',{timeout:10000});
 assert.equal(await bekle.isVisible(),false);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'scan-title','odak gizlenen düğmeyle kaybolmamalı');
 await page.context().close();
});
test('bekleme ekranı: hata olunca kapanır, sonraki tarama eski görüntüyle başlamaz',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await bekleyenSayfa(1280,{},{gecikme:1500,hata:'Site HTTP 403 yanıtı verdi.'});
 await page.waitForSelector('#bekle-goruntu:visible',{timeout:3000});
 await page.waitForSelector('#scan-status.notice',{timeout:8000});
 assert.equal(await page.locator('#bekle').isVisible(),false);
 await page.unroute('**/api/durum');await page.route('**/api/durum',route=>route.fulfill({status:200,contentType:'application/json',body:'{"asama":null}'}));
 await page.click('#scan-button');await page.locator('#bekle').waitFor({state:'visible'});
 assert.equal(await page.locator('#bekle-goruntu').isVisible(),false);
 assert.equal(await page.locator('#bekle-kutular > *').count(),0);
 assert.equal(await page.locator('#bekle-bulunan').isVisible(),false);
 await page.context().close();
});
test('bekleme ekranı: hareket durdurulabilir, hareketi azaltta lazer yok',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const calisan=page=>page.evaluate(()=>document.getElementById('scan-section').getAnimations({subtree:true}).filter(a=>a.effect.getComputedTiming().endTime===Infinity&&a.playState==='running').length);
 let page=await bekleyenSayfa();
 await page.locator('#bekle').waitFor({state:'visible'});
 assert.ok(await calisan(page)>=3);
 await page.click('#bekle-durdur');assert.equal(await calisan(page),0);
 assert.match(await page.locator('#bekle-durdur').innerText(),/oynat/);
 await page.click('#bekle-durdur');assert.ok(await calisan(page)>=3);
 await page.context().close();
 page=await bekleyenSayfa(1280,{reducedMotion:'reduce'});
 await page.waitForSelector('#bekle-goruntu:visible',{timeout:3000});
 assert.equal(await calisan(page),0);
 assert.equal(await page.locator('.lazer').isVisible(),false);
 assert.equal(await page.locator('#bekle-durdur').isVisible(),false);
 await page.context().close();
});
test('bekleme ekranı kendi denetiminden geçer, dar ekranda taşmaz',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 for(const genislik of [1280,320]){
  const page=await bekleyenSayfa(genislik,{reducedMotion:'reduce'},{gecikme:15000});
  await page.waitForSelector('#bekle-goruntu:visible',{timeout:3000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=genislik,'taşma '+genislik);
  await page.addScriptTag({path:path.join(kok,'vendor/axe.min.js')});
  const ihlaller=await page.evaluate(async()=>(await axe.run('#scan-section',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})).violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).join(', ')));
  assert.deepEqual(ihlaller,[],String(genislik));
  await page.context().close();
 }
});
test('canlı durum: gerçek taramada görüntü gelir; belirteçsiz veya yabancı kimlikle bilgi verilmez',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const page=await sayfaAc(tam.adres+'/');
 const izinsiz=await page.evaluate(()=>fetch('/api/durum',{method:'POST',body:'{}'}).then(r=>r.status));
 assert.equal(izinsiz,403);
 const yanitlar=[];page.on('response',async r=>{if(r.url().endsWith('/api/durum')&&r.status()===200)yanitlar.push(await r.json().catch(()=>({})));});
 await page.click('#scan-demo');
 const yabanci=await page.evaluate(()=>sunucuIstegi('/api/durum',{kimlik:'baskasinin-taramasi',no:0}));
 assert.deepEqual(yabanci,{asama:null});
 await page.waitForSelector('#scan-results article.finding',{timeout:60000});
 assert.ok(yanitlar.some(y=>/^data:image\/jpeg;base64,/.test(y.goruntu||'')),'site görüntüsü hiç gelmedi');
 assert.ok(yanitlar.filter(y=>y.goruntu).length<=2,'aynı görüntü tekrar tekrar gönderilmemeli');
 await page.context().close();
});
