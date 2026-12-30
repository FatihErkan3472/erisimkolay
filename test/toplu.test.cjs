// Toplu tarama: liste okuma, sıralama, mail taslağı ve sayfanın baştan sona akışı.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {kok,oku,kurallar,sunucuBaslat,statikSunucu}=require('./yardimci.cjs');
const {kapat}=require('../scanner.cjs');
const {EN_FAZLA_SIRKET,siteAdresi,sirketleriOku,listeyeEkle,raporuOzetle,sirala,mailTaslagi,topluCsv}=require('../toplu.js');
const {sirketleriSec,sirketleriBul}=require('../sirketbul.cjs');
const playwright=require('playwright');
const {explanations}=kurallar();
let tarayici=null,sunucu=null,web=null;
test.before(async()=>{
 for(const s of [{},{channel:'msedge'},{channel:'chrome'}]){try{tarayici=await playwright.chromium.launch(s);break;}catch{}}
 if(tarayici){sunucu=await sunucuBaslat();web=await statikSunucu();}
});
test.after(async()=>{await tarayici?.close();await sunucu?.kapat();await web?.kapat();await kapat();});
const ihlal=(id,impact,n)=>({id,impact,nodes:Array.from({length:n},()=>({}))});
const sonuc=(ad,ihlaller)=>({ad,adres:'https://'+ad+'.com/',posta:'',ozet:raporuOzetle({violations:ihlaller,time:'2026-12-30T10:00:00Z'})});

test('liste: noktalı virgül, sekme, virgül, tırnak, sütun başlığı ve tek adres',()=>{
 const {sirketler,uyarilar}=sirketleriOku('\ufeffŞirket;Web sitesi;E-posta\r\n"Ak Ltd";www.ak.com.tr;info@ak.com.tr\nB A.Ş.\thttps://b.com/tr\tb@b.com\nC,c.com\n\nd.com.tr');
 assert.deepEqual(uyarilar,[]);
 assert.deepEqual(sirketler,[
  {ad:'Ak Ltd',adres:'https://www.ak.com.tr/',posta:'info@ak.com.tr'},{ad:'B A.Ş.',adres:'https://b.com/tr',posta:'b@b.com'},
  {ad:'C',adres:'https://c.com/',posta:''},{ad:'d.com.tr',adres:'https://d.com.tr/',posta:''}]);
});
test('liste: bozuk adres, tekrar, bozuk e-posta ve üst sınır uyarı verir',()=>{
 const {sirketler,uyarilar}=sirketleriOku('A;a.com;yanlis\nA2;http://www.a.com\nB;site yok');
 assert.deepEqual(sirketler,[{ad:'A',adres:'https://a.com/',posta:''}]);
 assert.equal(uyarilar.length,3);assert.match(uyarilar[1],/zaten var/);assert.match(uyarilar[2],/3\. satır/);
 const cok=sirketleriOku(Array.from({length:EN_FAZLA_SIRKET+5},(_,i)=>`s${i}.com`).join('\n'));
 assert.equal(cok.sirketler.length,EN_FAZLA_SIRKET);assert.equal(cok.uyarilar.length,1);
 for(const a of ['javascript:alert(1)','ftp://a.com','localhost','https://u:p@a.com',''])assert.equal(siteAdresi(a),null,a);
});
const harita=[
 {tags:{name:'Mailsiz; Oto',shop:'car',website:'www.oto.com/a#b'}},{tags:{name:'Otel',tourism:'hotel','contact:website':'https://otel.com.tr',email:'info@otel.com.tr'}},
 {tags:{name:'Otel şube',tourism:'hotel',website:'http://www.otel.com.tr/'}},{tags:{name:'Okul',amenity:'school',website:'https://okul.com'}},
 {tags:{name:'Belediye',office:'company',website:'https://www.konya.bel.tr'}},{tags:{name:'Zincir',shop:'x',website:'https://z.com','brand:wikidata':'Q1'}},
 ...[1,2,3].map(i=>({tags:{name:'Banka '+i,office:'financial',website:'https://banka.com/'+i}})),{tags:{shop:'x',website:'https://adsiz.com'}},{tags:{name:'Bozuk',shop:'x',website:'http://'}},{}];
// Testler gerçek harita servisine gitmez. Sonuç süreç boyunca saklandığından sayfa testi de bu sahte yanıtı görür.
let haritaIstegi=0;
const sahteHarita=()=>sirketleriBul(async()=>{haritaIstegi++;return {ok:true,json:async()=>({elements:[...harita,{tags:{name:'Kapanmış',shop:'x',website:'https://kapali.com'}},{tags:{name:'Yavaş',shop:'x',website:'https://yavas.com'}}]})};},
 async ad=>{const code={'kapali.com':'ENOTFOUND','yavas.com':'ETIMEOUT'}[ad];if(code)throw Object.assign(Error(code),{code});});
