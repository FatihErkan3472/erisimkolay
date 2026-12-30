// Tam sürüm arşivini (erisimkolay-tam-surum.zip) depodaki dosyalardan üretir: npm run paket
// Bağımlılık yoktur. Yollar ileri eğik çizgiyle yazılır (macOS/Linux'ta da doğru açılır); tarih sabittir,
// böylece içerik değişmedikçe arşiv baytı baytına aynı kalır ve git'te gereksiz değişiklik görünmez.
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const kok=path.join(__dirname,'..');
const dosyalar=['BASLAT.cmd','baslat.sh','package.json','package-lock.json','server.cjs','scanner.cjs','klavye.cjs','okuma.cjs','sirketbul.cjs',
 'index.html','rehber.html','elle-kontrol.html','deney.html','toplu.html','kurallar.js','ortak.js','ornekler.js','tarayici-tarama.js','yer-imi.js','hareket.js','bekleme.js','onizleme.js','toplu.js',
 'stil.css','favicon.svg','og-gorsel.png','vendor/axe.min.js','vendor/AXE-LICENSE.txt',
 ...fs.readdirSync(path.join(kok,'fonts')).sort().map(f=>'fonts/'+f)];
const calistirilabilir=new Set(['baslat.sh']);

const crcTablo=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc32=b=>{let c=0xffffffff;for(const x of b)c=crcTablo[(c^x)&0xff]^(c>>>8);return (c^0xffffffff)>>>0;};
// 2026-01-01 00:00 (MS-DOS biçimi)
const dosSaat=0,dosTarih=((2026-1980)<<9)|(1<<5)|1;

const yerel=[],merkez=[];let konum=0;
for(const ad of dosyalar){
 let veri=fs.readFileSync(path.join(kok,ad));
 // Kabuk betiği CRLF ile çıkarılırsa macOS/Linux'ta çalışmaz; her zaman LF yazılır.
 if(ad.endsWith('.sh'))veri=Buffer.from(veri.toString('utf8').replace(/\r\n/g,'\n'));
 const sikisik=zlib.deflateRawSync(veri,{level:9});
 const [yontem,govde]=sikisik.length<veri.length?[8,sikisik]:[0,veri];
 const isim=Buffer.from('erisimkolay/'+ad,'utf8');
 const crc=crc32(veri);
 const l=Buffer.alloc(30);
 l.writeUInt32LE(0x04034b50,0);l.writeUInt16LE(20,4);l.writeUInt16LE(0x0800,6);l.writeUInt16LE(yontem,8);
 l.writeUInt16LE(dosSaat,10);l.writeUInt16LE(dosTarih,12);l.writeUInt32LE(crc,14);l.writeUInt32LE(govde.length,18);l.writeUInt32LE(veri.length,22);
 l.writeUInt16LE(isim.length,26);l.writeUInt16LE(0,28);
 const m=Buffer.alloc(46);
 m.writeUInt32LE(0x02014b50,0);m.writeUInt16LE((3<<8)|20,4);m.writeUInt16LE(20,6);m.writeUInt16LE(0x0800,8);m.writeUInt16LE(yontem,10);
 m.writeUInt16LE(dosSaat,12);m.writeUInt16LE(dosTarih,14);m.writeUInt32LE(crc,16);m.writeUInt32LE(govde.length,20);m.writeUInt32LE(veri.length,24);
 m.writeUInt16LE(isim.length,28);m.writeUInt16LE(0,30);m.writeUInt16LE(0,32);m.writeUInt16LE(0,34);m.writeUInt16LE(0,36);
 m.writeUInt32LE(((calistirilabilir.has(ad)?0o100755:0o100644)<<16)>>>0,38);m.writeUInt32LE(konum,42);
 yerel.push(l,isim,govde);merkez.push(m,isim);
 konum+=l.length+isim.length+govde.length;
}
const merkezBoyut=merkez.reduce((t,b)=>t+b.length,0);
const son=Buffer.alloc(22);
son.writeUInt32LE(0x06054b50,0);son.writeUInt16LE(dosyalar.length,8);son.writeUInt16LE(dosyalar.length,10);
son.writeUInt32LE(merkezBoyut,12);son.writeUInt32LE(konum,16);
const hedef=path.join(kok,'erisimkolay-tam-surum.zip');
fs.writeFileSync(hedef,Buffer.concat([...yerel,...merkez,son]));
console.log(`${path.basename(hedef)}: ${dosyalar.length} dosya, ${(fs.statSync(hedef).size/1024).toFixed(0)} KB`);
