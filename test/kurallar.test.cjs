const test=require('node:test');
const assert=require('node:assert/strict');
const {oku,kurallar}=require('./yardimci.cjs');
const {rules,DENEY_KURALLARI}=require('../scanner.cjs');
const {SURUM}=require('../ortak.js');
const k=kurallar();
const kimlikler=Object.keys(k.explanations);

test('her kuralın tam açıklaması, Türkçe adı ve Bakanlık eşlemesi var',()=>{
 assert.equal(kimlikler.length,60);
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
 assert.deepEqual(rules,kimlikler);
 const yerImi=JSON.parse(/const KURALLAR=(\[[^\]]*\]);/.exec(oku('yer-imi.js'))[1].replace(/'/g,'"'));
 assert.deepEqual(yerImi,kimlikler);
});

test('deney modu sabit 36 kuralla çalışır',()=>{
 assert.equal(DENEY_KURALLARI.length,36);
 DENEY_KURALLARI.forEach(id=>assert.ok(kimlikler.includes(id),id));
});

test('sürüm numarası her yerde aynı',()=>{
 const paket=JSON.parse(oku('package.json'));
 assert.ok(paket.version.startsWith(SURUM+'.'),`package.json ${paket.version}, ortak.js ${SURUM}`);
 for(const sayfa of ['index.html','rehber.html','elle-kontrol.html']){
  for(const m of oku(sayfa).matchAll(/class="brand-version">v([\d.]+)</g))assert.equal(m[1],SURUM,sayfa);
 }
});

test('bakanlikDurum raporu kriterlere doğru eşler',()=>{
 const rapor={rules:['image-alt','document-title','bypass'],violations:[{id:'image-alt'}],incomplete:[],passes:['document-title'],inapplicable:['bypass']};
 const d=Object.fromEntries(k.bakanlikDurum(rapor).map(r=>[r.bk,r.durum]));
 assert.equal(d[1],'sorun');assert.equal(d[17],'gecti');assert.equal(d[16],'yok');assert.equal(d[2],'elle');
});
