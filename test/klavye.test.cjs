// Klavye testi (klavye.cjs): gerçek tarayıcıda Tab tuşuyla gezinme. Tarayıcı yoksa atlanır.
const test=require('node:test');
const assert=require('node:assert/strict');
const {scan,tarayiciAc}=require('../scanner.cjs');
const {klavyeTesti}=require('../klavye.cjs');

let tarayici=null;
test.before(async()=>{try{tarayici=await tarayiciAc();}catch(e){if(!/Tarayıcı bulunamadı/.test(e.message))throw e;}});
test.after(async()=>{await tarayici?.close();});
const sayfa=g=>`<!doctype html><html lang="tr"><head><title>t</title><style>body{font:16px sans-serif}</style></head><body><main><h1>Deneme</h1>${g}</main></body></html>`;
async function dene(t,govde){
 if(!tarayici)return t.skip('tarayıcı yok');
 const context=await tarayici.newContext({viewport:{width:1280,height:800}});
 try{const page=await context.newPage();await page.setContent(sayfa(govde));return await klavyeTesti(page,{sure:6000});}
 finally{await context.close();}
}
const kimlikler=r=>r.violations.map(v=>v.id).sort();
const hedefler=(r,id)=>(r.violations.find(v=>v.id===id)?.nodes||[]).map(n=>n.target[0]);

test('klavye: sorunsuz sayfa sonuna kadar gezilir, sorun bulunmaz',async t=>{
 const r=await dene(t,'<nav><a href="/a">A</a> <a href="/b">B</a></nav><button>Gönder</button><label>Ad <input></label><a href="/c">C</a>');
 if(!r)return;
 assert.deepEqual(kimlikler(r),[]);
 assert.equal(r.bilgi.tamamlandi,true);assert.equal(r.bilgi.ulasilan,5);
 assert.deepEqual(r.passes.sort(),['klavye-tuzagi','klavye-ulasilamaz','odak-gorunmuyor']);
});

test('klavye: Tab tuşunu yutan alan ve küçük döngü tuzak sayılır',async t=>{
 const tek=await dene(t,'<a href="/a">A</a><input id="k" aria-label="Kupon"><a href="/b">B</a><script>k.addEventListener("keydown",e=>{if(e.key==="Tab")e.preventDefault();});</script>');
 if(!tek)return;
 assert.deepEqual(hedefler(tek,'klavye-tuzagi'),['#k']);
 const dongu=await dene(t,'<a href="/a">A</a><input id="x" aria-label="X"><input id="y" aria-label="Y"><a href="/b">B</a><a href="/c">C</a><a href="/d">D</a>'+
  '<script>y.addEventListener("keydown",e=>{if(e.key==="Tab"){e.preventDefault();x.focus();}});x.addEventListener("keydown",e=>{if(e.key==="Tab"&&e.shiftKey){e.preventDefault();y.focus();}});</script>');
 assert.equal(dongu.violations.find(v=>v.id==='klavye-tuzagi')?.nodes.length,1);
 assert.equal(dongu.bilgi.tuzak,true);
});

test('klavye: sayfa odağı bir an kaldırınca gezinti yarıda kesilmez',async t=>{
 const r=await dene(t,'<a href="/a">A</a><a id="b" href="/b">B</a><a href="/c">C</a><a href="/d">D</a><script>b.addEventListener("focus",()=>setTimeout(()=>b.blur(),0));</script>');
 if(!r)return;
 assert.equal(r.bilgi.ulasilan,4);assert.equal(r.bilgi.tamamlandi,true);
});

test('klavye: odağı alır almaz bırakan öğe (onfocus="blur()") ulaşılamaz sayılır, gezinti sürer',async t=>{
 const r=await dene(t,'<a href="/a">A</a><a id="b" href="/b" onfocus="blur();">B</a><a id="c" href="/c" onfocus="blur();">C</a><a href="/d">D</a>');
 if(!r)return;
 assert.deepEqual(hedefler(r,'klavye-ulasilamaz').sort(),['#b','#c']);
 assert.equal(r.bilgi.ulasilan,4);assert.equal(r.bilgi.tamamlandi,true);
});

test('klavye: odağı bilerek tutan açılır pencere tuzak sayılmaz',async t=>{
 const r=await dene(t,'<a href="/a">A</a><div role="dialog" aria-modal="true" aria-label="Çerez"><button id="e">Kabul</button><button id="h">Reddet</button></div><a href="/b">B</a>'+
  '<script>h.addEventListener("keydown",e=>{if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();document.getElementById("e").focus();}});</script>');
 if(!r)return;
 assert.ok(!kimlikler(r).includes('klavye-tuzagi'),JSON.stringify(r.violations));
});

test('klavye: tıklanabilir görünen ama odaklanamayan öğeler bulunur, oklarla gezilen bileşen hariç',async t=>{
 const r=await dene(t,'<a href="/a">A</a><span id="s" style="cursor:pointer" onclick="1">Sepeti aç</span><div id="r" role="button">Ekle</div><a id="g" href="/y" tabindex="-1">Yardım</a>'+
  '<div role="tablist"><button role="tab" aria-selected="true">Bir</button><button role="tab" tabindex="-1">İki</button></div>'+
  '<p><label><input type="radio" name="k" checked> Evet</label> <label><input type="radio" name="k"> Hayır</label></p><a href="/z"><span style="cursor:pointer">İç</span></a>');
 if(!r)return;
 assert.deepEqual(hedefler(r,'klavye-ulasilamaz').sort(),['#g','#r','#s']);
});

test('klavye: kaldırılmış odak çerçevesi bulunur, kendi odak stili kabul edilir',async t=>{
 // #e: saydam onay kutusu, odağı yanındaki etikette gösterilir (Vikipedi menüleri gibi). #f: saydam, gösterge yok.
 const r=await dene(t,'<style>.yok:focus{outline:none}.golge:focus{outline:none;box-shadow:0 0 0 3px #0b57d0}.gizli{position:absolute;left:-9999px}.cb{position:absolute;opacity:0}#e:focus+label{outline:2px solid #0b57d0}</style>'+
  '<a id="a" class="yok" href="/a">A</a> <a id="b" class="golge" href="/b">B</a> <a id="c" href="/c">C</a> <a id="d" class="gizli" href="/d">Gizli</a>'+
  '<p><input type="checkbox" id="e" class="cb"><label for="e">Menü</label> <input type="checkbox" id="f" class="cb"><label for="f">Diller</label></p>');
 if(!r)return;
 assert.deepEqual(hedefler(r,'odak-gorunmuyor').sort(),['#a','#d','#f']);
});

test('klavye: hatalı deneme sayfasında üç kural da bulur, düzeltilmişte hiçbiri',async t=>{
 if(!tarayici)return t.skip('tarayıcı yok');
 const hatali=await scan('',{demo:true});
 for(const id of ['klavye-tuzagi','klavye-ulasilamaz','odak-gorunmuyor'])assert.ok(hatali.violations.some(v=>v.id===id),id+' bulunmadı');
 assert.ok(hatali.rules.includes('klavye-tuzagi'));
 assert.ok(hatali.klavye.ulasilan>0);
 const duzgun=await scan('',{demo:true,fixed:true});
 assert.deepEqual(duzgun.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target[0]+' '+n.failureSummary).join(', ')),[]);
 assert.equal(duzgun.klavye.tamamlandi,true);
});
