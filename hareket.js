// ErişimKolay arayüz hareketleri (bağımlılıksız). <head> içinde yüklenir: sınıf ilk boyamadan önce eklenir.
// JavaScript kapalıysa "js-hareket" sınıfı hiç eklenmez ve tüm içerik olduğu gibi görünür.
(()=>{
 document.documentElement.classList.add('js-hareket');
 const azalt=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Sayıları 0'dan hedefe sayar (ör. puan halkasındaki %NN). Hareketi azalt kipinde son değer hemen yazılır.
 window.erisimHareket={
  say(kok){
   kok.querySelectorAll('[data-say]').forEach(el=>{
    const hedef=Number(el.dataset.say),onek=el.dataset.onek||'';
    if(!Number.isFinite(hedef)||azalt()||hedef===0){el.textContent=onek+(Number.isFinite(hedef)?hedef:el.dataset.say);return;}
    const sure=700,bas=performance.now();
    const adim=an=>{const t=Math.min(1,(an-bas)/sure),e=1-Math.pow(1-t,3);el.textContent=onek+Math.round(hedef*e);if(t<1)requestAnimationFrame(adim);};
    el.textContent=onek+'0';requestAnimationFrame(adim);
   });
  }
 };
 const hazir=()=>{
  // Üst menü: sayfa kaydırılınca arka planı ve gölgesi belirginleşir.
  const baslik=document.querySelector('.site-header');
  if(baslik){const guncelle=()=>baslik.classList.toggle('kaydirildi',scrollY>8);addEventListener('scroll',guncelle,{passive:true});guncelle();}
  // Bölümler görüş alanına girince belirir.
  const ogeler=document.querySelectorAll('[data-belir]');
  if(azalt()||!('IntersectionObserver' in window)){ogeler.forEach(e=>e.classList.add('gorundu'));return;}
  const izleyici=new IntersectionObserver(girdiler=>girdiler.forEach(g=>{if(g.isIntersecting){g.target.classList.add('gorundu');izleyici.unobserve(g.target);}}),{rootMargin:'0px 0px -6% 0px',threshold:0});
  ogeler.forEach(e=>izleyici.observe(e));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hazir);else hazir();
})();
