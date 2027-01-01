import {fileURLToPath} from 'node:url';
import {env,pipeline} from '@huggingface/transformers';
env.allowRemoteModels=false;
env.localModelPath=fileURLToPath(new URL('../models/',import.meta.url));
export async function encoder(name){
  const embed=await pipeline('feature-extraction',name,{dtype:'q8',local_files_only:true});
  return async texts=>(await embed(texts,{pooling:name.startsWith('bge')?'cls':'mean',normalize:true})).tolist();
}
export function predict(vector,weights){
  const scores=weights.map(w=>Math.exp(w.reduce((sum,x,i)=>sum+x*vector[i],0)));
  const sum=scores.reduce((a,b)=>a+b);
  return scores.map(s=>s/sum);
}

let shared;
export function loadEncoder(){
  shared??=encoder('bge-small-en-v1.5').catch(error=>{shared=null;throw error});
  return shared;
}
