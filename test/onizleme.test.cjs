// Engelli kullanıcı gözüyle önizleme: okuma sırası (okuma.cjs) ve rapordaki bölüm (onizleme.js).
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {kok,sunucuBaslat,oku}=require('./yardimci.cjs');
const {scan,tarayiciAc,kapat}=require('../scanner.cjs');
const {okumaAl,okumaListesi}=require('../okuma.cjs');
const {raporDogrula}=require('../ortak.js');
const {okunus,gormeDurumlari,onizlemeTurleri}=require('../onizleme.js');
const {chromium}=require('playwright');
let kapali=null,arayuz=null,sunucu=null;
test.before(async()=>{
 try{kapali=await tarayiciAc();}catch(e){if(!/Tarayıcı bulunamadı/.test(e.message))throw e;return;}
 for(const s of [{channel:'msedge'},{channel:'chrome'},{}]){try{arayuz=await chromium.launch(s);break;}catch{}}
 sunucu=await sunucuBaslat();
});
test.after(async()=>{await kapali?.close();await arayuz?.close();await sunucu?.kapat();await kapat();});

test('okuma: sıra, tür, durum ve adsız öğeler tarayıcının erişilebilirlik ağacından gelir',async t=>{
 if(!kapali)return t.skip('tarayıcı yok');
 const c=await kapali.newContext();
 try{
  const p=await c.newPage();
  await p.setContent('<!doctype html><html lang="tr"><title>Mağaza</title><nav aria-label="Ana"><ul><li><a href="/a">Ana <b>sayfa</b></a></li><li><a href="/s"><i>\ue001</i></a></li></ul></nav><h1>Hoş geldin</h1>'+
   '<p>Bugün <strong>büyük</strong> <span>indirim</span> var</p><div>Bir</div><div>İki</div><a href="/x">X</a>, <img src="a.png"><img src="b.png" alt=""><div hidden>Gizli</div><p aria-hidden="true">Yok say</p>'+
   '<button aria-expanded="false">Menü</button><label><input type="checkbox" checked> Onay</label><input type="password" aria-label="Parola" value="cokgizli">');
  const o=await okumaAl(p);
  assert.deepEqual(o.satirlar.map(s=>[s.tur,s.ad,s.ek,s.sorun]),[
   ['sayfa','Mağaza','',false],['gezinti','Ana','',false],['liste','','2 öğe',false],['baglanti','Ana sayfa','',false],['baglanti','','',true],['baslik','Hoş geldin','düzey 1',false],
   ['metin','Bugün büyük indirim var','',false],['metin','Bir','',false],['metin','İki','',false],['baglanti','X','',false],['grafik','','',true],
   ['dugme','Menü','kapalı',false],['onay-kutusu','Onay','işaretli',false],['yazi-alani','Parola','',false]]);
  assert.equal(o.sorunlu,2);assert.equal(o.toplam,14);
  assert.doesNotMatch(JSON.stringify(o),/cokgizli/);
 }finally{await c.close();}
});

test('okuma: çok uzun sayfa kısaltılır, boş ağaç hata vermez',()=>{
 const n=[{nodeId:'0',role:{value:'RootWebArea'},name:{value:'S'},childIds:Array.from({length:900},(_,i)=>'d'+i)}];
 for(let i=0;i<900;i++)n.push({nodeId:'d'+i,role:{value:'button'},name:{value:i?'x'.repeat(1000):''}});
 const o=okumaListesi(n);
 assert.equal(o.satirlar.length,400);assert.equal(o.toplam,901);assert.equal(o.sorunlu,1);assert.ok(o.satirlar[5].ad.length<=301);
 assert.deepEqual(okumaListesi([]).satirlar,[]);
});

test('okuma: her türün Türkçe karşılığı ve okunuşu var',()=>{
 const turler=[.../const TURLER=\{([\s\S]*?)\};/.exec(oku('okuma.cjs'))[1].matchAll(/:'([a-z-]+)'/g)].map(m=>m[1]);
 for(const x of [...turler,'sayfa','metin'])assert.ok(Object.hasOwn(onizlemeTurleri,x),x);
 assert.equal(okunus({tur:'baslik',ad:'Kargo',ek:'düzey 2'}),'Kargo, başlık, düzey 2');
 assert.equal(okunus({tur:'dugme',ad:'',ek:''}),'düğme');
 for(const d of gormeDurumlari)assert.ok(oku('stil.css').includes(`[data-durum="${d.id}"]`),d.id);
});

