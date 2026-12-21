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
async function sayfaAc(adres,genislik=1280){
 const context=await tarayici.newContext({viewport:{width:genislik,height:800}});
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
   const page=await sayfaAc(taban+'/'+sayfa);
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
