// Sunucusuz (web) sürüm için: HTML kodunu tarayıcının içinde, yalıtılmış bir çerçevede axe-core ile tarar.
// Çerçeve sandbox="allow-scripts" ile açılır (ayrı, boş bir köken; ana sayfaya ve verilerine erişemez).
// Çerçevenin içindeki CSP yalnızca bizim nonce verdiğimiz iki betiğe izin verir: kodun kendi betikleri,
// olay öznitelikleri ve dış kaynakları çalışmaz/yüklenmez.
const tarayiciTarama=(()=>{
 let axeKaynak=null;
 // Yerel kopya yoksa (ör. yalnızca sayfa dosyaları yayınlandıysa) aynı sürüm cdnjs'ten, bütünlük
 // özetiyle yüklenir. Özet, vendor/axe.min.js ile birebir aynı dosyanındır; dosya değişirse tarayıcı çalıştırmaz.
 const CDN={src:'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.3/axe.min.js',integrity:'sha384-17w4i/EfU4m8vRTTBQs69gAb/fjBpQi0/OOcQTspZXbRlDA0OcGoZX3ZUxQpgTYL'};
 async function kaynak(){
  if(axeKaynak!==null)return axeKaynak;
  try{
   const r=await fetch('vendor/axe.min.js');
   if(!r.ok)throw Error();
   axeKaynak=(await r.text()).replace(/<\/script/gi,'<\\/script');
  }catch{axeKaynak='';}
  return axeKaynak;
 }
 function belge(html,nonce,kimlik,kurallar,motor){
  const doc=new DOMParser().parseFromString(html,'text/html');
  const head=doc.head||doc.documentElement.insertBefore(doc.createElement('head'),doc.body);
  const meta=doc.createElement('meta');meta.setAttribute('http-equiv','Content-Security-Policy');
  meta.setAttribute('content',`default-src 'none'; script-src 'nonce-${nonce}'${motor?'':' '+CDN.src}; style-src 'unsafe-inline'; img-src data:`);
  head.prepend(meta);
  const ilk=html.trimStart().slice(0,15).toLowerCase().startsWith('<!doctype')?'<!doctype html>':'';
  const calistir=`addEventListener('load',()=>{if(typeof axe==='undefined'){parent.postMessage({ek:${JSON.stringify(kimlik)},ok:false,e:'Kontrol motoru yüklenemedi; internet bağlantısını kontrol et.'},'*');return;}const c=v=>({id:v.id,impact:v.impact,help:v.help,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,html:n.html.slice(0,1800),failureSummary:n.failureSummary}))});`+
   `axe.run(document,{runOnly:{type:'rule',values:${JSON.stringify(kurallar)}},iframes:false}).then(r=>parent.postMessage({ek:${JSON.stringify(kimlik)},ok:true,r:{version:r.testEngine.version,violations:r.violations.map(c),incomplete:r.incomplete.map(c),passes:r.passes.map(p=>p.id),inapplicable:r.inapplicable.map(p=>p.id)}},'*'),e=>parent.postMessage({ek:${JSON.stringify(kimlik)},ok:false,e:String(e)},'*'))});`;
  // Betikleri yer tutucuyla ekleyip sonra metin olarak değiştiriyoruz (motor kaynağı yarım megabayt).
  const s1=doc.createElement('script');s1.setAttribute('nonce',nonce);
  if(motor)s1.textContent='AXE'+nonce;else{s1.src=CDN.src;s1.integrity=CDN.integrity;s1.crossOrigin='anonymous';}
  const s2=doc.createElement('script');s2.setAttribute('nonce',nonce);s2.textContent='RUN'+nonce;
  meta.after(s1,s2);
  return ilk+doc.documentElement.outerHTML.replace('AXE'+nonce,()=>motor).replace('RUN'+nonce,()=>calistir);
 }
 async function tara(html,kurallar,sure=20000){
  const motor=await kaynak();
  const rastgele=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const nonce=rastgele(),kimlik=rastgele();
  const frame=document.createElement('iframe');
  frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.title='Tarama çerçevesi';
  frame.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh;border:0;opacity:0;pointer-events:none;z-index:-1';
  return new Promise((coz,reddet)=>{
   const bitir=()=>{clearTimeout(zaman);removeEventListener('message',dinle);frame.remove();};
   const zaman=setTimeout(()=>{bitir();reddet(Error('Kontrol zaman aşımına uğradı.'));},sure);
   function dinle(e){
    if(e.source!==frame.contentWindow||!e.data||e.data.ek!==kimlik)return;
    bitir();
    if(e.data.ok)coz({time:new Date().toISOString(),rules:kurallar,...e.data.r});else reddet(Error(e.data.e));
   }
   addEventListener('message',dinle);
   frame.srcdoc=belge(html,nonce,kimlik,kurallar,motor);
   document.body.append(frame);
  });
 }
 return {tara};
})();
