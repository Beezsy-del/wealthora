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

// Home meshes live on the GPU. Retain only a bounded set of prepared
// variants in CPU memory, with the selected category first in line.
const meshCache=new Map(),sentParts=new Set();
const meshLimit=(navigator.deviceMemory<=4?24:48)*1024*1024;
let meshBytes=0,meshWorker=null,workerFailed=false;
const meshQueue=[];
let building=null;
const meshId=(key,variant)=>key+'/'+(variant||'');
function takeMesh(key,variant=''){
  const id=meshId(key,variant);
  const hit=meshCache.get(id);
  if(!hit)return accessoryMesh(key,variant);
  meshCache.delete(id);
  if(variant)meshCache.set(id,hit); // Keep recent brands for return visits.
  else meshBytes-=hit.vertices.byteLength+hit.indices.byteLength;
  return hit;
}
function stopWorker(){
  clearTimeout(building?.timeout);
  workerFailed=true;
  meshWorker?.terminate();
  meshWorker=null;
  building?.resolve();
  building=null;
  for(const job of meshQueue.splice(0))job.resolve();
}
function pumpMeshes(){
  if(building||!meshQueue.length||workerFailed)return;
  try{
    if(!meshWorker){
      meshWorker=new Worker('mesh-worker.js');
      meshWorker.onerror=stopWorker;
      meshWorker.onmessageerror=stopWorker;
      meshWorker.onmessage=({data})=>{
        const job=building;
        if(!job)return;
        clearTimeout(job.timeout);
        building=null;
        if(data.image){
          const image=document.createElement('canvas');
          image.width=data.image.width;
          image.height=data.image.height;
          image.getContext('2d').drawImage(data.image,0,0);
          data.image.close();
          const variants=[...homeImages.keys()].filter(k=>k.includes('/'));
          if(job.variant&&variants.length>=10)homeImages.delete(variants[0]);
          homeImages.set(job.variant?meshId(job.key,job.variant):job.key,image);
          job.resolve();
          pumpMeshes();
          return;
        }
        meshBytes+=data.vertices.byteLength+data.indices.byteLength;
        meshCache.set(job.id,data);
        while(meshBytes>meshLimit){
          const [old,mesh]=meshCache.entries().next().value;
          meshBytes-=mesh.vertices.byteLength+mesh.indices.byteLength;
          meshCache.delete(old);
        }
        job.resolve();
        pumpMeshes();
      };
    }
    building=meshQueue.shift();
    const {key,variant,flat}=building;
    const parts=[];
    for(const id of modelParts(key,variant)){
      if(sentParts.has(id))continue;
      parts.push([id,loadedModels.get(id)]);
      sentParts.add(id);
    }
    building.timeout=setTimeout(stopWorker,8000);
    meshWorker.postMessage({key,variant,parts,flat});
  }catch{stopWorker()}
}
function queueMesh(key,variant='',urgent=false,flat=false){
  const id=(flat?'flat:':'')+meshId(key,variant);
  if(workerFailed||!globalThis.Worker||location.protocol==='file:'||key==='phone'||meshCache.has(id)||!modelReady(key,variant))return;
  if(building?.id===id)return building.ready;
  const index=meshQueue.findIndex(job=>job.id===id);
  if(index!==-1){
    const job=meshQueue[index];
    if(urgent)meshQueue.unshift(...meshQueue.splice(index,1));
    return job.ready;
  }
  const job={id,key,variant,flat};
  job.ready=new Promise(resolve=>{job.resolve=resolve});
  if(urgent)meshQueue.unshift(job);else meshQueue.push(job);
  pumpMeshes();
  return job.ready;
}
