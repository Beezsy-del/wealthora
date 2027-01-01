// The build inserts content-addressed URLs here. Opening index.html
// directly uses the original local script without fetching binary files.
const modelFiles=null;
const loadedModels=new Map();
const modelRequests=new Map();
let originalModels;

function modelParts(key,variant=''){
  if(key==='mouse')return variant==='magicMouse'?[]:[variant==='master'?'master':'mouse'];
  if(key==='earbuds')return [variant==='buds'||variant==='budsPro'?'galaxy':'pod','lid','cradle'];
  if(key==='other'&&variant==='controller')return ['pad'];
  return [];
}
function modelReady(key,variant){
  return modelParts(key,variant).every(id=>loadedModels.has(id));
}
function unpackModel(planes){
  if(!planes.length||planes.length%10)throw Error('Invalid model data');
  const samples=new Uint8Array(planes.length);
  let i=0;
  for(let channel=0;channel<10;channel++){
    let value=0;
    for(let j=channel;j<samples.length;j+=10){
      value+=planes[i++];
      samples[j]=value;
    }
  }
  return samples;
}
function loadOriginalModels(){
  return originalModels??=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='sculpts.js';
    script.onload=()=>{
      for(const [id,data] of Object.entries(shells))loadedModels.set(id,data);
      resolve();
    };
    script.onerror=()=>{originalModels=null;script.remove();reject(Error('Model file unavailable'))};
    document.head.append(script);
  });
}
async function fetchPart(id,priority){
  const {path,length,origin}=modelFiles[id];
  const response=await fetch(path,{priority,signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Missing model '+id);
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
  const planes=new Uint8Array(await new Response(stream).arrayBuffer());
  if(planes.length!==length)throw Error('Incomplete model '+id);
  loadedModels.set(id,[...origin,unpackModel(planes)]);
}
async function loadParts(key,variant='',priority='high'){
  if(modelReady(key,variant))return;
  if(!modelFiles || !globalThis.DecompressionStream || !AbortSignal.timeout)return loadOriginalModels();
  await Promise.all(modelParts(key,variant).map(id=>{
    if(loadedModels.has(id))return;
    if(!modelRequests.has(id)){
      modelRequests.set(id,fetchPart(id,priority).finally(()=>modelRequests.delete(id)));
    }
    return modelRequests.get(id);
  }));
}
