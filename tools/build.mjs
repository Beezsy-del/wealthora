import {mkdirSync,copyFileSync} from 'node:fs';
mkdirSync('dist',{recursive:true});
for(const name of ['index.html','style.css','boot.js','pricing.js','sculpts.js','gear.js','data.js','logos.js','handover.js','script.js']){
  copyFileSync(name,'dist/'+name);
}
