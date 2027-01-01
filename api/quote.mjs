import {buybackHistory} from '../backend/buyback-history.mjs';
import {insights} from '../backend/pricing-insights.mjs';
import {hostedStore,allow} from '../backend/hosted.mjs';
import {retrieve} from '../backend/market.mjs';
import pricing from '../pricing.js';
import model from '../backend/curves.json' with {type:'json'};

import head from '../backend/damage.json' with {type:'json'};

async function classify(notes){
  const {loadEncoder,predict}=await import('../backend/encoder.mjs');
  const embed=await loadEncoder();
  const [x]=await embed([notes]);
  const scores=predict([...x,1],head.weights);
  const best=Math.max(...scores);
  if(scores[head.labels.indexOf("unsafe")]>=.30) return "unsafe";
  return best<.55 ? 'unknown' : head.labels[scores.indexOf(best)];
}
export async function evaluate(input,lookup,interpret=classify){
  if(!input || typeof input.kind!=='string' || !Object.hasOwn(pricing.categories,input.kind) ||
    !Number.isFinite(input.age) || input.age<0 || input.age>15 ||
    !['Working','Damaged','Battery risk'].includes(input.condition) ||
    !['brand','model','notes'].every(k=>typeof input[k]==='string' && input[k].length<=(k==='notes'?240:60)) ||
    !input.brand.trim() || !input.model.trim()) throw new TypeError('Invalid device');
  const canonical=(dict,value)=>Object.keys(dict).find(k=>k.toLowerCase()===value.trim().toLowerCase())??value.trim();
  const catalog=pricing.categories[input.kind].models;
  const brand=canonical(catalog,input.brand);
  input={...input,brand,model:canonical(Object.hasOwn(catalog,brand)?catalog[brand]:{},input.model),notes:input.notes.trim()};
  if(input.kind==='other')input.spec=pricing.otherSpec(pricing.otherKey(input.model),input.spec);
  if(pricing.hazard(input)) return {risk:true};

  let grade=pricing.gradeNotes(input.notes);
  let method='rules';
  if(input.notes.trim() && grade!=='clean'){
    try{
      const detected=await interpret(input.notes);
      if(detected==='unsafe' || grade==='unknown' || detected===grade){grade=detected;method=head.name;}
    }catch{ method="backup rules (model unavailable)"; }
  }
  if(grade==='unsafe'||(input.kind==='power' && grade==='major')) return {risk:true};
  const context=await lookup?.(input)??{};
  return {buybackHistory:buybackHistory(input),insights:insights(input,context),board:context.board,comparison:context.comparison,askCount:context.askCount,benchmark:context.benchmark,scrap:context.scrap,sources:context.sources??[],...pricing.quote(input,{...context,curves:model.curves,grade}),method,
    matches:context.count??0,updated:context.updated??[]};
}
export default async function handler(req,res){
  if(!allow(req,res,'POST'))return;
  try{res.status(200).json(await evaluate(req.body,async input=>retrieve(await hostedStore(res),input)));}
  catch(error){res.status(error instanceof TypeError?400:503).end();}
}
