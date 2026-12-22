// ErişimKolay bekleme ekranı: tarama sürerken sahneyi, geçen süreyi ve mini soruyu yönetir (bağımlılıksız).
// kurallar.js (explanations, ruleNames) sonrasında yüklenir; işaretlemesi index.html içindeki #bekle öğesidir.
const bekleme=(()=>{
 const al=id=>document.getElementById(id);
 const kutu=al('bekle'),sure=al('bekle-sure'),durdur=al('bekle-durdur'),konu=al('soru-konu'),secenekler=al('soru-secenekler'),sonuc=al('soru-sonuc'),sonraki=al('soru-sonraki');
 // Sorular kural listesindeki gerçek hatalı/doğru örneklerdir. Uzun, yorum satırıyla cevabı söyleyen ve
 // ileri düzey ARIA örnekleri dışarıda kalır.
 const havuz=Object.keys(explanations).filter(id=>{
  const [,,,hatali,dogru]=explanations[id];
  return hatali&&dogru&&!id.startsWith('aria-')&&!/<!--/.test(hatali+dogru)&&Math.max(hatali.length,dogru.length)<=130;
 });
 let sira=[],sayac=null;
 function soruSor(){
  if(!sira.length){sira=[...havuz];for(let i=sira.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[sira[i],sira[j]]=[sira[j],sira[i]];}}
  const id=sira.pop(),[,neden,,hatali,dogru]=explanations[id];
  konu.textContent=ruleNames[id]||id;sonuc.textContent='';sonuc.className='';sonraki.hidden=true;secenekler.replaceChildren();
  const liste=[{kod:hatali,iyi:false},{kod:dogru,iyi:true}];if(Math.random()<0.5)liste.reverse();
  const dugmeler=liste.map(({kod,iyi},i)=>{
   const b=document.createElement('button');b.type='button';b.className='soru-secenek';b.dataset.iyi=iyi;
   const harf=document.createElement('span');harf.className='soru-harf';harf.textContent='AB'[i];
   const c=document.createElement('code');c.textContent=kod;b.append(harf,c);secenekler.append(b);return b;
  });
  dugmeler.forEach(b=>b.onclick=()=>{
   if(b.getAttribute('aria-disabled'))return;
   // "disabled" yerine aria-disabled: klavye odağı basılan düğmede kalsın.
   dugmeler.forEach(d=>{const iyi=d.dataset.iyi==='true';d.setAttribute('aria-disabled','true');d.classList.add(iyi?'dogru':'yanlis');d.querySelector('.soru-harf').textContent=iyi?'Doğru kod':'Hatalı kod';});
   const bildi=b.dataset.iyi==='true';
   sonuc.className=bildi?'bildi':'';sonuc.textContent=(bildi?'Doğru! ':'Olmadı, doğrusu diğeri. ')+neden;sonraki.hidden=false;
  });
 }
 sonraki.onclick=()=>{soruSor();secenekler.firstElementChild.focus();};
 // 5 saniyeyi geçen hareket durdurulabilmeli (WCAG 2.2.2). Tercih, sayfa açık kaldıkça sonraki taramalarda da geçerli.
 durdur.onclick=()=>{const durgun=al('scan-section').classList.toggle('durgun');durdur.textContent=durgun?'Animasyonu oynat':'Animasyonu durdur';};
 return {
  basla(adres){
   const kisa=String(adres).trim().replace(/^https?:\/\//i,'');
   al('bekle-adres').textContent=kisa.length>38?kisa.slice(0,37)+'…':kisa;
   const bas=Date.now();sure.textContent='0';clearInterval(sayac);
   sayac=setInterval(()=>{sure.textContent=String(Math.floor((Date.now()-bas)/1000));},500);
   soruSor();kutu.hidden=false;
  },
  // Ekranı kapatır; klavye odağı içerideyse true döner ki çağıran odağı sonuç başlığına taşısın.
  bitir(){clearInterval(sayac);const odakta=kutu.contains(document.activeElement);kutu.hidden=true;return odakta;}
 };
})();
