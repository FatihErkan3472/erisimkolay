const test=require('node:test');
const assert=require('node:assert/strict');
const {raporDogrula,satirIsaretle,satirAyikla}=require('../ortak.js');

test('satır işaretleme kaynak metni bozmaz ve doğru satırı yazar',()=>{
 const kaynak='<!doctype html>\n<html>\n<head><title>a<b</title>\n<style>p>a{}</style></head>\n<body>\n<!-- <img> -->\n<p>1 < 2 <img src="a>b"\n alt=""></p>\n<script>if(a<b){}</script>\n</body></html>';
 const sonuc=satirIsaretle(kaynak);
 assert.equal(sonuc.replace(/ data-ek-satir="\d+"/g,''),kaynak);
 assert.match(sonuc,/<img data-ek-satir="7" src="a>b"/);
 assert.match(sonuc,/<html data-ek-satir="2">/);
 assert.doesNotMatch(sonuc,/<!-- <img data-ek-satir/);
 assert.match(sonuc,/<script data-ek-satir="9">if\(a<b\)\{\}<\/script>/);
});

test('satır numarası bulgudan ayıklanır',()=>{
 const n=satirAyikla({html:'<img data-ek-satir="12" src="x">',target:['img[data-ek-satir="12"]'],failureSummary:'Fix'});
 assert.equal(n.satir,12);assert.equal(n.html,'<img src="x">');assert.deepEqual(n.target,['img']);
 assert.equal(satirAyikla({html:'<p>',target:['p']}).satir,null);
});

test('rapor doğrulama beklenmeyen alanları ve kuralları atar',()=>{
 const r=raporDogrula({url:'https://ornek.com/a',time:'2026-12-21T10:00:00Z',version:'4.10.3',rules:['image-alt','bilinmeyen'],
  violations:[{id:'image-alt',impact:'serious',nodes:[{target:['img'],html:'<img>',gorsel:'javascript:alert(1)',fazla:1}],kotu:'<script>'},{id:'bilinmeyen',nodes:[]}],
  incomplete:'yanlış',passes:['image-alt',5],inapplicable:[],blocked:-3},['image-alt']);
 assert.deepEqual(r.rules,['image-alt']);
 assert.equal(r.violations.length,1);
 assert.equal(r.violations[0].nodes[0].gorsel,undefined);
 assert.equal(r.violations[0].kotu,undefined);
 assert.equal(r.violations[0].nodes[0].fazla,undefined);
 assert.deepEqual(r.incomplete,[]);assert.deepEqual(r.passes,['image-alt']);assert.equal(r.blocked,0);
 assert.throws(()=>raporDogrula({violations:[]}));
 assert.throws(()=>raporDogrula(null));
 const g=raporDogrula({rules:['image-alt'],violations:[{id:'image-alt',nodes:[{target:['img'],html:'',gorsel:'data:image/jpeg;base64,AAAA'}]}]});
 assert.equal(g.violations[0].nodes[0].gorsel,'data:image/jpeg;base64,AAAA');
});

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

test('kesilmiş öğe HTML\'i için yanlış tarif yapılmaz',()=>{
 const {ogeTarifi}=require('../ortak.js');
 assert.equal(ogeTarifi('<a href="/x" class="'+'a '.repeat(200)+'">'),'bağlantı');
 assert.equal(ogeTarifi('<img class="lazy" src="data:image/svg+xml;base64,PHN2Zy'),'görsel');
 assert.equal(ogeTarifi('<a href="/x" style="color:red;'),'bağlantı');
 assert.equal(ogeTarifi('<button aria-label="Kapat" data-x="'+'x'.repeat(300)),'"Kapat" etiketli düğme');
 assert.equal(ogeTarifi('<img src="k.jpg">'),'açıklaması olmayan görsel');
});
