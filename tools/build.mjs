import {modelAssets} from './mesh-assets.mjs';
import {mkdirSync,copyFileSync,writeFileSync} from 'node:fs';
mkdirSync('dist',{recursive:true});
for(const name of ['index.html','style.css','boot.js','pricing.js','sculpts.js','mesh-worker.js','gear.js','data.js','logos.js','pickup.js','handover.js','script.js']){
  copyFileSync(name,'dist/'+name);
}
mkdirSync('dist/geometry',{recursive:true});
for(const [path,data] of modelAssets())writeFileSync('dist/'+path,data);
