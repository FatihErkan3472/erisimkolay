// Raporun "engelli kullanıcı gözüyle" bölümü: farklı görme durumlarının benzetimi ve ekran okuyucunun okuma sırası.
// Görüntü sunucudan bir kez gelir; benzetimlerin hepsi bu tarayıcıda, SVG/CSS süzgeçleriyle yapılır.
const onizlemeTurleri={'sayfa':'sayfa','metin':'','grafik':'grafik','dugme':'düğme','baglanti':'bağlantı','yazi-alani':'yazı alanı','arama-alani':'arama alanı','secim-kutusu':'seçim kutusu',
 'onay-kutusu':'onay kutusu','secenek':'seçenek düğmesi','anahtar':'anahtar','kaydirici':'kaydırıcı','sayi-alani':'sayı alanı','menu-ogesi':'menü öğesi','sekme':'sekme','acilir-bolum':'açılır bölüm',
 'cerceve':'çerçeve','baslik':'başlık','gezinti':'gezinti bölümü','ana-icerik':'ana içerik','ust-bolum':'üst bölüm','alt-bolum':'alt bölüm','yan-bolum':'yan bölüm','arama-bolumu':'arama bölümü',
 'bolge':'bölge','form':'form','pencere':'pencere','tablo':'tablo','liste':'liste'};
// Renk matrisleri: Machado, Oliveira ve Fernandes (2009), tam şiddet; doğrusal RGB'de uygulanır.
const gormeDurumlari=[
 {id:'doteranopi',ad:'Kırmızı-yeşil (yeşil zayıf)',matris:'0.367322 0.860646 -0.227968 0 0 0.280085 0.672501 0.047413 0 0 -0.011820 0.042940 0.968881 0 0 0 0 0 1 0',acik:'En sık görülen renk körlüğü türü (döteranopi). Kırmızı ile yeşil birbirine karışır. "Hatalı" ve "başarılı" yalnızca renkle anlatılıyorsa fark edilmez.'},
 {id:'protanopi',ad:'Kırmızı-yeşil (kırmızı zayıf)',matris:'0.152286 1.052583 -0.204868 0 0 0.114503 0.786281 0.099216 0 0 -0.003882 -0.048116 1.051998 0 0 0 0 0 1 0',acik:'Kırmızı koyu ve soluk görünür (protanopi). Kırmızı uyarı yazıları koyu zeminde kaybolabilir.'},
 {id:'tritanopi',ad:'Mavi-sarı',matris:'1.255528 -0.076749 -0.178779 0 0 -0.078411 0.930809 0.147602 0 0 0.004733 0.691367 0.303900 0 0 0 0 0 1 0',acik:'Nadir görülür (tritanopi). Mavi ile yeşil, sarı ile pembe birbirine yaklaşır.'},
 {id:'renksiz',ad:'Hiç renk görmeme',matris:'0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0',acik:'Yalnızca açıklık ve koyuluk görülür. Bağlantılar metinden sadece renkle ayrılıyorsa burada ayırt edilemez.'},
 {id:'bulanik',ad:'Bulanık görme',acik:'Az gören kişinin gözlüksüz görüşüne benzer. Küçük ve soluk yazılar ilk kaybolanlardır.',kontrast:true},
 {id:'katarakt',ad:'Katarakt',acik:'Görüntü puslu, sarımsı ve düşük kontrastlıdır. Açık gri yazılar beyaz zeminde okunmaz.',kontrast:true},
 {id:'tunel',ad:'Tünel görüş',acik:'Yalnızca bakılan nokta görülür (ör. ileri göz tansiyonu). Ekranın kenarında beliren uyarılar ve düğmeler fark edilmeyebilir.'}
];
// Ekran okuyucunun söyleyeceği cümle: önce ad, sonra tür ve durum.
function okunus(s){
 const tur=onizlemeTurleri[s.tur]||'';
 if(s.tur==='sayfa')return s.ad||'Başlıksız sayfa';
 return [s.ad,tur,s.ek].filter(Boolean).join(', ');
}
let onizlemeSesi=null;
function onizlemeSustur(){onizlemeSesi?.();onizlemeSesi=null;}

