// Klavye testi (yalnızca tam sürüm): sayfada gerçek Tab tuşuyla gezinir ve üç sorunu arar.
//  klavye-tuzagi     : odak bir öğeden veya küçük bir öğe grubundan çıkamıyor (WCAG 2.1.2)
//  klavye-ulasilamaz : tıklanabilir görünen öğeye Tab ile gidilemiyor (WCAG 2.1.1)
//  odak-gorunmuyor   : odaklanan öğenin görünümü hiç değişmiyor veya odak görünmeyen bir öğeye gidiyor (WCAG 2.4.7)
// Bulgular axe-core bulgularıyla aynı biçimde döner. Sayfadan gelen her değer güvenilmez sayılır ve kırpılır.
const KLAVYE_KURALLARI=['klavye-tuzagi','klavye-ulasilamaz','odak-gorunmuyor'];
const ONEM={'klavye-tuzagi':'critical','klavye-ulasilamaz':'serious','odak-gorunmuyor':'serious'};
const BASLIK={'klavye-tuzagi':'Keyboard trap','klavye-ulasilamaz':'Element not reachable with the keyboard','odak-gorunmuyor':'Focus indicator not visible'};
const EN_FAZLA_OGE=25;

// Sayfanın içinde çalışan yardımcılar. Sayfa betikleri değiştiremesin diye değiştirilemez bir özelliğe konur.
function sayfaAraclari(){
 if(window.__ekKlavye)return;
 const no=new WeakMap();let sayac=0,sonOdak=null;const taban=new WeakMap();
 const kimlik=el=>{if(!no.has(el))no.set(el,++sayac);return no.get(el);};
 const ROLLU='[role=button],[role=link],[role=checkbox],[role=switch],[role=slider],[role=spinbutton],[role=combobox],[role=textbox],[role=searchbox],[role=menuitemcheckbox],[role=menuitemradio]';
 const YEREL='a[href],area[href],button,input:not([type=hidden]),select,textarea,summary,iframe,audio[controls],video[controls],[contenteditable]:not([contenteditable=false])';
 // Oklarla gezilen bileşenlerde (sekmeler, menüler, radyo grupları) yalnızca bir öğenin Tab durağı olması doğrudur.
 const OK_GRUBU='[role=tablist],[role=menu],[role=menubar],[role=radiogroup],[role=toolbar],[role=listbox],[role=grid],[role=tree],[role=treegrid]';
 const benzersiz=s=>{try{return document.querySelectorAll(s).length===1;}catch{return false;}};
 const secici=el=>{
  const parca=[];let e=el;
  while(e&&e.nodeType===1&&e!==document.documentElement){
   if(e.id&&benzersiz('#'+CSS.escape(e.id))){parca.unshift('#'+CSS.escape(e.id));break;}
   let p=e.tagName.toLowerCase();const ust=e.parentElement;
   if(ust){const ayni=[...ust.children].filter(c=>c.tagName===e.tagName);if(ayni.length>1)p+=`:nth-of-type(${ayni.indexOf(e)+1})`;}
   parca.unshift(p);e=ust;
  }
  return parca.join(' > ')||el.tagName.toLowerCase();
 };
 const ozet=el=>{const h=el.outerHTML||'';return h.length>400?h.slice(0,400)+'…':h;};
 const gorunur=el=>{
  const r=el.getBoundingClientRect();
  if(r.width*r.height<=4)return false;
  if(el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;
  const g=innerWidth,y=Math.max(innerHeight,document.documentElement.scrollHeight);
  return r.right>0&&r.bottom>-scrollY&&r.left<g&&r.top<y;
 };
 // Çerçeve yoksa (outline: none) rengi ve uzaklığı görünmez; tarayıcı odakta yalnızca uzaklığı değiştirebilir.
 const cerceve=s=>s.outlineStyle==='none'||parseFloat(s.outlineWidth)===0?'yok':[s.outlineStyle,s.outlineWidth,s.outlineColor,s.outlineOffset].join(' ');
 const ozellikler=s=>s?[cerceve(s),s.boxShadow,s.borderTopColor,s.borderBottomColor,s.borderLeftColor,s.borderTopWidth,s.borderBottomWidth,s.backgroundColor,s.backgroundImage,s.color,s.textDecorationLine,s.textDecorationColor,s.transform,s.opacity,s.filter,s.fontWeight].join(';'):'';
 // Odak göstergesi öğenin kendisinde, ::before/::after içinde, üst öğede (:focus-within) veya ilk alt öğede olabilir.
 const parmakIzi=el=>{
  const a=getComputedStyle(el,'::after'),b=getComputedStyle(el,'::before');
  return [ozellikler(getComputedStyle(el)),a.content,ozellikler(a),b.content,ozellikler(b),
   el.parentElement?ozellikler(getComputedStyle(el.parentElement)):'',el.firstElementChild?ozellikler(getComputedStyle(el.firstElementChild)):''].join('|');
 };
 // Görünmeyen öğe (ör. saydam onay kutusu) odağını görünen bir komşusunda gösterebilir: input:focus + label.
 const tabanStil=new WeakMap();
 const komsular=el=>[el.parentElement,el.previousElementSibling,el.nextElementSibling,...(el.labels||[])].filter(Boolean);
 const komsuTabani=el=>{for(const k of komsular(el))if(!tabanStil.has(k))try{tabanStil.set(k,ozellikler(getComputedStyle(k)));}catch{}};
 const komsuDegisti=el=>komsular(el).some(k=>tabanStil.has(k)&&gorunur(k)&&ozellikler(getComputedStyle(k))!==tabanStil.get(k));
 const odaklanabilirAta=el=>{for(let e=el.parentElement;e;e=e.parentElement){if(e.matches(YEREL)||e.matches('[tabindex]')||e.tagName==='LABEL')return true;}return false;};
 const odaklanabilirAlt=el=>!!el.querySelector(YEREL+',[tabindex]');
 const gizli=el=>!!el.closest('[aria-hidden=true],[inert],[hidden]');
 const devreDisi=el=>el.matches(':disabled')||el.getAttribute('aria-disabled')==='true';
 // Gölge DOM içindeki asıl odak; seçici ve özet için gölge kökün sahibi kullanılır.
 const asilOdak=()=>{let e=document.activeElement,sahip=e;while(e&&e.shadowRoot&&e.shadowRoot.activeElement){e=e.shadowRoot.activeElement;}return {e,sahip};};
 const araclar={
  basla(){
   const stil=document.createElement('style');stil.id='__ek_klavye_stil';
   stil.textContent='*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important}';
   document.documentElement.append(stil);
   document.activeElement?.blur?.();scrollTo(0,0);
   // Odağı alır almaz bırakan öğeleri (ör. onfocus="blur()") yakalamak için son odaklanan öğe izlenir.
   document.addEventListener('focus',e=>{sonOdak=e.composedPath?.()[0]||e.target;},true);
   const hepsi=[...document.querySelectorAll(YEREL+',[tabindex],'+ROLLU)].slice(0,1500);
   let sekmeDuragi=0;
   for(const el of hepsi){
    kimlik(el);
    try{taban.set(el,parmakIzi(el));komsuTabani(el);}catch{}
    if(el.tabIndex>=0&&!devreDisi(el)&&!gizli(el)&&gorunur(el))sekmeDuragi++;
   }
   // Tab ile hiç gidilemeyen ama tıklanabilir görünen öğeler.
   const ulasilamaz=[];
   const ekle=(el,neden)=>{if(ulasilamaz.length<60&&!ulasilamaz.some(u=>u.el===el))ulasilamaz.push({el,neden});};
   for(const el of hepsi){
    if(devreDisi(el)||gizli(el)||!gorunur(el)||el.closest(OK_GRUBU))continue;
    const rol=el.getAttribute('role');
    if(el.matches(YEREL)&&el.getAttribute('tabindex')!==null&&el.tabIndex<0&&!el.matches('input[type=radio],iframe')&&!rol)
     ekle(el,'tabindex="-1" verildiği için Tab tuşuyla bu öğeye gidilemiyor.');
    else if(el.matches(ROLLU)&&!el.matches(YEREL)&&el.getAttribute('tabindex')===null)
     ekle(el,`role="${rol}" verilmiş ama tabindex yok: ekran okuyucu bunu ${rol==='link'?'bağlantı':'denetim'} diye okur, Tab ile ise gidilemez.`);
   }
   for(const el of [...document.querySelectorAll('[onclick],body *')].slice(0,6000)){
    if(ulasilamaz.length>=60)break;
    if(el.matches(YEREL)||el.matches('[tabindex],[role],label,option,html,body')||el.closest('label,'+OK_GRUBU))continue;
    const s=getComputedStyle(el);
    const tikla=el.hasAttribute('onclick')||(s.cursor==='pointer'&&getComputedStyle(el.parentElement||el).cursor!=='pointer');
    if(!tikla||gizli(el)||!gorunur(el)||odaklanabilirAta(el)||odaklanabilirAlt(el))continue;
    const r=el.getBoundingClientRect();
    if(r.width<10||r.height<10||!(el.textContent.trim()||el.querySelector('img,svg')))continue;
    ekle(el,el.hasAttribute('onclick')?'Tıklanınca çalışıyor (onclick) ama klavyeyle odaklanamıyor.':'Fare imleci el şekline dönüyor (tıklanabilir görünüyor) ama klavyeyle odaklanamıyor.');
   }
   this._ulasilamaz=ulasilamaz;
   // Gezinti sayfanın en başından başlasın: tarayıcı, sayfanın kendisi odakladığı bir öğeden devam edebilir.
   const bas=document.createElement('span');bas.id='__ek_klavye_bas';bas.tabIndex=-1;
   (document.body||document.documentElement).prepend(bas);bas.focus({preventScroll:true});
   return {aday:hepsi.length,sekmeDuragi};
  },
  // Şu an odakta olan öğe. Belgenin kendisindeyse (sayfa sonu) null.
  odak(){
   const {e,sahip}=asilOdak();
   const son=sonOdak;sonOdak=null;
   if(!e||e===document.body||e===document.documentElement||e.id==='__ek_klavye_bas'){
    // Odak belgede ama bu Tab'da bir öğe odak aldı: öğe odağı hemen bırakmış.
    if(son&&son.nodeType===1&&son!==document.body&&son.id!=='__ek_klavye_bas'&&son.isConnected)return {no:kimlik(son),secici:secici(son),html:ozet(son),kaybolan:true};
    return null;
   }
   const iframe=sahip.tagName==='IFRAME';
   const tb=taban.get(e);let izDegisti=true;
   if(tb!==undefined){try{izDegisti=parmakIzi(e)!==tb;}catch{}}
   const diyalog=!!sahip.closest('dialog,[role=dialog],[role=alertdialog],[aria-modal=true]');
   // Odak göstergesi görünen bir komşuda belirdiyse öğenin kendisi görünmese de odak görünür sayılır.
   const kd=komsuDegisti(e);
   return {no:kimlik(sahip),secici:secici(sahip),html:ozet(sahip),gorunur:iframe||gorunur(e)||kd,izDegisti:izDegisti||kd,iframe,diyalog};
  },
  ulasilamayanlar(ulasilan){
   return (this._ulasilamaz||[]).filter(u=>!ulasilan.includes(kimlik(u.el))).map(u=>({secici:secici(u.el),html:ozet(u.el),neden:u.neden}));
  },
  bitir(){document.getElementById('__ek_klavye_stil')?.remove();document.getElementById('__ek_klavye_bas')?.remove();document.activeElement?.blur?.();scrollTo(0,0);}
 };
 Object.defineProperty(window,'__ekKlavye',{value:araclar,writable:false,configurable:false});
}

const metin=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const temizBilgi=b=>b&&typeof b==='object'&&Number.isInteger(b.no)?{no:b.no,secici:metin(b.secici,500),html:metin(b.html,1800),gorunur:b.gorunur===true,izDegisti:b.izDegisti!==false,iframe:b.iframe===true,diyalog:b.diyalog===true,kaybolan:b.kaybolan===true}:null;

async function klavyeTesti(page,{sure=7000,enFazlaSekme=250}={}){
 const bitis=Date.now()+sure;
 const odak=async()=>temizBilgi(await page.evaluate(()=>window.__ekKlavye.odak()));
 await page.evaluate(sayfaAraclari);
 const ilk=await page.evaluate(()=>window.__ekKlavye.basla());
 const sekmeDuragi=Number.isInteger(ilk?.sekmeDuragi)?ilk.sekmeDuragi:0;
 const sira=[],gorulen=new Map(),bulgular={'klavye-tuzagi':[],'klavye-ulasilamaz':[],'odak-gorunmuyor':[]};
 let tamamlandi=false,tuzak=false,bosSayisi=0,ayni=0,onceki=null,iframeSayisi=0,sekme=0;
 // Tuzak gibi görünen yerden Shift+Tab veya Esc ile çıkılabiliyor mu?
 const kacilabilir=async kume=>{
  for(const tuslar of [['Shift+Tab','Shift+Tab'],['Escape','Tab']]){
   for(const t of tuslar)await page.keyboard.press(t);
   const b=await odak();
   if(!b||!kume.has(b.no))return true;
  }
  return false;
 };
 try{
  while(sekme<enFazlaSekme&&Date.now()<bitis){
   await page.keyboard.press('Tab');sekme++;
   const b=await odak();
   if(!b){
    // Odak belgeye düştü: ya sayfanın sonuna gelindi (odak tarayıcıya geçti) ya da sayfa odağı bir an kaldırdı.
    // Sonraki Tab yeni bir öğeye giderse gezinti sürer; görülmüş bir öğeye (başa) dönerse veya yine boşsa bitmiştir.
    if(++bosSayisi>=3){tamamlandi=true;break;}
    continue;
   }
   if(bosSayisi>0&&sira.length&&gorulen.has(b.no)){tamamlandi=true;break;}
   bosSayisi=0;
   if(b.kaybolan){
    if(gorulen.has(b.no)){tamamlandi=true;break;}
    gorulen.set(b.no,b);sira.push(b.no);ayni=0;onceki=b.no;
    bulgular['klavye-ulasilamaz'].push({...b,neden:'Tab ile gelince odağı hemen bırakıyor (ör. onfocus="blur()"). Klavye kullanan kişi bu öğede olduğunu göremez ve Enter ile çalıştıramaz.'});
    continue;
   }
   if(b.iframe){ayni=0;onceki=b.no;if(!gorulen.has(b.no)){gorulen.set(b.no,b);sira.push(b.no);}if(++iframeSayisi>80)break;continue;}
   // Aynı öğe arka arkaya 4 kez: Tab tuşu odağı yerinden oynatmıyor.
   ayni=b.no===onceki?ayni+1:0;onceki=b.no;
   if(ayni>=3&&sekmeDuragi>1){
    if(!b.diyalog&&!await kacilabilir(new Set([b.no]))){tuzak=true;bulgular['klavye-tuzagi'].push({...b,neden:'Tab tuşuna basınca odak bu öğeden ayrılmıyor; Shift+Tab ve Esc ile de çıkılamadı.'});break;}
    ayni=0;
   }
   if(gorulen.has(b.no)&&b.no!==sira[sira.length-1]){
    // Belgenin sonuna gelmeden başa dönüldü: döngü sayfanın küçük bir parçasıysa tuzaktır.
    // İlk öğeye dönmek doğal başa sarmadır; tuzağa ise dışarıdan girilir (döngü daha sonraki bir öğede başlar).
    const bas=sira.indexOf(b.no),dongu=sira.slice(bas);
    if(bas>0&&dongu.length<Math.max(2,sekmeDuragi*0.8)&&!dongu.some(n=>gorulen.get(n)?.diyalog)){
     if(!await kacilabilir(new Set(dongu))){tuzak=true;bulgular['klavye-tuzagi'].push({...b,neden:`Odak ${dongu.length} öğe arasında dönüp duruyor; sayfanın geri kalanına Tab, Shift+Tab veya Esc ile geçilemedi.`});break;}
    }else{tamamlandi=true;break;}
   }
   if(!gorulen.has(b.no)){
    gorulen.set(b.no,b);sira.push(b.no);
    if(!b.gorunur)bulgular['odak-gorunmuyor'].push({...b,neden:'Odak bu öğeye gidiyor ama öğe ekranda görünmüyor (gizli, saydam veya ekran dışında). Kullanıcı odağın nerede olduğunu göremez.'});
    else if(!b.izDegisti)bulgular['odak-gorunmuyor'].push({...b,neden:'Klavyeyle odaklanınca görünümü hiç değişmiyor: çerçeve, renk, gölge veya alt çizgi yok.'});
   }
  }
  const ulasilan=[...gorulen.keys()];
  const ham=await page.evaluate(u=>window.__ekKlavye.ulasilamayanlar(u),ulasilan);
  for(const u of Array.isArray(ham)?ham.slice(0,60):[])if(u&&typeof u==='object')bulgular['klavye-ulasilamaz'].push({secici:metin(u.secici,500),html:metin(u.html,1800),neden:metin(u.neden,300)});
 }finally{await page.evaluate(()=>window.__ekKlavye?.bitir()).catch(()=>{});}
 const violations=[],passes=[],inapplicable=[];
 for(const id of KLAVYE_KURALLARI){
  const liste=bulgular[id];
  if(liste.length)violations.push({id,impact:ONEM[id],help:BASLIK[id],description:BASLIK[id],helpUrl:'',
   nodes:liste.slice(0,EN_FAZLA_OGE).map(n=>({target:[n.secici],html:n.html,failureSummary:n.neden}))});
  // Tuzak denetimi ancak gezinti sayfanın sonuna ulaştıysa "geçti" sayılır.
  else if(id==='klavye-tuzagi'&&!tamamlandi)inapplicable.push(id);
  else if(id!=='klavye-ulasilamaz'&&!sira.length)inapplicable.push(id);
  else passes.push(id);
 }
 return {violations,passes,inapplicable,bilgi:{sekme,ulasilan:sira.length,sekmeDuragi,tamamlandi,tuzak}};
}
module.exports={klavyeTesti,KLAVYE_KURALLARI};