test('önizleme rapor dosyasında korunur, beklenmeyen içerik atılır',()=>{
 const taban={violations:[],rules:[]},png='data:image/png;base64,iVBORw0KGgo=';
 const s=raporDogrula({...taban,onizleme:{goruntu:png,okuma:{toplam:2,sorunlu:1,satirlar:[{tur:'dugme',ad:'A',ek:'',sorun:true,fazla:1},{tur:'<b>',ad:'x'},null]}}});
 assert.deepEqual(s.onizleme,{goruntu:png,okuma:{satirlar:[{tur:'dugme',ad:'A',ek:'',sorun:true}],toplam:2,sorunlu:1}});
 assert.equal('onizleme' in raporDogrula({...taban,onizleme:{goruntu:'https://kotu.example/x.png'}}),false);
 assert.equal('onizleme' in raporDogrula(taban),false);
});

test('rapordaki önizleme: benzetim seçimi, sesli okuma, denetim ve dar ekran',async t=>{
 if(!arayuz)return t.skip('tarayıcı yok');
 const c=await arayuz.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 try{
  // Test sırasında gerçekten ses çıkmasın: konuşma motoru taklit edilir. Çevrimiçi ses seçilmemeli.
  await c.addInitScript(()=>{
   window.soylenen=[];let u=null;
   Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'tr-TR',localService:false,name:'cevrimici'},{lang:'tr-TR',localService:true,name:'yerel'}],addEventListener(){},cancel(){u=null;},speak(x){u=x;window.soylenen.push([x.voice.name,x.text]);}}});
   window.SpeechSynthesisUtterance=function(m){this.text=m;};window.bitir=()=>u?.onend();
  });
  const p=await c.newPage();await p.goto(sunucu.adres+'/');await p.click('#bos-demo');
  await p.waitForSelector('#onizleme',{timeout:60000});await p.click('#onizleme > summary');
  assert.equal(await p.locator('.gorme-ikili img').count(),2);
  const suzgec=()=>p.evaluate(()=>getComputedStyle(document.querySelector('.gorme-cerceve[data-durum] img')).filter);
  assert.match(await suzgec(),/suzgec-doteranopi/);
  await p.locator('.gorme-secim button',{hasText:'Bulanık'}).click();
  assert.match(await suzgec(),/blur/);assert.equal(await p.locator('.gorme-secim [aria-pressed="true"]').innerText(),'Bulanık görme');
  assert.match(await p.locator('.gorme-aciklama').innerText(),/yazı kontrastı yetersiz/);
  assert.ok(await p.locator('.okuma .adsiz').count()>=5);
  const dinle=p.locator('#onizleme .btn-row button');
  await dinle.click();await p.evaluate(()=>window.bitir());
  assert.deepEqual(await p.evaluate(()=>window.soylenen),[['yerel','Başlıksız sayfa'],['yerel','Kontrol denemesi, başlık, düzey 1']]);
  assert.equal(await p.locator('.okunan').count(),1);assert.equal(await dinle.innerText(),'Durdur');
  await dinle.click();assert.equal(await p.locator('.okunan').count(),0);assert.equal(await dinle.innerText(),'Sesli dinle');
  await p.evaluate(fs.readFileSync(path.join(kok,'vendor/axe.min.js'),'utf8'));
  assert.deepEqual(await p.evaluate(async()=>(await axe.run('#onizleme')).violations.map(v=>v.id)),[]);
  await p.setViewportSize({width:320,height:800});
  // "Hareketi azalt" ayarında 0,01 ms'lik geçişler ilk karede eski yazı boyutunu gösterir; ölçmeden önce iki kare beklenir.
 
  // Bilgisayar meşgulken iki kare yetmez: sayfa oturana kadar en çok 5 saniye beklenir; kalıcı taşma aşağıda yine yakalanır.
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth,null,{timeout:5000}).catch(()=>{});
  assert.deepEqual(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth?[]:[document.documentElement.scrollWidth,innerWidth,...[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+0.5&&!e.closest('.table-wrap')).map(e=>e.tagName+'.'+(e.className.baseVal??e.className)+'#'+e.id+' '+Math.round(e.getBoundingClientRect().right))]),[],'yatay taşma');
 }finally{await c.close();}
});

test('tarama önizleme verisini üretir; düzeltilmiş sayfada adsız öğe kalmaz',async t=>{
 if(!kapali)return t.skip('tarayıcı yok');
 const r=await scan('',{demo:true,fixed:true});
 assert.match(r.onizleme.goruntu,/^data:image\/jpeg;base64,/);
 assert.equal(r.onizleme.okuma.sorunlu,0,JSON.stringify(r.onizleme.okuma.satirlar.filter(s=>s.sorun)));
});
