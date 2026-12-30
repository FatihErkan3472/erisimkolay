// Konya'daki şirketleri OpenStreetMap'ten bulur (yalnızca tam sürüm). Veri: © OpenStreetMap katkıcıları, ODbL.
// Yalnızca aşağıdaki sabit sorgu gönderilir; kullanıcıdan gelen hiçbir bilgi dışarı çıkmaz.
const {Resolver}=require('node:dns').promises;
const ADRES='https://overpass-api.de/api/interpreter';
const SORGU='[out:json][timeout:40];area["ISO3166-2"="TR-42"]->.k;(nwr(area.k)["name"]["website"];nwr(area.k)["name"]["contact:website"];);out tags;';
// Kamu, okul, sosyal medya ve rehber siteleri ile Konya'ya özgü olmayan zincirler: site kararını oradaki işletme vermez.
const DISARIDA=/(^|\.)(gov\.tr|edu\.tr|bel\.tr|k12\.tr|pol\.tr|org\.tr|org|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|linkedin\.com|google\.com|goo\.gl|blogspot\.com|business\.site|booking\.com|foursquare\.com|linktr\.ee|wa\.me|bim\.com\.tr|a101\.com\.tr|migros\.com\.tr|remax\.com\.tr|turktelekom\.com\.tr|lg\.com|polisevi\.com)$/;
const KAMU_OFIS=/^(government|educational_institution|ngo|association|political_party|religion|diplomatic|foundation|research)$/;
const isletme=t=>!!(t.shop||t.craft||t.industrial||t.man_made==='works'||(t.office&&!KAMU_OFIS.test(t.office))
 ||/^(hotel|guest_house|hostel|motel|apartment)$/.test(t.tourism||'')
 ||/^(restaurant|cafe|fast_food|car_rental|car_wash|clinic|dentist|veterinary|events_venue|driving_school)$/.test(t.amenity||''));
function site(t){
 let w=String(t.website||t['contact:website']||'').split(';')[0].trim();
 if(!/^https?:\/\//i.test(w))w='https://'+w;
 try{const u=new URL(w);u.hash='';return u.hostname.includes('.')&&!u.username&&!u.port?u:null;}catch{return null;}
}
const alanAdi=u=>u.hostname.replace(/^www\./,'').toLowerCase();
const temiz=(s,n)=>String(s||'').replace(/[;\s]+/g,' ').trim().slice(0,n);

// Harita kayıtlarından tekil şirket listesi. Üç ve daha çok yerde aynı site geçiyorsa zincir sayılır. Mail adresi olanlar başta.
function sirketleriSec(kayitlar){
 const etiketler=kayitlar.map(k=>k&&k.tags).filter(t=>t&&t.name);
 const sayi=new Map();
 for(const t of etiketler){const u=site(t);if(u)sayi.set(alanAdi(u),(sayi.get(alanAdi(u))||0)+1);}
 const secilen=new Map();
 for(const t of etiketler){
  const u=site(t);if(!u||!isletme(t)||t['brand:wikidata'])continue;
  const alan=alanAdi(u);if(DISARIDA.test(alan)||sayi.get(alan)>=3||secilen.has(alan))continue;
  const posta=temiz(String(t.email||t['contact:email']||'').split(';')[0],120);
  secilen.set(alan,{ad:temiz(t.name,120),site:u.href,posta:/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(posta)?posta:''});
 }
 return [...secilen.values()].sort((a,b)=>(a.posta?0:1)-(b.posta?0:1));
}

// Haritadaki bilgi eskiyebilir: alan adı artık olmayan siteler listeye alınmaz. Yalnızca kesin "yok" yanıtı eler;
// DNS yavaşsa veya internet koparsa site listede kalır.
const YOK=new Set(['ENOTFOUND','ESERVFAIL']);
async function yasayanlar(liste,coz){
 const durum=await Promise.all(liste.map(s=>coz(new URL(s.site).hostname).then(()=>true,e=>!YOK.has(e.code))));
 return durum.some(Boolean)?liste.filter((_,i)=>durum[i]):liste;
}
const dnsCoz=ad=>new Resolver({timeout:3000,tries:2}).resolve4(ad);

let bekleyen=null;
// Sonuç sunucu açık kaldıkça saklanır: ücretsiz harita servisi gereksiz yere tekrar yorulmaz.
function sirketleriBul(getir=fetch,coz=dnsCoz){
 bekleyen??=(async()=>{
  let r;
  try{r=await getir(ADRES,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'ErisimKolay-StudentPrototype/0.9'},body:'data='+encodeURIComponent(SORGU),signal:AbortSignal.timeout(50000)});}
  catch{throw Error('Harita servisine ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.');}
  if(!r.ok)throw Error('Harita servisi şu an yoğun. Bir dakika sonra tekrar dene.');
  let veri;try{veri=await r.json();}catch{throw Error('Harita servisinin yanıtı okunamadı. Tekrar dene.');}
  const liste=sirketleriSec(Array.isArray(veri?.elements)?veri.elements:[]);
  if(!liste.length)throw Error('Harita servisi şu an şirket döndürmedi. Biraz sonra tekrar dene.');
  return yasayanlar(liste,coz);
 })().catch(e=>{bekleyen=null;throw e;});
 return bekleyen;
}
module.exports={sirketleriSec,sirketleriBul};
