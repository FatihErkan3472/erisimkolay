// ErişimKolay arayüz hareketleri (bağımlılıksız). <head> içinde yüklenir: sınıf ilk boyamadan önce eklenir.
// JavaScript kapalıysa "js-hareket" sınıfı hiç eklenmez ve tüm içerik olduğu gibi görünür.
(()=>{
 document.documentElement.classList.add('js-hareket');
 const hazir=()=>{
  // Üst menü: sayfa kaydırılınca arka planı ve gölgesi belirginleşir.
  const baslik=document.querySelector('.site-header');
  if(baslik){const guncelle=()=>baslik.classList.toggle('kaydirildi',scrollY>8);addEventListener('scroll',guncelle,{passive:true});guncelle();}
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hazir);else hazir();
})();
