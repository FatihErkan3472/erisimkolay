// ErişimKolay bekleme ekranı: tarama sürerken lazer sahnesini, aşamaları ve geçen süreyi yönetir (bağımlılıksız).
// İşaretlemesi index.html içindeki #bekle öğesidir. Tam sürümde site görüntüsü, sorun kutuları ve aşama
// sunucudan canlı gelir (durumAl); web sürümünde yalnızca taslak sahne görünür.
const bekleme=(()=>{
 const al=id=>document.getElementById(id);
 const kutu=al('bekle'),sure=al('bekle-sure'),durdur=al('bekle-durdur'),goruntu=al('bekle-goruntu'),kutular=al('bekle-kutular'),bulunan=al('bekle-bulunan');
 const asamalar=[...document.querySelectorAll('.asamalar li')];
 const SORGU_ARALIGI=600;
 let tur=0,sayac=null;
 function asamaGoster(ad){
  const sira=asamalar.findIndex(li=>li.dataset.asama===ad);if(sira<0)return;
  asamalar.forEach((li,i)=>{li.classList.toggle('bitti',i<sira);if(i===sira)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});
 }
 const yuzde=x=>Math.min(100,Math.max(0,Number(x)||0))+'%';
 function uygula(d){
  asamaGoster(d.asama);
  if(typeof d.goruntu==='string'&&d.goruntu.startsWith('data:image/')){goruntu.src=d.goruntu;goruntu.hidden=false;}
  if(Array.isArray(d.kutular)&&!kutular.childElementCount)d.kutular.forEach((k,i)=>{
   const s=document.createElement('span');s.style.cssText=`left:${yuzde(k.x)};top:${yuzde(k.y)};width:${yuzde(k.g)};height:${yuzde(k.b)};animation-delay:${Math.min(i*90,1800)}ms`;kutular.append(s);
  });
  if(d.sayi>0){bulunan.querySelector('strong').textContent=String(Number(d.sayi));bulunan.hidden=false;}
 }
 // 5 saniyeyi geçen hareket durdurulabilmeli (WCAG 2.2.2). Tercih, sayfa açık kaldıkça sonraki taramalarda da geçerli.
 durdur.onclick=()=>{const durgun=al('scan-section').classList.toggle('durgun');durdur.textContent=durgun?'Animasyonu oynat':'Animasyonu durdur';};
 return {
  // durumAl(no): sunucudaki canlı durumu döndürür; no, elimizdeki görüntünün numarasıdır (aynı görüntü yeniden inmesin).
  basla(adres,durumAl){
   const bu=++tur,kisa=String(adres).trim().replace(/^https?:\/\//i,'');
   al('bekle-adres').textContent=kisa;
   goruntu.hidden=true;goruntu.removeAttribute('src');kutular.replaceChildren();bulunan.hidden=true;
   asamaGoster(durumAl?'yukleniyor':'kurallar');
   const bas=Date.now();sure.textContent='0';clearInterval(sayac);
   sayac=setInterval(()=>{sure.textContent=String(Math.floor((Date.now()-bas)/1000));},500);
   kutu.hidden=false;
   if(durumAl)(async()=>{
    for(let no=0;bu===tur;){
     try{const d=await durumAl(no);if(bu!==tur)return;uygula(d);no=d.no||no;}catch{}
     await new Promise(r=>setTimeout(r,SORGU_ARALIGI));
    }
   })();
  },
  // Ekranı kapatır; klavye odağı içerideyse true döner ki çağıran odağı sonuç başlığına taşısın.
  bitir(){tur++;clearInterval(sayac);const odakta=kutu.contains(document.activeElement);kutu.hidden=true;return odakta;}
 };
})();
