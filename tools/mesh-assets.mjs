import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

// The sculpt generator emits ten bytes per sample. Separate each channel
// and store differences modulo 256 to expose repeated values to gzip.
export function pack(samples){
  if(!samples.length||samples.length%10)throw Error('Invalid sculpt');
  const planes=Buffer.alloc(samples.length);
  let i=0;
  for(let channel=0;channel<10;channel++){
    let previous=0;
    for(let j=channel;j<samples.length;j+=10){
      planes[i++]=samples[j]-previous;
      previous=samples[j];
    }
  }
  return gzipSync(planes,{level:9});
}

export function modelAssets(){
  const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
  const shells=runInNewContext(read('sculpts.js')+'\n;shells');
  const files={},assets=new Map();
  for(const [id,[x,y,z,step,base64]] of Object.entries(shells)){
    const raw=Buffer.from(base64,'base64');
    const bytes=pack(raw);
    const version=createHash('sha256').update(bytes).digest('hex').slice(0,16);
    const path='geometry/'+id+'-'+version+'.bin';
    assets.set(path,bytes);
    files[id]={path,origin:[x,y,z,step],length:raw.length};
  }
  assets.set('model-loader.js',read('model-loader.js').replace('const modelFiles=null;',
    'const modelFiles='+JSON.stringify(files)+';'));
  return assets;
}
