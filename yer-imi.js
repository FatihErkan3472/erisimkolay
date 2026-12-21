// ErişimKolay yer imi betiği. Kullanıcının kendi tarayıcısında açık olan sayfada axe-core'u çalıştırır
// ve sonucu ErişimKolay sayfasına aktarır. Sayfanın içeriği hiçbir sunucuya gönderilmez.
// Bu dosya başka sitelerin içinde çalışır: o sitenin değişkenlerine dokunmaz, arayüzünü kapalı Shadow DOM'da çizer.
(()=>{
 if(window.__erisimkolayYerImi){window.__erisimkolayYerImi();return;}
 const betik=document.currentScript;
 if(!betik||!betik.src){alert('ErişimKolay: Yer imi betiği başlatılamadı.');return;}
 const TABAN=new URL('.',betik.src).href;
 const KOKEN=new URL(TABAN).origin;
 // kurallar.js'teki kural listesiyle aynı olmalı (test/kurallar.test.cjs denetler).
 const KURALLAR=['document-title','html-has-lang','html-lang-valid','image-alt','button-name','link-name','label','color-contrast','empty-heading','heading-order','page-has-heading-one','select-name','input-image-alt','meta-viewport','frame-title','list','th-has-data-cells','td-headers-attr','listitem','bypass','role-img-alt','svg-img-alt','object-alt','aria-required-attr','aria-valid-attr-value','aria-roles','aria-hidden-focus','nested-interactive','aria-input-field-name','aria-toggle-field-name','scrollable-region-focusable','link-in-text-block','marquee','blink','meta-refresh','form-field-multiple-labels','area-alt','aria-allowed-attr','aria-command-name','aria-hidden-body','aria-meter-name','aria-progressbar-name','aria-prohibited-attr','aria-required-children','aria-required-parent','aria-tooltip-name','aria-valid-attr','definition-list','dlitem','duplicate-id-aria','frame-title-unique','input-button-name','no-autoplay-audio','summary-name','video-caption','autocomplete-valid','valid-lang','target-size','tabindex','skip-link'];

 // Arayüz: sayfanın stillerinden etkilenmeyen küçük bir panel.
 const kap=document.createElement('div');
 kap.setAttribute('data-erisimkolay-yer-imi','');
 const kok=kap.attachShadow({mode:'closed'});
 const stil=document.createElement('style');
 stil.textContent=`:host{all:initial}
 section{position:fixed;top:16px;right:16px;z-index:2147483647;width:min(360px,calc(100vw - 32px));box-sizing:border-box;background:#fff;color:#0f172a;border:2px solid #0d2d4d;border-radius:8px;padding:16px;font:15px/1.5 "Segoe UI",system-ui,-apple-system,sans-serif;box-shadow:0 8px 24px rgba(15,23,42,.25)}
 h2{margin:0 0 6px;font-size:17px;color:#0d2d4d}p{margin:0 0 10px}
 .dugmeler{display:flex;flex-wrap:wrap;gap:8px}
 button{font:inherit;font-weight:600;min-height:36px;padding:6px 12px;border-radius:6px;border:1px solid #0b57d0;background:#fff;color:#0b57d0;cursor:pointer}
 button.ana{background:#0b57d0;color:#fff}button:focus-visible{outline:3px solid #0b57d0;outline-offset:2px}
 .kapat{position:absolute;top:8px;right:8px;min-height:32px;min-width:32px;padding:0;border-color:#94a3b8;color:#334155}`;
 const panel=document.createElement('section');
 panel.setAttribute('role','dialog');panel.setAttribute('aria-label','ErişimKolay erişilebilirlik kontrolü');
 const baslik=document.createElement('h2');baslik.textContent='ErişimKolay';
 const durum=document.createElement('p');durum.setAttribute('role','status');
 const dugmeler=document.createElement('div');dugmeler.className='dugmeler';
 const kapat=document.createElement('button');kapat.type='button';kapat.className='kapat';kapat.textContent='×';kapat.setAttribute('aria-label','Paneli kapat');
 kapat.onclick=()=>{kap.remove();delete window.__erisimkolayYerImi;};
 panel.append(kapat,baslik,durum,dugmeler);kok.append(stil,panel);
 (document.body||document.documentElement).append(kap);
 window.__erisimkolayYerImi=()=>{if(!kap.isConnected)(document.body||document.documentElement).append(kap);kapat.focus();};
 const yaz=metin=>{durum.textContent=metin;};
 const dugme=(metin,is,ana)=>{const b=document.createElement('button');b.type='button';b.textContent=metin;if(ana)b.className='ana';b.onclick=is;dugmeler.append(b);return b;};
 yaz('Kontrol motoru yükleniyor…');

 let rapor=null;
 function indir(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(rapor,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='erisimkolay-rapor.json';kok.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  yaz('Rapor indirildi. ErişimKolay\'da "Rapor dosyasını aç" düğmesiyle yükleyebilirsin.');
 }
 function raporuAc(){
  const pencere=window.open(TABAN+'index.html#yer-imi','_blank');
  if(!pencere){yaz('Yeni sekme engellendi. Açılır pencerelere izin ver ya da raporu JSON olarak indir.');return;}
  let teslim=false;
  const dinle=e=>{
   if(e.source!==pencere||e.origin!==KOKEN||!e.data||e.data.tur!=='erisimkolay-hazir')return;
   teslim=true;removeEventListener('message',dinle);
   pencere.postMessage({tur:'erisimkolay-rapor',rapor},KOKEN);
   yaz('Ayrıntılı rapor ErişimKolay sekmesinde açıldı.');
  };
  addEventListener('message',dinle);
  yaz('ErişimKolay açılıyor…');
  setTimeout(()=>{if(!teslim){removeEventListener('message',dinle);yaz('Rapor yeni sekmeye aktarılamadı; bu sitenin güvenlik ayarları sekmeler arası iletişimi engelliyor olabilir. Raporu JSON olarak indirip ErişimKolay\'da "Rapor dosyasını aç" ile yükle.');}},15000);
 }
 function calistir(){
  yaz('Sayfa kontrol ediliyor…');
  window.axe.run(document,{runOnly:{type:'rule',values:KURALLAR},iframes:false}).then(r=>{
   const ozet=v=>({id:v.id,impact:v.impact,help:v.help,description:v.description,helpUrl:v.helpUrl,nodes:v.nodes.slice(0,100).map(n=>({target:n.target,html:n.html.slice(0,1800),failureSummary:n.failureSummary}))});
   // Adresin sorgu kısmı kimlik bilgisi içerebileceği için rapora yalnızca köken ve yol yazılır.
   rapor={url:location.origin+location.pathname,time:new Date().toISOString(),version:r.testEngine.version,kaynak:'yer-imi',rules:KURALLAR,
    violations:r.violations.map(ozet),incomplete:r.incomplete.map(ozet),passes:r.passes.map(p=>p.id),inapplicable:r.inapplicable.map(p=>p.id)};
   const oge=rapor.violations.reduce((s,v)=>s+v.nodes.length,0);
   yaz(rapor.violations.length?`${rapor.violations.length} sorun türü, ${oge} öğe bulundu.`:'Seçili kurallarda sorun bulunmadı. Klavye ve ekran okuyucuyla da dene.');
   dugme('Ayrıntılı raporu aç',raporuAc,true).focus();
   dugme('JSON indir',indir);
  },e=>yaz('Kontrol tamamlanamadı: '+(e&&e.message||e)));
 }
 const s=document.createElement('script');
 s.src=TABAN+'vendor/axe.min.js';
 s.onload=calistir;
 s.onerror=()=>yaz('Bu site, güvenlik ayarları (Content-Security-Policy) nedeniyle kontrol motorunun yüklenmesine izin vermiyor. Bu sayfayı ErişimKolay tam sürümüyle adres girerek tarayabilirsin.');
 (document.head||document.documentElement).append(s);
})();
