// Toplu tarama yardımcıları (yalnızca tam sürüm): şirket listesini okur, sonuçları sıralar ve mail taslağı yazar.
// Hiçbir şey göndermez; taslağı göndermeye kullanıcı kendisi karar verir.
const EN_FAZLA_SIRKET=50;
// İnternet olmadan denemek için: adres yerine bu adlar yazılırsa yerleşik deneme sayfaları taranır.
const DENEME_SAYFALARI={'deneme-hatali':{fixed:false},'deneme-duzeltilmis':{fixed:true}};
const ORNEK_LISTE='Örnek Mağaza; deneme-hatali; bilgi@magaza.example\nÖrnek Kargo; deneme-duzeltilmis; bilgi@kargo.example';

function siteAdresi(deger){
 const metin=String(deger||'').trim();
 if(Object.hasOwn(DENEME_SAYFALARI,metin))return metin;
 let u;try{u=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(metin)?metin:'https://'+metin);}catch{return null;}
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!/^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname))return null;
 u.hash='';return u.href;
}
const postaGecerli=p=>/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(p);

// Her satır: Şirket adı; site; e-posta. Excel'den yapıştırılan (sekme) ve CSV (noktalı virgül ya da virgül) satırları da okunur.
function sirketleriOku(metin){
 const sirketler=[],uyarilar=[],gorulen=new Set();
 String(metin||'').replace(/^\ufeff/,'').split(/\r?\n/).forEach((satir,i)=>{
  if(!satir.trim())return;
  const ayirici=satir.includes('\t')?'\t':satir.includes(';')?';':',';
  const alan=satir.split(ayirici).map(a=>a.trim().replace(/^"(.*)"$/,'$1').trim());
  const tek=alan.length===1;
  const site=tek?alan[0]:alan[1]||'';
  const adres=siteAdresi(site);
  if(!adres){
   // İlk satır sütun başlığı olabilir (Şirket; Site; E-posta).
   if(sirketler.length===0&&uyarilar.length===0&&/^(web|site|url|adres|internet)/i.test(site))return;
   uyarilar.push(`${i+1}. satır atlandı: site adresi geçerli değil ("${site.slice(0,60)}").`);return;
  }
  const anahtar=adres.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');
  if(gorulen.has(anahtar)){uyarilar.push(`${i+1}. satır atlandı: bu site listede zaten var.`);return;}
  if(sirketler.length>=EN_FAZLA_SIRKET){if(sirketler.length===EN_FAZLA_SIRKET&&!uyarilar.some(u=>u.startsWith('En fazla')))uyarilar.push(`En fazla ${EN_FAZLA_SIRKET} şirket taranır; kalan satırlar atlandı.`);return;}
  gorulen.add(anahtar);
  let posta=tek?'':alan[2]||'';
  if(posta&&!postaGecerli(posta)){uyarilar.push(`${i+1}. satır: e-posta adresi geçerli değil, boş bırakıldı.`);posta='';}
  sirketler.push({ad:((tek?'':alan[0])||anahtar.split('/')[0]).slice(0,120),adres,posta});
 });
 return {sirketler,uyarilar};
}

// Bulunan şirketlerden listede henüz olmayan ilk n tanesini satır olarak ekler; elle yazılanlar korunur.
function listeyeEkle(metin,bulunan,n=15){
 const anahtar=a=>a.replace(/^https?:\/\/(www\.)?/,'').split('/')[0].toLowerCase();
 const var_=new Set(sirketleriOku(metin).sirketler.map(s=>anahtar(s.adres)));
 const yer=Math.max(0,EN_FAZLA_SIRKET-var_.size);
 const yeni=bulunan.filter(b=>!var_.has(anahtar(b.site))).slice(0,Math.min(n,yer));
 const eski=metin.trimEnd();
 return {metin:[...(eski?[eski]:[]),...yeni.map(b=>[b.ad,b.site,b.posta].filter(Boolean).join('; '))].join('\n'),eklenen:yeni.length,dolu:yer===0};
}

