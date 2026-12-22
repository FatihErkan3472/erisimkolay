// Gerçek tarayıcıyla (Playwright: Chromium, Edge veya Chrome) çalışan testler. Tarayıcı yoksa atlanır.
const test=require('node:test');
const assert=require('node:assert/strict');
const {scanHtml,scan,kapat,DENEY_KURALLARI}=require('../scanner.cjs');
const {fixture,fixedFixture}=require('../ornekler.js');
const {satirIsaretle,satirAyikla}=require('../ortak.js');

let tarayiciVar=true;
test.before(async()=>{try{await scanHtml('<!doctype html><html lang="tr"><title>t</title><main><h1>a</h1></main></html>');}catch(e){if(/Tarayıcı bulunamadı/.test(e.message))tarayiciVar=false;else throw e;}});
test.after(kapat);

test('hatalı deneme sayfası her yeni kuralı da tetikler',async t=>{
 if(!tarayiciVar)return t.skip('tarayıcı yok');
 const r=await scanHtml(fixture);
 const ids=r.violations.map(v=>v.id);
 for(const id of ['image-alt','button-name','label','autocomplete-valid','tabindex','input-button-name','definition-list','summary-name'])assert.ok(ids.includes(id),id+' bulunmadı: '+ids.join(','));
});

test('düzeltilmiş deneme sayfası tüm kurallardan geçer',async t=>{
 if(!tarayiciVar)return t.skip('tarayıcı yok');
 const r=await scanHtml(fixedFixture);
 assert.deepEqual(r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).join(', ')),[]);
});

test('deney kümesi yalnızca 36 kuralı çalıştırır',async t=>{
 if(!tarayiciVar)return t.skip('tarayıcı yok');
 const r=await scanHtml(fixture,{kurallar:DENEY_KURALLARI});
 assert.equal(r.rules.length,36);
 assert.ok(!r.violations.some(v=>!DENEY_KURALLARI.includes(v.id)));
});

test('satır numaraları bulgulara taşınır',async t=>{
 if(!tarayiciVar)return t.skip('tarayıcı yok');
 const kaynak='<!doctype html>\n<html lang="tr">\n<head><title>Deneme</title></head>\n<body><main>\n<h1>Başlık</h1>\n<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">\n</main></body>\n</html>';
 const r=await scanHtml(satirIsaretle(kaynak));
 const img=r.violations.find(v=>v.id==='image-alt');
 assert.ok(img);
 const n=satirAyikla(img.nodes[0]);
 assert.equal(n.satir,6);assert.doesNotMatch(n.html,/data-ek-satir/);
});

test('deneme taraması ekran görüntüsü üretir',async t=>{
 if(!tarayiciVar)return t.skip('tarayıcı yok');
 const r=await scan('',{demo:true});
 const gorseller=r.violations.flatMap(v=>v.nodes).filter(n=>n.gorsel);
 assert.ok(gorseller.length>0,'hiç ekran görüntüsü yok');
 assert.match(gorseller[0].gorsel,/^data:image\/jpeg;base64,/);
});

test('taranan sayfa WebSocket ve WebRTC ile dışarı bağlanamaz',async t=>{
 if(!tarayiciVar)return t.skip('tarayıcı yok');
 const {tarayiciAc,kanallariKapat}=require('../scanner.cjs');
 const net=require('node:net');
 let baglanti=0;
 const sunucu=net.createServer(s=>{baglanti++;s.destroy();});
 await new Promise(r=>sunucu.listen(0,'127.0.0.1',r));
 const port=sunucu.address().port;
 const tarayici=await tarayiciAc();
 try{
  // offline kapalı: engelin yalnızca vekil ve kanal kapatmadan geldiği doğrulanır.
  const context=await tarayici.newContext();
  await kanallariKapat(context);
  const page=await context.newPage();
  await page.setContent('<p>deneme</p>');
  const sonuc=await page.evaluate(async port=>{
   const ws=await new Promise(r=>{try{const w=new WebSocket('ws://127.0.0.1:'+port);w.onopen=()=>r('acildi');w.onclose=w.onerror=()=>r('kapali');setTimeout(()=>r('zaman'),3000);}catch{r('engellendi');}});
   // Worker içinden: sayfa betikleriyle değil, ağ katmanında engellenmeli.
   const kod=`const sonuc=[];const bitir=()=>postMessage(sonuc);
    try{const w=new WebSocket('ws://127.0.0.1:${port}');w.onopen=()=>{sonuc.push('ws-acildi');};w.onerror=()=>sonuc.push('ws-hata');}catch{sonuc.push('ws-yok');}
    fetch('http://127.0.0.1:${port}/').then(()=>sonuc.push('fetch-acildi'),()=>sonuc.push('fetch-hata'));
    if(self.WebTransport){try{new WebTransport('https://127.0.0.1:${port}/').ready.catch(()=>{});}catch{}}
    setTimeout(bitir,2500);`;
   const worker=await new Promise(r=>{const w=new Worker(URL.createObjectURL(new Blob([kod],{type:'text/javascript'})));w.onmessage=e=>r(e.data);w.onerror=()=>r(['worker-hata']);setTimeout(()=>r(['zaman']),5000);});
   return {ws,rtc:typeof RTCPeerConnection,worker};
  },port);
  assert.notEqual(sonuc.ws,'acildi');
  assert.equal(sonuc.rtc,'undefined');
  assert.ok(!sonuc.worker.includes('ws-acildi')&&!sonuc.worker.includes('fetch-acildi'),'worker: '+sonuc.worker.join(','));
  assert.equal(baglanti,0,'sayfa yerel sunucuya bağlandı');
 }finally{await tarayici.close();sunucu.close();}
});

test('tarama ilerlemesi: aşamalar sırayla, görüntü ve sorun kutuları gerçek',async t=>{
 if(!tarayiciVar)return t.skip('tarayıcı yok');
 const olaylar=[];
 const r=await scan('',{demo:true,ilerleme:p=>olaylar.push(p)});
 assert.deepEqual(olaylar.map(o=>o.asama).filter((a,i,d)=>a&&a!==d[i-1]),['yukleniyor','kurallar','klavye','goruntuler']);
 assert.ok(olaylar.some(o=>/^data:image\/jpeg;base64,/.test(o.goruntu||'')));
 const son=olaylar.filter(o=>o.kutular).at(-1);
 assert.equal(son.sayi,r.violations.reduce((s,v)=>s+v.nodes.length,0));
 assert.ok(son.kutular.length>=3&&son.kutular.length<=30);
 assert.ok(son.kutular.every(k=>['x','y','g','b'].every(a=>Number.isFinite(k[a])&&k[a]>=0&&k[a]<=100)&&k.x+k.g<=100.01&&k.y+k.b<=100.01),JSON.stringify(son.kutular));
 assert.equal('goruntu' in r,false,'canlı görüntü rapora karışmamalı');
});
