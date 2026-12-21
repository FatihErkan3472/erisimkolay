// Testler için: tarayıcı betiklerini (kurallar.js gibi) Node içinde yükler.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const kok=path.join(__dirname,'..');
const oku=f=>fs.readFileSync(path.join(kok,f),'utf8');
function kurallar(){
 return vm.runInContext(oku('kurallar.js')+';({explanations,ruleNames,bakanlikMap,bakanlikBK,bakanlikDurum,bakanlikText,etkilenenGruplar,etkilenenler,raporOzeti})',vm.createContext({}));
}
module.exports={kok,oku,kurallar};
