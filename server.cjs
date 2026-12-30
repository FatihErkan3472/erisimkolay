const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {scan,scanHtml,DENEY_KURALLARI}=require('./scanner.cjs');
const {sirketleriBul}=require('./sirketbul.cjs');
// Adres: http://erisimkolay.localhost (tarayıcılar *.localhost adlarını her zaman bu bilgisayara yönlendirir).
// Önce 80 numaralı port denenir (adreste port görünmez); doluysa veya izin yoksa 8765 kullanılır. Testler PORT ile kendi portunu verir.
const AD='erisimkolay.localhost';
const portlar=process.env.PORT?[Number(process.env.PORT)]:[80,8765];
let port=portlar[0];
const hostAdi=()=>port===80?AD:`${AD}:${port}`;
// Yalnızca bu bilgisayarın adlarıyla gelen isteklere yanıt verilir (DNS yeniden bağlama saldırılarına karşı).
const izinliHost=h=>[AD,'127.0.0.1','localhost'].some(a=>h===(port===80?a:`${a}:${port}`));
const token=crypto.randomBytes(24).toString('hex');
const csp="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'";
const uiDir=process.env.ERISIM_UI_DIR||__dirname;
const pages={'/':'index.html','/index.html':'index.html','/deney':'deney.html','/deney.html':'deney.html','/rehber':'rehber.html','/rehber.html':'rehber.html','/elle-kontrol':'elle-kontrol.html','/elle-kontrol.html':'elle-kontrol.html','/toplu':'toplu.html','/toplu.html':'toplu.html'};
const turler={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const assets=new Set(['/kurallar.js','/ortak.js','/ornekler.js','/tarayici-tarama.js','/yer-imi.js','/hareket.js','/bekleme.js','/onizleme.js','/toplu.js','/stil.css','/favicon.svg','/og-gorsel.png','/vendor/axe.min.js','/vendor/AXE-LICENSE.txt',
 ...fs.readdirSync(path.join(__dirname,'fonts')).map(f=>'/fonts/'+f)]);
// Deney kayıtları tarayıcıya ek olarak bu klasöre de yazılır (tarayıcı verisi silinirse kaybolmasın).
const deneyKlasoru=path.join(__dirname,'deney-verileri');
const busy={scan:false,html:false};
// Süren site taramasının bekleme ekranında gösterilen canlı durumu; tarama bitince silinir.
let durum=null;
async function govdeOku(req,limit){let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>limit)throw Error('İstek çok büyük.');}return JSON.parse(body||'{}');}
const server=http.createServer(async(req,res)=>{
 const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
 if(!izinliHost(req.headers.host||'')){send(403,{error:'Geçersiz sunucu adresi.'});return;}
 const yol=req.url.split('?')[0];
 if(req.method==='GET'&&pages[yol]){
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':csp});
  res.end(fs.readFileSync(path.join(pages[yol]==='deney.html'?__dirname:uiDir,pages[yol]),'utf8').replace('SERVER_TOKEN_PLACEHOLDER',token));return;
 }
 if(req.method==='GET'&&assets.has(yol)){
  // yer-imi.js ve axe-core başka sitelerin içinde (yer imiyle) yüklenir; bu yüzden çerçeve/kaynak kısıtı yoktur.
  res.writeHead(200,{'Content-Type':turler[path.extname(yol)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(fs.readFileSync(path.join(yol.startsWith('/fonts/')||yol.startsWith('/vendor/')?__dirname:uiDir,yol.slice(1))));return;
 }
 if(req.method==='GET'&&yol==='/favicon.ico'){res.writeHead(204);res.end();return;}
 if(req.method!=='POST'||!['/api/scan','/api/demo','/api/durum','/api/html','/api/deney-kayit','/api/sirketler'].includes(yol)){send(404,{error:'Bulunamadı.'});return;}
 if(req.headers.origin!==`http://${req.headers.host}`||req.headers['x-erisim-token']!==token){send(403,{error:'Sayfayı yerel sunucudan açıp tekrar dene.'});return;}
 if(yol==='/api/deney-kayit'){
  try{
   const kayit=await govdeOku(req,600_000);
   if(!kayit||typeof kayit!=='object'||!/^[A-Za-z0-9_-]{1,20}$/.test(String(kayit.participant||'')))throw Error('Geçersiz deney kaydı.');
   fs.mkdirSync(deneyKlasoru,{recursive:true});
   fs.appendFileSync(path.join(deneyKlasoru,'kayitlar.jsonl'),JSON.stringify({...kayit,sunucuKayitZamani:new Date().toISOString()})+'\n');
   send(200,{ok:true,dosya:'deney-verileri/kayitlar.jsonl'});
  }catch(e){send(400,{error:e.message});}
  return;
 }
 if(yol==='/api/sirketler'){
  try{send(200,{sirketler:await sirketleriBul()});}catch(e){send(502,{error:e.message});}
  return;
 }
 if(yol==='/api/durum'){
  try{
   // Yalnızca taramayı başlatan sekme (aynı kimlik) durumu görür; elindeki görüntü yeniden gönderilmez.
   const d=await govdeOku(req,1000),s=durum&&d.kimlik===durum.kimlik?durum:null;
   send(200,s?{asama:s.asama,no:s.no,sayi:s.sayi,kutular:s.kutular,...(s.no>(Number(d.no)||0)?{goruntu:s.goruntu}:{})}:{asama:null});
  }catch(e){send(400,{error:e.message});}
  return;
 }
 const kind=yol==='/api/html'?'html':'scan';
 if(busy[kind]){send(429,{error:'Bir kontrol devam ediyor. Bitmesini bekle.'});return;}
 busy[kind]=true;
 try {
  const data=await govdeOku(req,kind==='html'?200_000:4096);
  // Deney modu araştırma boyunca aynı 36 kuralla çalışır; kod kontrolü tüm kuralları kullanır.
  if(kind==='html'){send(200,data.kume==='deney'?await scanHtml(data.html,{kurallar:DENEY_KURALLARI}):await scanHtml(data.html,{url:'Kendi kodun'}));return;}
  if(yol==='/api/scan'&&typeof data.url!=='string')throw Error('Site adresi gerekli.');
  const bu=typeof data.kimlik==='string'&&/^[\w-]{8,64}$/.test(data.kimlik)?{kimlik:data.kimlik,no:0}:null;
  durum=bu;
  const ilerleme=p=>{if(bu)Object.assign(bu,p,p.goruntu?{no:bu.no+1}:{});};
  send(200,await scan(data.url,{demo:yol==='/api/demo',fixed:data.fixed===true,ilerleme}));
 }catch(e){send(400,{error:e.message});}
 finally{busy[kind]=false;if(kind==='scan')durum=null;}
});
server.requestTimeout=60000;
let deneme=0;
server.on('error',e=>{
 if((e.code==='EADDRINUSE'||e.code==='EACCES')&&deneme+1<portlar.length){port=portlar[++deneme];server.listen(port,'127.0.0.1');return;}
 console.error(e.code==='EADDRINUSE'?`${port} portu zaten kullanılıyor. ErişimKolay başka bir pencerede açık olabilir; o pencereyi kapatıp tekrar dene.`:e.message);process.exitCode=1;
});
server.on('listening',()=>{
 // Safari *.localhost adlarını çözmeyebilir; macOS ve Linux'ta localhost adresi açılır.
 const adres=process.platform==='win32'?`http://${hostAdi()}`:`http://localhost${port===80?'':':'+port}`;
 console.log(`ErişimKolay hazır: ${adres}\nDeney modu: ${adres}/deney\nBu pencereyi açık tut. Durdurmak için Ctrl+C.`);
 if(process.env.ERISIM_AC==='1'){
  const [komut,argumanlar]=process.platform==='win32'?['cmd',['/c','start','',adres+'/']]:process.platform==='darwin'?['open',[adres+'/']]:['xdg-open',[adres+'/']];
  try{require('node:child_process').spawn(komut,argumanlar,{detached:true,stdio:'ignore'}).on('error',()=>{}).unref();}catch{}
 }
});
server.listen(port,'127.0.0.1');
module.exports={server};
