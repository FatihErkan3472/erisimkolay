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
