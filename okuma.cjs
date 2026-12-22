// Ekran okuyucunun sayfayı hangi sırayla ve ne diye okuyacağını çıkarır (yalnızca tam sürüm).
// Kaynak, tarayıcının ekran okuyuculara verdiği erişilebilirlik ağacıdır; HTML'den tahmin edilmez.
const EN_FAZLA=400,METIN_SINIRI=300;
// Tarayıcı rolü → raporda kullanılan tür.
const TURLER={image:'grafik',img:'grafik',button:'dugme',link:'baglanti',textbox:'yazi-alani',searchbox:'arama-alani',combobox:'secim-kutusu',listbox:'secim-kutusu',
 checkbox:'onay-kutusu',radio:'secenek',switch:'anahtar',slider:'kaydirici',spinbutton:'sayi-alani',menuitem:'menu-ogesi',tab:'sekme',DisclosureTriangle:'acilir-bolum',
 Iframe:'cerceve',heading:'baslik',navigation:'gezinti',main:'ana-icerik',banner:'ust-bolum',contentinfo:'alt-bolum',complementary:'yan-bolum',search:'arama-bolumu',region:'bolge',form:'form',
 dialog:'pencere',alertdialog:'pencere',table:'tablo',list:'liste'};
// Adı kendi içinde okunanlar: içlerine ayrıca girilmez.
const YAPRAK=new Set(['image','img','button','link','textbox','searchbox','combobox','listbox','checkbox','radio','switch','slider','spinbutton','menuitem','tab','DisclosureTriangle','heading']);
// Adsız olması sorun olmayan yapılar; bölge ve form adsızsa zaten duyurulmaz.
const ADSIZ_OLUR=new Set(['navigation','main','banner','contentinfo','complementary','search','dialog','alertdialog','table','list']);
const SATIR_ICI=new Set(['strong','emphasis','code','mark','subscript','superscript','insertion','deletion','time','Abbr','generic-inline']);
// Simge yazı tiplerinin özel karakterleri okunmaz.
const temiz=x=>String(x??'').replace(/[\uE000-\uF8FF\u200B\uFEFF]/g,'').replace(/\s+/g,' ').trim();
const kisalt=x=>{const t=temiz(x);return t.length>METIN_SINIRI?t.slice(0,METIN_SINIRI)+'…':t;};

function okumaListesi(dugumler){
 const harita=new Map(dugumler.map(n=>[n.nodeId,n])),kok=dugumler[0],liste=[];
 if(!kok)return {satirlar:[],toplam:0,sorunlu:0};
 const rol=n=>n.role?.value||'',ozellik=(n,ad)=>(n.properties||[]).find(p=>p.name===ad)?.value?.value;
 const cocuklar=n=>(n.childIds||[]).map(id=>harita.get(id)).filter(Boolean);
 // Yok sayılan düğümler atlanır, çocukları üst düğüme sayılır.
 const gercekCocuklar=n=>cocuklar(n).flatMap(c=>c.ignored?gercekCocuklar(c):[c]);
 const icinde=(n,r)=>gercekCocuklar(n).some(c=>rol(c)===r||icinde(c,r));
 const sayfaAdi=temiz(kok.name?.value);
 liste.push({tur:'sayfa',ad:kisalt(sayfaAdi),ek:'',sorun:!sayfaAdi});
 const yigin=[{n:kok,blok:kok.nodeId}];
 while(yigin.length){
  const {n,blok}=yigin.pop(),r=rol(n);
  let yeniBlok=n.ignored||SATIR_ICI.has(r)?blok:n.nodeId,ic=true;
  if(!n.ignored){
   if(r==='ListMarker'||r==='InlineTextBox')continue;
   if(r==='StaticText'){
    const son=liste[liste.length-1],ham=String(n.name?.value||'');
    if(son.blok===blok)son.ham+=ham;else if(temiz(ham))liste.push({tur:'metin',ham,blok,ek:'',sorun:false});
    continue;
   }
   const tur=TURLER[r],ad=temiz(n.name?.value);
   if(tur&&!((r==='region'||r==='form')&&!ad)){
    const ek=[];let atla=false;
    if(r==='heading'){ek.push('düzey '+(Number(ozellik(n,'level'))||2));if(icinde(n,'link'))ek.push('bağlantı');else if(icinde(n,'button'))ek.push('düğme');}
    if(r==='list'){const s=gercekCocuklar(n).filter(c=>rol(c)==='listitem').length;if(s)ek.push(s+' öğe');else atla=true;}
    if((r==='combobox'||r==='listbox')&&temiz(n.value?.value))ek.push('seçili: '+kisalt(n.value.value));
    const isaret=ozellik(n,'checked');if(isaret!==undefined)ek.push(isaret==='mixed'?'kısmen işaretli':String(isaret)==='true'?'işaretli':'işaretli değil');
    const acik=ozellik(n,'expanded');if(acik!==undefined&&r!=='combobox')ek.push(String(acik)==='true'?'açık':'kapalı');
    if(ozellik(n,'required')===true)ek.push('zorunlu');
    if(ozellik(n,'disabled')===true)ek.push('kullanılamıyor');
    if(!atla)liste.push({tur,ad:kisalt(ad),ek:ek.join(', '),sorun:!ad&&!ADSIZ_OLUR.has(r)});
   }
   if(YAPRAK.has(r))ic=false;
  }
  if(ic)for(const c of cocuklar(n).reverse())yigin.push({n:c,blok:yeniBlok});
 }
 // Yalnızca noktalama olan metinler (bağlantı aralarındaki virgüller) ayrı satır sayılmaz.
 const satirlar=liste.filter(s=>s.ham===undefined||/[\p{L}\p{N}]/u.test(s.ham)).map(({ham,blok,...s})=>ham===undefined?s:{tur:s.tur,ad:kisalt(ham),ek:'',sorun:false});
 return {satirlar:satirlar.slice(0,EN_FAZLA),toplam:satirlar.length,sorunlu:satirlar.filter(s=>s.sorun).length};
}

// Alınamazsa veya çok uzun sürerse tarama etkilenmez.
async function okumaAl(page,sure=4000){
 let oturum=null,zaman;
 try{
  oturum=await page.context().newCDPSession(page);
  const {nodes}=await Promise.race([oturum.send('Accessibility.getFullAXTree'),new Promise((_,h)=>{zaman=setTimeout(()=>h(Error('süre')),sure);})]);
  return okumaListesi(nodes);
 }catch{return null;}
 finally{clearTimeout(zaman);await oturum?.detach().catch(()=>{});}
}
module.exports={okumaListesi,okumaAl};
