// Assemble unchanged, full-resolution meshes off the animation thread.
importScripts('data.js','gear.js');
const loadedModels=new Map();
onmessage=({data:{key,variant,parts,flat}})=>{
  for(const [id,samples] of parts)loadedModels.set(id,samples);
  if(flat){
    const pose=variant?formPose(key,variant):gearScenes[key].poses[0];
    const image=flatPreview(key,variant,...pose).transferToImageBitmap();
    postMessage({image},[image]);
    return;
  }
  const {vertices,indices}=accessoryMesh(key,variant);
  postMessage({vertices,indices},[vertices.buffer,indices.buffer]);
};
