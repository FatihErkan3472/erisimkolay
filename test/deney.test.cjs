// Deney sayfası: sitenin ortak tasarımını kullanır, oturum sürerken menü kapanır, akış baştan sona çalışır.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {kok,oku,sunucuBaslat}=require('./yardimci.cjs');
const {kapat}=require('../scanner.cjs');
const playwright=require('playwright');
let tarayici=null,sunucu=null;
test.before(async()=>{
 for(const s of [{},{channel:'msedge'},{channel:'chrome'}]){try{tarayici=await playwright.chromium.launch(s);break;}catch{}}
 if(tarayici)sunucu=await sunucuBaslat();
});
test.after(async()=>{await tarayici?.close();await sunucu?.kapat();await kapat();});

test('deney sayfası ortak tasarımı ve menüyü kullanır',()=>{
 const d=oku('deney.html'),menu=s=>[.../<nav class="topnav"[\s\S]*?<\/nav>/.exec(s)[0].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map(m=>m[1]);
 assert.match(d,/<link rel="stylesheet" href="stil\.css">/);
 assert.deepEqual(menu(d),menu(oku('rehber.html')));
});

test('deney akışı: menü oturumda kapanır, ihlal ve taşma yok, kayıt oluşur',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const axe=fs.readFileSync(path.join(kok,'vendor/axe.min.js'),'utf8');
 const context=await tarayici.newContext({viewport:{width:375,height:800},reducedMotion:'reduce'});
 try{
  const p=await context.newPage(),kayitlar=[];
  p.on('dialog',d=>d.accept());
  // Test verisi gerçek deney kayıtlarına karışmasın.
  await p.route('**/api/deney-kayit',r=>{kayitlar.push(r.request().postDataJSON());return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});});
  const denetle=async(ad,menuAcik)=>{
   await p.evaluate(axe);
   assert.deepEqual(await p.evaluate(async()=>(await axe.run(document)).violations.map(v=>v.id)),[],ad);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),ad+': yatay taşma');
   assert.equal(await p.locator('#menu').isVisible(),menuAcik,ad+': menü');
   assert.equal(await p.locator('#marka[href]').count(),menuAcik?1:0,ad+': marka bağlantısı');
  };
  await p.goto(sunucu.adres+'/deney');await denetle('başlangıç',true);
  await p.fill('#pid','K01');await p.selectOption('#exp','0-1');await p.selectOption('#a11y','hayir');await p.check('#consent');
  await p.click('#setup-form button[type=submit]');await denetle('görev tanıtımı',false);
  for(const g of [1,2]){
   await p.click('#start-task');await p.waitForFunction(()=>!document.getElementById('finish').disabled,null,{timeout:15000});
   assert.equal(await p.evaluate(()=>document.getElementById('code').scrollTop),0);
   await denetle('görev '+g,false);
   await p.click('#finish');await p.waitForSelector('#survey:not([hidden])',{timeout:15000});await denetle('anket',false);
   await p.check('input[name=clarity][value="4"]');await p.check('input[name=difficulty][value="2"]');await p.click('#survey-form button[type=submit]');
  }
  await p.waitForSelector('#done:not([hidden])');
  assert.deepEqual(kayitlar.map(k=>[k.task,k.condition,k.initialNodes]),[['A','tr',4],['B','std',4]]);
  await p.click('#new-session');await p.click('details.veri summary');await denetle('kayıtlı veriler',true);
 }finally{await context.close();}
});
