const test=require('node:test');
const assert=require('node:assert/strict');
const {oku,kurallar}=require('./yardimci.cjs');
const {rules,DENEY_KURALLARI,KLAVYE_KURALLARI}=require('../scanner.cjs');
const {SURUM}=require('../ortak.js');
const k=kurallar();
const kimlikler=Object.keys(k.explanations);

test('her kuralın tam açıklaması, Türkçe adı ve Bakanlık eşlemesi var',()=>{
 assert.equal(kimlikler.length,63);
 for(const id of kimlikler){
  const a=k.explanations[id];
  assert.equal(a.length,6,id+': 6 alan olmalı');
  a.forEach((alan,i)=>assert.ok(typeof alan==='string'&&alan.trim(),`${id}: ${i}. alan boş`));
  assert.ok(k.ruleNames[id],id+': ruleNames eksik');
  assert.ok(Array.isArray(k.bakanlikMap[id]),id+': bakanlikMap eksik');
  for(const [bk,sorular] of k.bakanlikMap[id]){
   assert.ok(Number.isInteger(bk)&&bk>=1&&bk<=31,id+': geçersiz BK');
   assert.ok(Array.isArray(sorular));
  }
 }
 assert.deepEqual(Object.keys(k.ruleNames).sort(),[...kimlikler].sort());
 assert.deepEqual(Object.keys(k.bakanlikMap).sort(),[...kimlikler].sort());
});

test('Bakanlık listesi 31 kriter ve WCAG 2.2 A maddeleri',()=>{
 assert.equal(k.bakanlikBK.length,31);
 k.bakanlikBK.forEach(([bk,ad,wcag,not],i)=>{assert.equal(bk,i+1);assert.match(wcag,/^\d\.\d\.\d$/);assert.ok(ad&&not);});
});

test('sunucu, yer imi ve açıklamalar aynı kural listesini kullanır',()=>{
 // axe-core'a giden liste: klavye kuralları hariç hepsi. Klavye kuralları yalnızca tam sürümün Tab gezintisinde.
 const axeListesi=kimlikler.filter(id=>!KLAVYE_KURALLARI.includes(id));
 assert.equal(axeListesi.length,60);
 assert.deepEqual(rules,axeListesi);
 assert.deepEqual([...k.klavyeKurallari],KLAVYE_KURALLARI);
 assert.deepEqual([...k.axeKurallari],axeListesi);
 const yerImi=JSON.parse(/const KURALLAR=(\[[^\]]*\]);/.exec(oku('yer-imi.js'))[1].replace(/'/g,'"'));
 assert.deepEqual(yerImi,axeListesi);
});

test('deney modu sabit 36 kuralla çalışır',()=>{
 assert.equal(DENEY_KURALLARI.length,36);
 DENEY_KURALLARI.forEach(id=>assert.ok(kimlikler.includes(id),id));
});

test('sürüm numarası package.json ile aynı',()=>{
 const paket=JSON.parse(oku('package.json'));
 assert.ok(paket.version.startsWith(SURUM+'.'),`package.json ${paket.version}, ortak.js ${SURUM}`);
});

test('bakanlikDurum raporu kriterlere doğru eşler',()=>{
 const rapor={rules:['image-alt','document-title','bypass'],violations:[{id:'image-alt'}],incomplete:[],passes:['document-title'],inapplicable:['bypass']};
 const d=Object.fromEntries(k.bakanlikDurum(rapor).map(r=>[r.bk,r.durum]));
 assert.equal(d[1],'sorun');assert.equal(d[17],'gecti');assert.equal(d[16],'yok');assert.equal(d[2],'elle');
});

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
 assert.ok(KLAVYE_KURALLARI.every(id=>k.etkilenenler[id].includes('klavye')));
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

test('hareket.js ve bekleme.js sunucuda ve pakette',()=>{
 assert.match(oku('araclar/paketle.cjs'),/'klavye\.cjs'/);
 assert.match(oku('server.cjs'),/'\/hareket\.js'/);
 assert.match(oku('araclar/paketle.cjs'),/'hareket\.js'/);
 assert.match(oku('server.cjs'),/'\/bekleme\.js'/);
 assert.match(oku('araclar/paketle.cjs'),/'bekleme\.js'/);
});