test('harita: yalnızca yerel işletmeler, tekil, mail adresi olan başta',()=>{
 assert.deepEqual(sirketleriSec(harita),[{ad:'Otel',site:'https://otel.com.tr/',posta:'info@otel.com.tr'},{ad:'Mailsiz Oto',site:'https://www.oto.com/a',posta:''}]);
});
test('harita: hata Türkçe ve kalıcı değil, sonuç saklanır',async()=>{
 await assert.rejects(sirketleriBul(async()=>({ok:false})),/yoğun/);
 await assert.rejects(sirketleriBul(async()=>{throw Error('x');}),/ulaşılamadı/);
 assert.deepEqual((await sahteHarita()).map(s=>s.ad),['Otel','Mailsiz Oto','Yavaş']);await sahteHarita();assert.equal(haritaIstegi,1);
});
test('listeye ekle: elle yazılanı korur, aynı siteyi eklemez, üst sınırı aşmaz',()=>{
 const b=[{ad:'Oto',site:'https://www.oto.com/a',posta:''},{ad:'Otel',site:'https://otel.com.tr/',posta:'info@otel.com.tr'}];
 assert.deepEqual(listeyeEkle('Benim; oto.com\n',b),{metin:'Benim; oto.com\nOtel; https://otel.com.tr/; info@otel.com.tr',eklenen:1,dolu:false});
 const dolu=Array.from({length:EN_FAZLA_SIRKET},(_,i)=>`s${i}.com`).join('\n');
 assert.deepEqual(listeyeEkle(dolu,b),{metin:dolu,eklenen:0,dolu:true});
});
test('sıralama: önce önemli sorun türü, sonra yer sayısı; hafif sorunlar sayılmaz, taranamayan sonda',()=>{
 const s=sirala([{ad:'x',adres:'https://x.com/',hata:'açılmadı'},sonuc('tekrar',[ihlal('link-name','serious',50)]),
  sonuc('hafif',[ihlal('heading-order','moderate',90)]),sonuc('cok',[ihlal('image-alt','critical',1),ihlal('label','critical',2)]),sonuc('az',[ihlal('link-name','serious',3)])]);
 assert.deepEqual(s.map(x=>x.ad),['cok','tekrar','az','hafif','x']);
 assert.equal(s[3].ozet.onemliTur,0);
});
test('mail taslağı: şirkete özel, anlaşılır üç sorun, iletişim ve ret cümlesi',()=>{
 const t=mailTaslagi(sonuc('ak',[ihlal('aria-required-attr','critical',7),ihlal('color-contrast','serious',9),ihlal('image-alt','critical',4),ihlal('label','critical',1),ihlal('link-name','serious',2)]),{ad:'Deneme Kişi',iletisim:'0500'},explanations);
 assert.match(t.konu,/^ak:/);
 assert.match(t.metin,/ak\.com adresini 30 Aralık 2026/);assert.match(t.metin,/5 önemli sorun türü/);
 assert.match(t.metin,/1\. Görselin metin alternatifi eksik \(4 yerde\)/);
 assert.ok(!t.metin.includes(explanations['link-name'][0]),'dördüncü sorun yazılmaz');
 assert.ok(!t.metin.includes('ARIA'),'teknik sorun öne geçmez');
 for(const parca of ['istemiyorum','resmî bir uygunluk tespiti değildir','Deneme Kişi','0500'])assert.ok(t.metin.includes(parca),parca);
 assert.match(mailTaslagi(sonuc('ak',[ihlal('label','critical',1)]),{},explanations).metin,/\[Adın soyadın\]/);
});
test('CSV: formül gibi başlayan hücre etkisizleşir',()=>{
 const c=topluCsv([{ad:'=HYPERLINK("x")',adres:'https://a.com/',posta:'',hata:'açılmadı'}],explanations);
 assert.ok(c.includes(`"'=HYPERLINK(""x"")"`));assert.ok(c.includes('Taranamadı: açılmadı'));
});
test('sayfa: menü ortak, dosyalar pakete girer',()=>{
 const menu=s=>[.../<nav class="topnav"[\s\S]*?<\/nav>/.exec(s)[0].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map(m=>m[1]);
 for(const f of ['index.html','elle-kontrol.html','deney.html','toplu.html'])assert.deepEqual(menu(oku(f)),menu(oku('rehber.html')),f);
 for(const f of ['toplu.html','toplu.js','sirketbul.cjs'])assert.ok(oku('araclar/paketle.cjs').includes(`'${f}'`),f);
});
test('akış: örnek liste gerçekten taranır, sıralanır, taslak çıkar; ihlal ve taşma yok',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const context=await tarayici.newContext({viewport:{width:320,height:800},reducedMotion:'reduce'});
 try{
  const p=await context.newPage(),hatalar=[];p.on('pageerror',e=>hatalar.push(e.message));
  const axe=fs.readFileSync(path.join(kok,'vendor/axe.min.js'),'utf8');
  const denetle=async ad=>{
   await p.evaluate(axe);
   assert.deepEqual(await p.evaluate(async()=>(await axe.run(document)).violations.map(v=>v.id+': '+v.nodes.map(n=>n.target).join(' '))),[],ad);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),ad+': yatay taşma');
  };
  await p.goto(sunucu.adres+'/toplu');await denetle('boş');
  await p.click('#basla');assert.match(await p.innerText('#durum'),/site yok/);
  await sahteHarita();await p.click('#bul');await p.waitForFunction(()=>/3 şirket eklendi/.test(document.getElementById('durum').textContent));
  assert.match(await p.inputValue('#liste'),/^Otel; https:\/\/otel\.com\.tr\/; info@otel\.com\.tr\nMailsiz Oto; /);await denetle('şirketler eklendi');
  p.on('dialog',d=>d.accept());await p.click('#ornek');await p.click('#basla');
  await p.waitForFunction(()=>document.getElementById('durum').textContent.startsWith('Tarama bitti'),null,{timeout:60000});
  assert.match(await p.innerText('#durum'),/2 site tarandı/,'taranamayan var: '+(await p.locator('#sonuc-tablo tbody tr').allInnerTexts()).join(' | '));
  assert.equal(await p.evaluate(()=>document.activeElement.id),'sonuc-title');
  const satirlar=await p.locator('#sonuc-tablo tbody tr').allInnerTexts();
  assert.match(satirlar[0],/Örnek Mağaza/);assert.match(satirlar[1],/Örnek Kargo[\s\S]*Önemli sorun bulunmadı/);
  assert.equal(await p.locator('.taslak-kutu').count(),1,'düzgün siteye taslak yok');
  await p.fill('#gonderen','Deneme Kişi');await p.locator('#gonderen').blur();
  await p.click('.taslak-kutu summary');
  assert.match(await p.inputValue('.taslak-kutu textarea'),/Deneme Kişi/);
  await denetle('sonuçlu');
  // Sonuçlar sayfa yenilenince durur.
  await p.reload();assert.equal(await p.locator('#sonuc-tablo tbody tr').count(),2);
  assert.deepEqual(hatalar,[]);
 }finally{await context.close();}
});
test('taranamayan site diğerlerini durdurmaz, Durdur kalanı atlar',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const p=await tarayici.newPage();
 try{
  let istek=0;
  await p.route('**/api/scan',async r=>{istek++;const {url}=r.request().postDataJSON();
   if(url.includes('bozuk'))return r.fulfill({status:400,contentType:'application/json',body:'{"error":"Adres bulunamadı."}'});
   if(url.includes('y.com')&&istek===2)return r.fulfill({status:400,contentType:'application/json',body:'{"error":"Sayfa açılamadı veya zaman aşımına uğradı."}'});
   await new Promise(k=>setTimeout(k,400));
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({violations:[ihlal('image-alt','critical',2)],time:'2026-12-30T10:00:00Z'})});});
  await p.goto(sunucu.adres+'/toplu');
  await p.fill('#liste','<b>X</b>;bozuk.com\nY;y.com\nZ;z.com');await p.click('#basla');
  await p.waitForFunction(()=>document.getElementById('durum').textContent.startsWith('2/3'));await p.click('#durdur');
  await p.waitForFunction(()=>document.getElementById('durum').textContent.startsWith('Tarama durduruldu'));
  assert.equal(await p.innerText('#durum'),'Tarama durduruldu: 1 site tarandı, 1 site taranamadı, 1 site atlandı.');
  assert.equal(istek,3,'zaman aşımı bir kez daha denenir');
  assert.match(await p.locator('#sonuc-tablo tbody tr').last().innerText(),/<b>X<\/b>[\s\S]*Taranamadı: Adres bulunamadı\./);
 }finally{await p.context().close();}
});
test('web sürümü: toplu tarama kapalı ve nedeni yazılı',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const p=await tarayici.newPage();
 try{await p.goto(web.adres+'/toplu.html');assert.ok(await p.isDisabled('#basla'));assert.match(await p.innerText('#durum'),/tam sürüm/);}
 finally{await p.context().close();}
});
