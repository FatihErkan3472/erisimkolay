const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const dns = require('node:dns').promises;
const net = require('node:net');
const http = require('node:http');
const https = require('node:https');
const zlib = require('node:zlib');
const {promisify} = require('node:util');
const ac={gzip:promisify(zlib.gunzip),deflate:promisify(zlib.inflate),br:promisify(zlib.brotliDecompress)};
// Bir taramada açılmış (sıkıştırması çözülmüş) toplam veri sınırı.
const ACIK_SINIR=80_000_000;

const playwright = require('playwright');
// Kural listesi tek kaynaktan gelir: kurallar.js'teki her açıklamalı kural taranır.
// Klavye kuralları axe-core'a verilmez: tam sürüm onları sayfada gerçek Tab tuşuyla ayrıca dener (klavye.cjs).
const kurallarKaynak = vm.runInContext(fs.readFileSync(path.join(__dirname,'kurallar.js'),'utf8')+';({axeKurallari})',vm.createContext({}));
const rules = [...kurallarKaynak.axeKurallari];
const {klavyeTesti,KLAVYE_KURALLARI}=require('./klavye.cjs');
const {okumaAl}=require('./okuma.cjs');
// Deney modu araştırma süresince aynı 36 kuralla çalışır; kural eklemek katılımcıların gördüğü raporu değiştirmemeli.
const DENEY_KURALLARI = ['document-title','html-has-lang','html-lang-valid','image-alt','button-name','link-name','label','color-contrast',
 'empty-heading','heading-order','page-has-heading-one','select-name','input-image-alt','meta-viewport','frame-title','list',
 'listitem','th-has-data-cells','td-headers-attr','bypass','role-img-alt','svg-img-alt','object-alt','aria-required-attr','aria-valid-attr-value',
 'aria-roles','aria-hidden-focus','nested-interactive','aria-input-field-name','aria-toggle-field-name','scrollable-region-focusable',
 'link-in-text-block','marquee','blink','meta-refresh','form-field-multiple-labels'];
const {fixture,fixedFixture}=require('./ornekler.js');

