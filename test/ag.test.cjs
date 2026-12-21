const test=require('node:test');
const assert=require('node:assert/strict');
const {parseTarget,publicIPv4,publicIPv6}=require('../scanner.cjs');

test('adres ayrıştırma',()=>{
 assert.equal(parseTarget('youtube.com').href,'https://youtube.com/');
 assert.equal(parseTarget(' https://example.com/a#b ').href,'https://example.com/a');
 for(const kotu of ['ftp://example.com','http://user:pw@example.com','http://example.com:8080','localhost','http://x.localhost','http://yazici.local','']){
  assert.throws(()=>parseTarget(kotu),kotu);
 }
});

test('yalnızca genel IPv4 adresleri',()=>{
 for(const a of ['8.8.8.8','93.184.216.34','1.1.1.1'])assert.ok(publicIPv4(a),a);
 for(const a of ['127.0.0.1','10.1.2.3','192.168.1.1','172.16.0.1','169.254.169.254','100.64.0.1','0.0.0.0','224.0.0.1','198.51.100.7','::1'])assert.ok(!publicIPv4(a),a);
});

test('yalnızca genel IPv6 adresleri',()=>{
 for(const a of ['2606:4700:4700::1111','2a00:1450:4001:80e::200e','2620:fe::fe'])assert.ok(publicIPv6(a),a);
 for(const a of ['::1','::','fe80::1','fc00::1','fd12:3456::1','::ffff:127.0.0.1','::ffff:10.0.0.1','64:ff9b::a00:1','2001:db8::1','2002:c0a8:101::1','2001:0:4136:e378::1','ff02::1','3fff::1','10.0.0.1'])assert.ok(!publicIPv6(a),a);
});

test('sınırlı tarama yalnızca gerçek eksik yüklemede',()=>{
 const {taramaSinirliMi}=require('../scanner.cjs');
 assert.equal(taramaSinirliMi({blocked:0,loadTimedOut:false,textLength:4195}),false);
 assert.equal(taramaSinirliMi({blocked:2,loadTimedOut:false,textLength:4195}),true);
 assert.equal(taramaSinirliMi({blocked:0,loadTimedOut:true,textLength:4195}),true);
 assert.equal(taramaSinirliMi({blocked:0,loadTimedOut:false,textLength:10}),true);
});

test('çözülemeyen adres Türkçe hata verir',async()=>{
 const {scan}=require('../scanner.cjs');
 await assert.rejects(scan('bu-alan-adi-yok-erisimkolay.invalid'),/Adres bulunamadı veya internet bağlantısı yok/);
});

test('site içi bağlantılar seçilir',()=>{
 const {baglantiSec}=require('../scanner.cjs');
 const t='https://tripyon.com/';
 const h=['https://tripyon.com/','https://tripyon.com/#ust','https://tripyon.com/turlar','https://tripyon.com/turlar#a','https://tripyon.com/turlar?sayfa=2',
  'https://baska.com/x','mailto:a@b.c','tel:123','https://tripyon.com/brosur.PDF','https://tripyon.com/hakkimizda','http://tripyon.com/iletisim',
  'https://tripyon.com/blog','https://tripyon.com/sss','https://tripyon.com/fazla','javascript:void(0)'];
 assert.deepEqual(baglantiSec(h,t),['https://tripyon.com/turlar','https://tripyon.com/turlar?sayfa=2','https://tripyon.com/hakkimizda','https://tripyon.com/blog','https://tripyon.com/sss']);
 assert.deepEqual(baglantiSec(['::bozuk::'],t),[]);
 assert.equal(baglantiSec(Array.from({length:50},(_,i)=>t+'s'+i),t).length,5);
});

test('yönlendirmeli sitede göreli bağlantılar son adrese göre çözülür',()=>{
 const {siteBaglantilari}=require('../scanner.cjs');
 assert.deepEqual(siteBaglantilari(['/','/turlar','hakkimizda','https://www.site.com/blog','https://site.com/eski'],'https://www.site.com/tr/','https://site.com/'),
  ['https://www.site.com/turlar','https://www.site.com/tr/hakkimizda','https://www.site.com/blog']);
});

test('bağlantı hataları Türkçe gösterilir',()=>{
 const {agHatasi}=require('../scanner.cjs');
 const h=(code,msg)=>agHatasi(Object.assign(Error(msg),{code})).message;
 assert.match(h('ENETUNREACH','connect ENETUNREACH 1.2.3.4:443'),/Siteye bağlanılamadı/);
 assert.match(h('ECONNREFUSED','connect ECONNREFUSED'),/Siteye bağlanılamadı/);
 assert.match(h('CERT_HAS_EXPIRED','certificate has expired'),/sertifika/);
 assert.equal(h(undefined,'Sayfa boyut sınırını aştı.'),'Sayfa boyut sınırını aştı.');
});