function onizlemeBolumu(report,parent){
 onizlemeSustur();
 const o=report.onizleme;if(!o||(!o.goruntu&&!o.okuma?.satirlar?.length))return;
 const kap=document.createElement('details');kap.className='onizleme';kap.id='onizleme';
 addText(kap,'summary','Engelli kullanıcı gözüyle bu sayfa');
 if(o.goruntu)gormeBolumu(report,o.goruntu,kap);
 if(o.okuma?.satirlar?.length)okumaBolumu(o.okuma,kap);
 kap.addEventListener('toggle',()=>{if(!kap.open)onizlemeSustur();});
 parent.append(kap);
}
function gormeBolumu(report,goruntu,kap){
 const NS='http://www.w3.org/2000/svg';
 if(!document.getElementById('onizleme-suzgec')){
  const svg=document.createElementNS(NS,'svg');svg.id='onizleme-suzgec';svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');svg.style.position='absolute';
  gormeDurumlari.filter(d=>d.matris).forEach(d=>{const f=document.createElementNS(NS,'filter');f.id='suzgec-'+d.id;f.setAttribute('color-interpolation-filters','linearRGB');const m=document.createElementNS(NS,'feColorMatrix');m.setAttribute('type','matrix');m.setAttribute('values',d.matris);f.append(m);svg.append(f);});
  document.body.append(svg);
 }
 const bolum=document.createElement('section');bolum.setAttribute('aria-labelledby','gorme-baslik');
 addText(bolum,'h3','Nasıl görünüyor?').id='gorme-baslik';
 addText(bolum,'p','Bir görme durumu seç; ikinci görüntü ona göre değişir. Bunlar yaklaşık benzetimlerdir, herkesin görüşü farklıdır.','muted');
 const secim=document.createElement('div');secim.className='gorme-secim';secim.setAttribute('role','group');secim.setAttribute('aria-label','Görme durumu');
 const ikili=document.createElement('div');ikili.className='gorme-ikili';
 const sekil=(alt,yazi)=>{const f=document.createElement('figure'),cerceve=document.createElement('div');cerceve.className='gorme-cerceve';const i=document.createElement('img');i.src=goruntu;i.alt=alt;cerceve.append(i);f.append(cerceve);const c=addText(f,'figcaption',yazi);ikili.append(f);return {cerceve,i,c};};
 sekil('Sayfanın ilk ekranı, olduğu gibi','Olduğu gibi');
 const sag=sekil('','');
 const aciklama=addText(document.createDocumentFragment(),'p','');aciklama.className='gorme-aciklama';aciklama.setAttribute('role','status');
 const kontrast=report.violations.find(v=>v.id==='color-contrast')?.nodes.length||0;
 const sec=(d,dugme)=>{
  secim.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===dugme)));
  sag.cerceve.dataset.durum=d.id;sag.i.alt='Aynı ekranın benzetimi: '+d.ad;sag.c.textContent=d.ad;
  aciklama.textContent=d.acik+(d.kontrast&&kontrast?` Bu sayfada ${kontrast} yerde yazı kontrastı yetersiz bulundu.`:'');
 };
 gormeDurumlari.forEach(d=>{const b=addText(secim,'button',d.ad);b.type='button';b.onclick=()=>sec(d,b);});
 sec(gormeDurumlari[0],secim.firstElementChild);
 bolum.append(secim,ikili,aciklama);kap.append(bolum);
}
function okumaBolumu(okuma,kap){
 const satirlar=okuma.satirlar,ILK=30;
 const bolum=document.createElement('section');bolum.setAttribute('aria-labelledby','okuma-baslik');
 addText(bolum,'h3','Ekran okuyucu ne okuyor?').id='okuma-baslik';
 addText(bolum,'p',`Görmeyen bir kullanıcı sayfayı yukarıdan aşağıya bu sırayla dinler. ${okuma.toplam} satır var; `+(okuma.sorunlu?`${okuma.sorunlu} tanesinin adı yok, yani ne olduğu anlaşılmıyor.`:'hepsinin adı okunuyor.'),'muted');
 const cubuk=document.createElement('div');cubuk.className='btn-row';
 const dinle=addText(cubuk,'button','Sesli dinle');dinle.type='button';
 const durum=addText(cubuk,'span','','muted');durum.setAttribute('role','status');
 const kutu=document.createElement('div');kutu.className='okuma-kutu';kutu.tabIndex=0;kutu.setAttribute('role','region');kutu.setAttribute('aria-label','Okuma sırası');
 const ol=document.createElement('ol');ol.className='okuma';kutu.append(ol);
 const ekle=s=>{
  const li=document.createElement('li');if(s.sorun)li.className='adsiz';
  const tur=onizlemeTurleri[s.tur]||'';
  if(tur)addText(li,'span',tur+(s.ek?', '+s.ek:''),'okuma-tur');
  addText(li,'span',s.ad||(s.sorun?(s.tur==='sayfa'?'Sayfa başlığı yok':'Adı yok: yalnızca "'+tur+'" diye okunur'):''),'okuma-ad');
  ol.append(li);
 };
 satirlar.slice(0,ILK).forEach(ekle);
 const hepsi=()=>{if(ol.children.length<satirlar.length)satirlar.slice(ol.children.length).forEach(ekle);tumu?.remove();};
 let tumu=null;
 bolum.append(cubuk,kutu);
 if(satirlar.length>ILK){tumu=addText(bolum,'button',`Tümünü göster (${satirlar.length} satır)`);tumu.type='button';tumu.className='okuma-tumu';tumu.onclick=()=>{hepsi();kutu.focus();};}
 if(okuma.toplam>satirlar.length)addText(bolum,'p',`Sayfa çok uzun olduğu için ilk ${satirlar.length} satır listelendi.`,'muted');
 // Yalnızca bilgisayardaki sesler kullanılır: çevrimiçi sesler sayfa metnini dışarı gönderir.
 const sentez=window.speechSynthesis;
 const ses=()=>sentez?.getVoices().find(v=>v.localService&&/^tr\b/i.test(v.lang))||null;
 const hazirla=()=>{const var_=!!ses();dinle.disabled=!var_;durum.textContent=var_?'':'Dinlemek için bilgisayarda Türkçe ses yüklü olmalı (Windows: Ayarlar, Saat ve dil, Konuşma).';};
 hazirla();sentez?.addEventListener?.('voiceschanged',()=>{if(dinle.isConnected&&!onizlemeSesi)hazirla();});
 dinle.onclick=()=>{
  if(onizlemeSesi){onizlemeSustur();return;}
  hepsi();let bitti=false,i=0;const v=ses();
  onizlemeSesi=()=>{bitti=true;sentez.cancel();ol.querySelector('.okunan')?.classList.remove('okunan');dinle.textContent='Sesli dinle';};
  dinle.textContent='Durdur';sentez.cancel();
  const siradaki=()=>{
   if(bitti)return;
   ol.querySelector('.okunan')?.classList.remove('okunan');
   if(i>=satirlar.length){onizlemeSustur();return;}
   const li=ol.children[i],u=new SpeechSynthesisUtterance(okunus(satirlar[i++]));u.voice=v;u.lang=v.lang;
   li.classList.add('okunan');kutu.scrollTop+=li.getBoundingClientRect().top-kutu.getBoundingClientRect().top-kutu.clientHeight/3;
   u.onend=siradaki;u.onerror=()=>{if(!bitti)onizlemeSustur();};sentez.speak(u);
  };
  siradaki();
 };
 kap.append(bolum);
}
if(typeof window!=='undefined')window.addEventListener('pagehide',onizlemeSustur);
if(typeof module!=='undefined')module.exports={onizlemeTurleri,gormeDurumlari,okunus};