function publicIPv4(address) {
 if(net.isIP(address)!==4) return false;
 const [a,b,c] = address.split('.').map(Number);
 return !(a===0 || a===10 || a===127 || a>=224 || (a===169&&b===254) || (a===172&&b>=16&&b<=31) || (a===192&&(b===168||b===0||b===2)) || (a===100&&b>=64&&b<=127) || (a===198&&(b===18||b===19||b===51&&c===100)) || (a===203&&b===0&&c===113));
}
// Yalnızca genel (global unicast, 2000::/3) IPv6 adresleri; içine IPv4 gömülebilen ve belgeleme blokları hariç.
const ozelIPv6=new net.BlockList();
[['2001::',32],['2001:2::',48],['2001:10::',28],['2001:20::',28],['2001:db8::',32],['2002::',16],['3fff::',20]].forEach(([a,p])=>ozelIPv6.addSubnet(a,p,'ipv6'));
function publicIPv6(address) {
 if(net.isIP(address)!==6) return false;
 const ilk=parseInt(address.split(':')[0]||'0',16);
 if(!(address.split(':')[0]) || (ilk&0xe000)!==0x2000) return false;
 return !ozelIPv6.check(address,'ipv6');
}
const publicIP=address=>net.isIP(address)===4?publicIPv4(address):publicIPv6(address);
function parseTarget(value) {
 let url;
 // "youtube.com" gibi başında http(s):// olmadan yazılan adreslere https:// eklenir.
 value=String(value||'').trim();
 if(value && !/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value='https://'+value;
 try { url = new URL(value); } catch { throw Error('Geçerli bir adres gir. Örnek: https://example.com'); }
 if(!['https:','http:'].includes(url.protocol) || url.username || url.password || url.port && !['80','443'].includes(url.port)) throw Error('Yalnızca standart portlardaki, kullanıcı bilgisi içermeyen HTTP/HTTPS adresleri destekleniyor.');
 if(url.hostname==='localhost' || url.hostname.endsWith('.localhost') || url.hostname.endsWith('.local')) throw Error('Yerel ağ adresleri taranmaz.');
 url.hash=''; return url;
}
// Adı çözer ve bağlanılacak genel adresi döndürür. Adreslerden biri bile özelse istek reddedilir (DNS yeniden bağlama).
async function publicAddress(hostname) {
 const name=hostname.replace(/^\[|\]$/g,'');
 if(net.isIP(name)) { if(!publicIP(name)) throw Error('Yerel, özel veya desteklenmeyen ağ adresi engellendi.'); return {address:name,family:net.isIP(name)}; }
 let addresses;
 try{addresses=await dns.lookup(name,{all:true});}
 catch(e){if(['ENOTFOUND','EAI_AGAIN','ENODATA'].includes(e.code))throw Error('Adres bulunamadı veya internet bağlantısı yok. Adresi kontrol et.');throw e;}
 if(!addresses.length || addresses.some(a=>!publicIP(a.address))) throw Error('Özel ağ adresine erişim engellendi.');
 return addresses.find(a=>a.family===4) || addresses[0];
}
// Tarama yalnızca sayfa gerçekten eksik yüklendiyse "sınırlı" sayılır. Sayfanın kendi JavaScript hataları ve
// bu sürümün bilerek atladığı GET dışı / video-ses istekleri normal ziyaretçinin gördüğünü değiştirmez.
function taramaSinirliMi({blocked,loadTimedOut,textLength}){return blocked>0||loadTimedOut||textLength<20;}
// "Diğer sayfaları da tara" için sayfadaki bağlantılardan aynı sitedeki ilk birkaç sayfayı seçer.
// Bağlantılar mutlak adres olmalı (a.href). Aynı köken (şema dahil), # kısmı atılmış, taranan sayfanın kendisi ve dosya bağlantıları hariç.
const DOSYA_UZANTISI=/\.(pdf|jpe?g|png|gif|svg|webp|zip|rar|docx?|xlsx?|pptx?|mp4|mp3|webm)$/i;
function baglantiSec(hrefler,tabanUrl,sinir=5,haric=[]){
 let taban;try{taban=new URL(tabanUrl);}catch{return [];}
 const ayniSayfa=new Set([taban,...haric.map(h=>{try{return new URL(h);}catch{return null;}}).filter(Boolean)].map(u=>u.pathname+u.search));
 const secilen=[];
 for(const h of hrefler){
  if(secilen.length>=sinir)break;
  let u;try{u=new URL(h);}catch{continue;}
  if(!['http:','https:'].includes(u.protocol)||u.origin!==taban.origin)continue;
  u.hash='';
  if(ayniSayfa.has(u.pathname+u.search)||DOSYA_UZANTISI.test(u.pathname))continue;
  if(!secilen.includes(u.href))secilen.push(u.href);
 }
 return secilen;
}
// Sayfadaki ham href değerlerini son adrese (yönlendirmeden sonraki) göre çözer: tarayıcıdaki belge, Node
// yönlendirmeyi kendisi izlediği için ilk istenen adreste kalır. İstenen adresin yolu da "aynı sayfa" sayılır.
function siteBaglantilari(hamHrefler,sonUrl,istenenUrl){
 const mutlak=hamHrefler.map(h=>{try{return new URL(String(h).trim(),sonUrl).href;}catch{return null;}}).filter(Boolean);
 return baglantiSec(mutlak,sonUrl,5,istenenUrl?[istenenUrl]:[]);
}
// Node'un İngilizce bağlantı hatalarını kullanıcıya Türkçe açıklar.
function agHatasi(e){
 const kod=String(e?.code||'');
 if(['ENETUNREACH','EHOSTUNREACH','ECONNREFUSED','ECONNRESET','ETIMEDOUT','EPIPE','ENETDOWN','ECONNABORTED'].includes(kod))return Error('Siteye bağlanılamadı. İnternet bağlantını kontrol et ve tekrar dene.');
 if(/^(CERT_|ERR_TLS|ERR_SSL|UNABLE_TO_|DEPTH_ZERO|SELF_SIGNED)/.test(kod)||/certificate/i.test(e?.message||''))return Error('Sitenin güvenlik sertifikası geçersiz olduğu için bağlantı kurulamadı.');
 if(['ENOTFOUND','EAI_AGAIN','ENODATA'].includes(kod))return Error('Adres bulunamadı veya internet bağlantısı yok. Adresi kontrol et.');
 return e instanceof Error?e:Error(String(e));
}
async function download(value, budget, redirects=0) {
 if(redirects>5) throw Error('Çok fazla yönlendirme var.');
 if(Date.now()>budget.deadline || ++budget.requests>200) throw Error('Tarama kaynak sınırına ulaştı.');
 const url=parseTarget(value);
 const {address,family}=await publicAddress(url.hostname);
 return new Promise((resolve,reject)=>{
  const transport=url.protocol==='https:'?https:http;
  const req=transport.get(url,{agent:false,lookup:(_host,options,cb)=>options?.all?cb(null,[{address,family}]):cb(null,address,family),headers:{'User-Agent':'ErisimKolay-StudentPrototype/0.9','Accept-Encoding':'identity','Accept':'*/*'}},res=>{
   if([301,302,303,307,308].includes(res.statusCode)&&res.headers.location){res.resume();download(new URL(res.headers.location,url).href,budget,redirects+1).then(resolve,reject);return;}
   const chunks=[];let size=0;
   res.on('data',chunk=>{size+=chunk.length;budget.bytes+=chunk.length;if(size>12_000_000||budget.bytes>60_000_000){res.destroy(Error('Sayfa boyut sınırını aştı.'));return;}chunks.push(chunk);});
   res.on('error',e=>reject(agHatasi(e)));
   res.on('end',async()=>{
    // Bazı sunucular "sıkıştırma istemiyorum" isteğini yok sayıp gzip/br gönderir; tarayıcıya açılmış halini veriyoruz.
    // Açılmış boyut da taramanın ortak bütçesinden düşülür (sıkıştırma bombasına karşı).
    let body=Buffer.concat(chunks);
    const enc=String(res.headers['content-encoding']||'').trim().toLowerCase();
    const tur=enc==='x-gzip'?'gzip':enc;
    if(!ac[tur]){
     if(enc&&enc!=='identity'){reject(Error(`Desteklenmeyen sıkıştırma: ${enc}`));return;}
     budget.acik+=body.length;
     if(budget.acik>ACIK_SINIR){reject(Error('Tarama boyut sınırına ulaştı.'));return;}
     resolve({status:res.statusCode,headers:res.headers,body,url:url.href});return;
    }
    // Paralel açmalar bütçeyi aşmasın diye üst sınır beklemeden önce ayrılır, kullanılmayan kısım sonra iade edilir.
    const ayrilan=Math.min(30_000_000,ACIK_SINIR-budget.acik);
    if(ayrilan<=0){reject(Error('Tarama boyut sınırına ulaştı.'));return;}
    budget.acik+=ayrilan;
    try{body=await ac[tur](body,{maxOutputLength:ayrilan});}
    catch{budget.acik-=ayrilan;reject(Error('Sıkıştırılmış yanıt açılamadı veya boyut sınırını aştı.'));return;}
    budget.acik-=ayrilan-body.length;
    resolve({status:res.statusCode,headers:res.headers,body,url:url.href});
   });
  });
  req.setTimeout(9000,()=>req.destroy(Error('Sayfa yanıtı zaman aşımına uğradı.')));req.on('error',e=>reject(agHatasi(e)));
 });
}
// Playwright'ın kendi Chromium'u kuruluysa o, değilse bilgisayardaki Edge, o da yoksa Chrome kullanılır.
// Taranan sayfalar güvenilmeyen içeriktir: Chromium sandbox'ı her zaman açıktır (Playwright varsayılanı kapalıdır).
// Tarayıcının kendi ağ bağlantıları (sayfa, worker, WebSocket, WebTransport, WebRTC) var olmayan bir vekile
// yönlendirilir ve hepsi başarısız olur; loopback da muaf değildir. Meşru içerik yalnızca context.route ile,
// DNS'e sabitlenmiş Node isteklerinden gelir (route.fulfill ağa çıkmaz). Sandbox başlamazsa sandbox'sız çalışılmaz.
const TARAYICI_ARGS=['--proxy-server=http://127.0.0.1:9','--proxy-bypass-list=<-loopback>',
 '--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--webrtc-ip-handling-policy=disable_non_proxied_udp'];
async function tarayiciAc() {
 const secenekler=[];
 if(fs.existsSync(playwright.chromium.executablePath()))secenekler.push({});
 secenekler.push({channel:'msedge'},{channel:'chrome'});
 let sonHata=null;
 for(const secenek of secenekler){
  try{return await playwright.chromium.launch({headless:true,chromiumSandbox:true,args:TARAYICI_ARGS,...secenek});}
  catch(e){if(!/Executable doesn't exist|not found|is not found|distribution/i.test(e.message))sonHata=e;}
 }
 if(sonHata)throw Error('Tarayıcı güvenli modda (sandbox) başlatılamadı. Linux\'ta root olmayan bir kullanıcıyla çalıştır. Ayrıntı: '+sonHata.message.split('\n')[0]);
 throw Error('Tarayıcı bulunamadı. Microsoft Edge veya Google Chrome kur ya da "npx playwright install chromium" komutunu çalıştır.');
}
// HTTP dışındaki kanalları (WebSocket, WebRTC) kapatır; HTTP istekleri context.route ile DNS'e sabitlenmiş Node isteklerinden geçer.
async function kanallariKapat(context){
 await context.routeWebSocket(/.*/,ws=>ws.close());
 await context.addInitScript(()=>{for(const ad of ['RTCPeerConnection','webkitRTCPeerConnection','RTCDataChannel','WebTransport']){try{Object.defineProperty(window,ad,{value:undefined,configurable:false,writable:false});}catch{}}});
}
// Sorunlu öğelerin çevresiyle birlikte küçük ekran görüntüleri (öğe kırmızı çerçeveyle işaretlenir).
async function ogeGoruntuleri(page,violations,deadline){
 let toplam=0;
 for(const v of violations){
  for(const node of v.nodes.slice(0,3)){
   if(toplam>=24||Date.now()>deadline-4000)return;
   const hedef=node.target;
   if(hedef.length!==1||typeof hedef[0]!=='string'||/^(html|body|head)\b/.test(hedef[0]))continue;
   try{
    const el=await page.$(hedef[0]);if(!el)continue;
    await el.scrollIntoViewIfNeeded({timeout:1500});
    const b=await el.boundingBox();
    if(!b||b.width<1||b.height<1)continue;
    const vp=page.viewportSize();
    await page.evaluate(([x,y,w,h])=>{const d=document.createElement('div');d.id='__erisimkolay_vurgu';d.style.cssText=`position:fixed;left:${x-3}px;top:${y-3}px;width:${w+6}px;height:${h+6}px;outline:3px solid #d00000;box-shadow:0 0 0 6px rgba(255,255,255,.85);z-index:2147483647;pointer-events:none`;document.documentElement.append(d);},[b.x,b.y,b.width,b.height]);
    const pay=48,x=Math.max(0,b.x-pay),y=Math.max(0,b.y-pay);
    const clip={x,y,width:Math.min(b.width+2*pay,vp.width-x,900),height:Math.min(b.height+2*pay,vp.height-y,420)};
    if(clip.width>=4&&clip.height>=4){
     const buf=await page.screenshot({type:'jpeg',quality:60,clip,timeout:3000,animations:'disabled'});
     node.gorsel='data:image/jpeg;base64,'+buf.toString('base64');toplam++;
    }
    await page.evaluate(()=>document.getElementById('__erisimkolay_vurgu')?.remove());
   }catch{}
  }
 }
}
const axeCalistir=async selected=>{
 const r=await axe.run(document,{runOnly:{type:'rule',values:selected},iframes:false});
 const compact=v=>({id:v.id,impact:v.impact,help:v.help,description:v.description,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,html:n.html.slice(0,1800),failureSummary:n.failureSummary}))});
 return {version:r.testEngine.version,violations:r.violations.map(compact),incomplete:r.incomplete.map(compact),passes:r.passes.map(p=>p.id),inapplicable:r.inapplicable.map(p=>p.id)};
};
// Bekleme ekranı için sayfanın küçük boyutlu canlı görüntüsü. Alınamazsa tarama etkilenmez.
// Sayfa yüklenirken (enAz ile) henüz boş olan ekran gönderilmez: tek renk 1280x800 JPEG birkaç KB tutar.
async function onizleme(page,enAz=0){
 try{const b=await page.screenshot({type:'jpeg',quality:55,timeout:2500});return b.length<enAz?{}:{goruntu:'data:image/jpeg;base64,'+b.toString('base64')};}catch{return {};}
}
// Bulunan sorunların ilk ekrandaki yerleri (görüntünün yüzdesi olarak). Sayfanın yarısından büyük öğeler atlanır.
async function sorunKutulari(page,violations){
 const hedefler=violations.flatMap(v=>v.nodes.map(n=>n.target)).filter(h=>h.length===1&&typeof h[0]==='string').map(h=>h[0]).slice(0,120);
 const ham=await page.evaluate(liste=>liste.map(s=>{try{const r=document.querySelector(s)?.getBoundingClientRect();return r?[r.left,r.top,r.right,r.bottom]:null;}catch{return null;}}),hedefler).catch(()=>[]);
 const {width:G,height:B}=page.viewportSize(),kutular=[];
 for(const k of Array.isArray(ham)?ham:[]){
  // Değerler taranan sayfadan gelir: sayı olmayan veya ekran dışında kalan hiçbir şey geçmez.
  if(!Array.isArray(k)||!k.every(Number.isFinite)||kutular.length>=30)continue;
  const sol=Math.max(0,k[0]),ust=Math.max(0,k[1]),sag=Math.min(G,k[2]),alt=Math.min(B,k[3]);
  if(sag-sol<3||alt-ust<3||(sag-sol)*(alt-ust)>G*B/2)continue;
  kutular.push({x:sol/G*100,y:ust/B*100,g:(sag-sol)/G*100,b:(alt-ust)/B*100});
 }
 return kutular;
}
// ilerleme({asama,goruntu,kutular,sayi}): bekleme ekranına canlı durum bildirir; rapora hiçbir şey eklemez.
async function scan(value,{demo=false,fixed=false,ilerleme=()=>{}}={}) {
 ilerleme({asama:'yukleniyor'});
 const target=demo?null:parseTarget(value);
 if(target) await publicAddress(target.hostname);
 const browser=await tarayiciAc();
 const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block',offline:true,acceptDownloads:false,bypassCSP:true});
 await kanallariKapat(context);
 const deadline=Date.now()+35000;
 const budget={deadline,requests:0,bytes:0,acik:0};
 let blocked=0,mainError='',mainResponse=null;
 const resourceIssues=[];
 const noted=new Set();
 // sinirlar=false: sorun sitenin kendisinde (ör. 404); normal ziyaretçi de aynısını görür, taramayı sınırlı saymaz.
 const note=(request,reason,sinirlar=true)=>{
  if(noted.has(request))return;
  noted.add(request);if(sinirlar)blocked++;
  // Query values may contain identifiers; keep only origin and path in reports.
  let url=request.url();try{const u=new URL(url);url=u.origin+u.pathname;}catch{url=url.slice(0,300);}
  resourceIssues.push({url,type:request.resourceType(),reason});
 };
 let loadTimedOut=false,canli=false;
 const pageErrors=[];
 const timer=setTimeout(()=>context.close().catch(()=>{}),40000);
 try {
  // Offline browser: all permitted network traffic goes through DNS-pinned Node requests.
  await context.route('**/*',async route=>{
   try {
    const request=route.request();
    if(request.method()!=='GET'||request.resourceType()==='media'){note(request,request.method()!=='GET'?'Bu sürüm yalnızca GET isteklerini yükler.':'Video/ses dosyası kaynak sınırı nedeniyle atlandı.',false);await route.abort();return;}
    const data=await download(request.url(),budget);
    if(request.isNavigationRequest()&&request.frame()===request.frame().page().mainFrame())mainResponse=data;
    if(data.status>=400)note(request,`Sitenin sunucusu HTTP ${data.status} yanıtı verdi (normal ziyaretçide de yüklenmez).`,false);
    const headers={};
    for(const key of ['content-type','access-control-allow-origin','access-control-allow-credentials'])if(data.headers[key])headers[key]=data.headers[key];
    await route.fulfill({status:data.status,headers,body:data.body});
   }catch(e){note(route.request(),e.message);if(route.request().isNavigationRequest())mainError=e.message;await route.abort().catch(()=>{});}
  });
  const page=await context.newPage();
  page.on('requestfailed',request=>note(request,request.failure()?.errorText||'Tarayıcı kaynağı yükleyemedi.'));
  page.on('pageerror',error=>{if(pageErrors.length<10)pageErrors.push(error.message.slice(0,500));});
  page.on('popup',popup=>popup.close().catch(()=>{}));
  page.on('dialog',dialog=>dialog.dismiss().catch(()=>{}));
  if(demo) await page.setContent(fixed?fixedFixture:fixture,{waitUntil:'domcontentloaded'});
  else {
   // Sayfa yüklenirken bekleme ekranına canlı görüntü gider; kontroller başlamadan önce durur.
   canli=true;const yayin=(async()=>{while(canli){ilerleme(await onizleme(page,15_000));await new Promise(r=>setTimeout(r,900));}})();
   try { await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:20000}); }
   catch(e){throw Error(mainError||'Sayfa açılamadı veya zaman aşımına uğradı.');}
   if(mainResponse?.status>=400)throw Error(`Site HTTP ${mainResponse.status} yanıtı verdi. Giriş veya bot koruması olabilir.`);
   if(!mainResponse?.headers['content-type']?.includes('text/html'))throw Error('Adres bir HTML sayfası döndürmedi.');
   try{await page.waitForLoadState('load',{timeout:8000});}catch{loadTimedOut=true;}
   try{await page.waitForFunction(()=>document.body?.innerText.trim().length>20,{},{timeout:5000});}catch{loadTimedOut=true;}
   await page.waitForTimeout(1200);
   canli=false;await yayin;
  }
  const ilkEkran=await onizleme(page);
  ilerleme({asama:'kurallar',...ilkEkran});
  // Ekran okuyucunun okuma sırası, sayfaya hiç dokunulmadan alınır.
  const okuma=await okumaAl(page);
  await page.addScriptTag({path:path.join(__dirname,'vendor/axe.min.js')});
  const result=await page.evaluate(axeCalistir,rules);
  // Bulunan sorunların sayısı ve yerleri; klavye testi yeni sorun bulursa yeniden gönderilir.
  const bulunan=async()=>({sayi:result.violations.reduce((s,v)=>s+v.nodes.length,0),kutular:await sorunKutulari(page,result.violations)});
  ilerleme(await bulunan());
  const sonUrl=demo?'':mainResponse?.url||target.href;
  const baglantilar=demo?[]:siteBaglantilari(await page.$$eval('a[href]',as=>as.map(a=>a.getAttribute('href'))).catch(()=>[]),sonUrl,target.href);
  const pageInfo=await page.evaluate(()=>({title:document.title,textLength:document.body?.innerText.trim().length||0,elements:document.querySelectorAll('body *').length}));
  // Klavye testi: ekran görüntülerinden önce, onlara da süre kalacak kadar. Sayfa bu sırada başka yere giderse atlanır.
  let klavye=null;
  const klavyeSure=Math.min(7000,deadline-Date.now()-8000);
  if(klavyeSure>=2000){
   ilerleme({asama:'klavye'});
   try{klavye=await klavyeTesti(page,{sure:klavyeSure});}catch{klavye=null;}
   if(klavye){
    result.violations.push(...klavye.violations);result.passes.push(...klavye.passes);result.inapplicable.push(...klavye.inapplicable);
   }
  }
  ilerleme({asama:'goruntuler',...await bulunan()});
  await ogeGoruntuleri(page,result.violations,deadline+5000);
  const quality={limited:taramaSinirliMi({blocked,loadTimedOut,textLength:pageInfo.textLength}),loadTimedOut,pageErrors,pageInfo};
  return {url:demo?'Yerleşik deneme sayfası':sonUrl,variant:demo?(fixed?'düzeltilmiş':'hatalı'):undefined,time:new Date().toISOString(),rules:klavye?[...rules,...KLAVYE_KURALLARI]:rules,klavye:klavye?.bilgi,onizleme:{...ilkEkran,...(okuma?{okuma}:{})},blocked,resourceIssues,quality,baglantilar,...result};
 } finally {canli=false;clearTimeout(timer);await context.close().catch(()=>{});await browser.close();}
}
// Kod kontrolü ve deney modu: yapıştırılan HTML'i tarar. Sayfa JavaScript'i ve tüm ağ istekleri kapalıdır.
const axeSource=fs.readFileSync(path.join(__dirname,'vendor/axe.min.js'),'utf8');
let sharedBrowser=null;
async function htmlBrowser(){
 if(sharedBrowser?.isConnected())return sharedBrowser;
 sharedBrowser=await tarayiciAc();
 return sharedBrowser;
}
async function scanHtml(html,{kurallar=rules,url='Katılımcı kodu'}={}){
 if(typeof html!=='string'||!html.trim())throw Error('Kontrol edilecek HTML kodu boş.');
 if(Buffer.byteLength(html)>150_000)throw Error('HTML kodu 150 KB sınırını aşıyor.');
 const browser=await htmlBrowser();
 const context=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:false,viewport:{width:1280,height:800}});
 await kanallariKapat(context);
 const timer=setTimeout(()=>context.close().catch(()=>{}),15000);
 const home='http://erisimkolay.invalid/';
 try{
  // Katılımcı kodu, betikleri ve dış kaynakları yasaklayan CSP ile sunulur; diğer tüm istekler iptal edilir.
  // axe-core, sayfa betiği olarak değil Playwright değerlendirmesiyle eklenir.
  await context.route('**/*',route=>route.request().url()===home&&route.request().isNavigationRequest()
   ?route.fulfill({status:200,contentType:'text/html; charset=utf-8',headers:{'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:"},body:html})
   :route.abort());
  const page=await context.newPage();
  page.on('dialog',d=>d.dismiss().catch(()=>{}));
  await page.goto(home,{waitUntil:'domcontentloaded',timeout:8000});
  await page.evaluate(axeSource);
  const result=await page.evaluate(axeCalistir,kurallar);
  return {url,time:new Date().toISOString(),rules:kurallar,...result};
 }finally{clearTimeout(timer);await context.close().catch(()=>{});}
}
async function kapat(){if(sharedBrowser){await sharedBrowser.close().catch(()=>{});sharedBrowser=null;}}
module.exports={KLAVYE_KURALLARI,scan,scanHtml,parseTarget,publicIPv4,publicIPv6,publicAddress,taramaSinirliMi,baglantiSec,siteBaglantilari,agHatasi,rules,DENEY_KURALLARI,kapat,tarayiciAc,kanallariKapat};