// Rapordan yalnızca sıralama ve mail için gereken kısmı alır. "Önemli": axe'nin kritik veya ciddi dediği sorunlar.
function raporuOzetle(rapor){
 const agirlik={critical:0,serious:1};
 const onemli=rapor.violations.filter(v=>v.impact in agirlik).map(v=>({id:v.id,onem:v.impact,yer:v.nodes.length}))
  .sort((a,b)=>agirlik[a.onem]-agirlik[b.onem]||b.yer-a.yer);
 return {onemli,onemliTur:onemli.length,onemliYer:onemli.reduce((t,v)=>t+v.yer,0),tumTur:rapor.violations.length,sinirli:!!rapor.quality?.limited,zaman:rapor.time};
}
// Çoktan aza: önce önemli sorun türü, eşitse sorunlu yer sayısı. Aynı hatanın her sayfada tekrarlanan menüde
// 50 kez görünmesi bir siteyi tek başına öne geçirmesin diye yer sayısı ikinci sıradadır. Taranamayanlar sonda.
function sirala(sonuclar){
 return [...sonuclar].sort((a,b)=>(a.ozet?0:1)-(b.ozet?0:1)||(a.ozet?b.ozet.onemliTur-a.ozet.onemliTur||b.ozet.onemliYer-a.ozet.onemliYer:0));
}

// Mail, teknik bilgisi olmayan birine gider: herkesin anlayacağı sorunlar öne alınır, ARIA gibi teknik olanlar sona kalır.
const KOLAY_ANLASILAN=['image-alt','label','button-name','color-contrast','link-name','klavye-tuzagi','klavye-ulasilamaz','select-name','input-image-alt','document-title','html-has-lang','meta-viewport'];
const anlasilirlik=id=>{const i=KOLAY_ANLASILAN.indexOf(id);return i<0?KOLAY_ANLASILAN.length:i;};
const oneCikanlar=(ozet,aciklamalar)=>ozet.onemli.filter(v=>aciklamalar[v.id]).sort((a,b)=>anlasilirlik(a.id)-anlasilirlik(b.id)).slice(0,3);
// aciklamalar: kurallar.js'teki explanations ([başlık, neden önemli, ...]).
function mailTaslagi(sonuc,gonderen,aciklamalar){
 const {ad,adres,ozet}=sonuc;
 const site=adres.replace(/^https?:\/\//,'').replace(/\/$/,'');
 const maddeler=oneCikanlar(ozet,aciklamalar)
  .map((v,i)=>`${i+1}. ${aciklamalar[v.id][0]} (${v.yer} yerde)\n   ${aciklamalar[v.id][1].split(/(?<=\.)\s/)[0]}`).join('\n\n');
 const tarih=new Date(ozet.zaman).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'});
 return {
  konu:`${ad}: web sitenizdeki erişilebilirlik sorunları`,
  metin:`Merhaba,

${site} adresini ${tarih} tarihinde ErişimKolay adlı araçla otomatik olarak kontrol ettim. Engelli ziyaretçilerinizi zorlayabilecek ${ozet.onemliTur} önemli sorun türü buldum. Öne çıkanlar:

${maddeler}

Bu sonuç yalnızca açılan sayfanın otomatik kontrolüne dayanır; resmî bir uygunluk tespiti değildir.

İsterseniz bu sorunları ücret karşılığında düzeltebilirim. İlgilenirseniz bu e-postayı yanıtlamanız yeterli.

Size tekrar yazmamı istemiyorsanız "istemiyorum" diye yanıtlayın, bir daha yazmam.

${gonderen.ad||'[Adın soyadın]'}
${gonderen.iletisim||'[Telefonun veya e-postan]'}`
 };
}

function topluCsv(sonuclar,aciklamalar){
 // = + - @ ile başlayan hücreler Excel'de formül sayılmasın.
 const hucre=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return /[";\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};
 const satir=[['Sıra','Şirket','Site','E-posta','Önemli sorun türü','Sorunlu yer','Bulunan sorunlar','Durum']];
 sonuclar.forEach((s,i)=>satir.push([i+1,s.ad,s.adres,s.posta,s.ozet?.onemliTur,s.ozet?.onemliYer,
  s.ozet?s.ozet.onemli.map(v=>aciklamalar[v.id]?.[0]||v.id).join(', '):'',s.ozet?(s.ozet.sinirli?'Tarandı (sayfa eksik yüklendi)':'Tarandı'):'Taranamadı: '+s.hata]));
 return '\ufeff'+satir.map(r=>r.map(hucre).join(';')).join('\r\n');
}

if(typeof module!=='undefined')module.exports={EN_FAZLA_SIRKET,DENEME_SAYFALARI,ORNEK_LISTE,siteAdresi,sirketleriOku,listeyeEkle,raporuOzetle,sirala,oneCikanlar,mailTaslagi,topluCsv};
