// Testler için: tarayıcı betiklerini (kurallar.js gibi) Node içinde yükler.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const kok=path.join(__dirname,'..');
const oku=f=>fs.readFileSync(path.join(kok,f),'utf8');
function kurallar(){
 return vm.runInContext(oku('kurallar.js')+';({explanations,klavyeKurallari,axeKurallari,ruleNames,bakanlikMap,bakanlikBK,bakanlikDurum,bakanlikText,etkilenenGruplar,etkilenenler,raporOzeti})',vm.createContext({}));
}
// Boş bir port seçip tam sürüm sunucusunu (server.cjs) o portta başlatır. Modül önbelleği nedeniyle bir kez başlar.
let sunucu=null;
async function sunucuBaslat(){
 if(!sunucu){
  const port=await new Promise((ok,hata)=>{const s=require('node:net').createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p));}).on('error',hata);});
  process.env.PORT=String(port);
  const {server}=require('../server.cjs');
  if(!server.listening)await new Promise((ok,hata)=>{server.once('listening',ok);server.once('error',hata);});
  sunucu={adres:'http://127.0.0.1:'+port,kapat:()=>new Promise(ok=>{server.closeAllConnections?.();server.close(()=>ok());})};
 }
 return sunucu;
}
// Depo klasörünü olduğu gibi sunar (GitHub Pages'teki web sürümü gibi; sunucu belirteci yok).
function statikSunucu(){
 const http=require('node:http');
 const turler={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.json':'application/json'};
 const s=http.createServer((req,res)=>{
  const yol=decodeURIComponent(req.url.split('?')[0]);
  const dosya=path.join(kok,yol==='/'?'index.html':yol);
  if(!dosya.startsWith(kok)||!fs.existsSync(dosya)||fs.statSync(dosya).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':turler[path.extname(dosya)]||'application/octet-stream'});res.end(fs.readFileSync(dosya));
 });
 return new Promise(ok=>s.listen(0,'127.0.0.1',()=>ok({adres:'http://127.0.0.1:'+s.address().port,kapat:()=>new Promise(k=>{s.closeAllConnections?.();s.close(()=>k());})})));
}
module.exports={kok,oku,kurallar,sunucuBaslat,statikSunucu};
