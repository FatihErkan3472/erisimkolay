// ErişimKolay ortak yardımcıları — index.html, rehber.html ve elle-kontrol.html kullanır.
// Sürüm numarası tek yerde tutulur; package.json ile aynı olduğu testte denetlenir.
const SURUM='0.9';

function addText(parent,tag,text,className){const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;parent.append(node);return node;}
function codeExample(parent,bad,good){
 const box=document.createElement('div');box.className='examples';
 const wrong=document.createElement('div');wrong.className='wrong';addText(wrong,'strong','Hatalı kod');addText(wrong,'pre',bad);
 const right=document.createElement('div');right.className='right';addText(right,'strong','Doğru kod');addText(right,'pre',good);
 box.append(wrong,right);parent.append(box);
}

// Dışarıdan gelen raporu (yer imi, JSON dosyası) doğrular ve yalnızca beklenen alanları kopyalar.
// bilinen: kabul edilecek kural kimlikleri (verilmezse hepsi).
function raporDogrula(veri,bilinen){
 if(!veri||typeof veri!=='object'||!Array.isArray(veri.violations)||!Array.isArray(veri.rules))throw Error('Bu dosya bir ErişimKolay raporu değil.');
 const izinli=id=>typeof id==='string'&&(!bilinen||bilinen.includes(id));
 const metin=(x,n=2000)=>typeof x==='string'?x.slice(0,n):'';
 const liste=(x,n=300)=>Array.isArray(x)?x.filter(izinli).slice(0,n):[];
 const onemler=['critical','serious','moderate','minor'];
 const gorselGecerli=g=>typeof g==='string'&&g.length<400_000&&/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(g);
 const hedef=t=>(Array.isArray(t)?t:[]).slice(0,10).map(p=>typeof p==='string'?p.slice(0,500):Array.isArray(p)?p.filter(s=>typeof s==='string').map(s=>s.slice(0,500)):null).filter(p=>p&&p.length);
 const sonuclar=x=>(Array.isArray(x)?x:[]).filter(i=>i&&izinli(i.id)).slice(0,200).map(i=>({
  id:i.id,impact:onemler.includes(i.impact)?i.impact:null,help:metin(i.help,500),description:metin(i.description,1000),
  helpUrl:/^https:\/\//.test(metin(i.helpUrl))?metin(i.helpUrl,500):'',
  nodes:(Array.isArray(i.nodes)?i.nodes:[]).filter(n=>n&&typeof n==='object').slice(0,100).map(n=>({target:hedef(n.target),html:metin(n.html,1800),failureSummary:metin(n.failureSummary),...(gorselGecerli(n.gorsel)?{gorsel:n.gorsel}:{})}))
 }));
 const zaman=Date.parse(veri.time);
 return {
  url:metin(veri.url,500)||'Bilinmeyen sayfa',variant:metin(veri.variant,50)||undefined,
  time:Number.isFinite(zaman)?new Date(zaman).toISOString():new Date().toISOString(),
  version:metin(veri.version,20),kaynak:metin(veri.kaynak,30)||undefined,
  rules:liste(veri.rules),violations:sonuclar(veri.violations),incomplete:sonuclar(veri.incomplete),
  passes:liste(veri.passes),inapplicable:liste(veri.inapplicable),
  blocked:Number.isInteger(veri.blocked)&&veri.blocked>=0?veri.blocked:0
 };
}

// Kod kontrolünde bulguların satır numarasını gösterebilmek için kaynaktaki her başlangıç etiketine
// data-ek-satir="N" ekler. Metin, yorum ve script/style gibi ham içerik olduğu gibi kopyalanır.
const SATIR_NITELIGI='data-ek-satir';
function satirIsaretle(kaynak){
 const ham=new Set(['script','style','textarea','title','xmp','noscript','iframe','noembed','noframes','plaintext']);
 const yeniSatir=s=>{let n=0;for(let k=s.indexOf('\n');k>=0;k=s.indexOf('\n',k+1))n++;return n;};
 const uzunluk=kaynak.length,kucuk=kaynak.toLowerCase();
 let cikti='',i=0,satir=1;
 const ekle=(son)=>{const parca=kaynak.slice(i,son);cikti+=parca;satir+=yeniSatir(parca);i=son;};
 while(i<uzunluk){
  const lt=kaynak.indexOf('<',i);
  if(lt<0){ekle(uzunluk);break;}
  ekle(lt);
  if(kaynak.startsWith('<!--',i)){const e=kaynak.indexOf('-->',i+4);ekle(e<0?uzunluk:e+3);continue;}
  const m=/^<([a-zA-Z][a-zA-Z0-9:-]*)/.exec(kaynak.slice(i,i+80));
  // Kapanış etiketi, <!doctype> veya metindeki "<" işareti: yalnızca bu karakteri kopyala.
  if(!m){ekle(i+1);continue;}
  cikti+=m[0]+` ${SATIR_NITELIGI}="${satir}"`;i+=m[0].length;
  let j=i,tirnak=null;
  while(j<uzunluk){const c=kaynak[j];if(tirnak){if(c===tirnak)tirnak=null;}else if(c==='"'||c==="'")tirnak=c;else if(c==='>')break;j++;}
  ekle(Math.min(j+1,uzunluk));
  const ad=m[1].toLowerCase();
  if(ham.has(ad)){const kapanis=kucuk.indexOf('</'+ad,i);ekle(kapanis<0?uzunluk:kapanis);}
 }
 return cikti;
}
// Bir bulgu öğesinden satır numarasını alır ve eklenen niteliği gösterilecek koddan siler.
function satirAyikla(node){
 const m=new RegExp(`\\s${SATIR_NITELIGI}="(\\d+)"`).exec(node.html||'');
 const temizle=s=>typeof s==='string'?s.replace(new RegExp(`\\[${SATIR_NITELIGI}="\\d+"\\]`,'g'),'').replace(new RegExp(`\\s${SATIR_NITELIGI}="\\d+"`,'g'),''):s;
 return {...node,satir:m?Number(m[1]):null,html:temizle(node.html),target:(node.target||[]).map(t=>Array.isArray(t)?t.map(temizle):temizle(t)),failureSummary:temizle(node.failureSummary)};
}

if(typeof document!=='undefined')document.querySelectorAll('.brand-version').forEach(el=>el.textContent='v'+SURUM);
if(typeof module!=='undefined')module.exports={SURUM,raporDogrula,satirIsaretle,satirAyikla};
