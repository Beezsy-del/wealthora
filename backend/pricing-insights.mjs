import pricing from '../pricing.js';
import model from './asking-model.json' with {type:'json'};

// Ask prices and buyback ceilings are separate markets. The model is a
// cross-check only. Never change the quote or infer the condition of an ad.
export function insights(input,{asks=[]},now=Date.now()){
  const day=86400000;
  const live=asks.filter(a=>a.checked<=now&&now-a.checked<2*day).sort((a,b)=>a.low-b.low);
  const count=live.length;
  if(count<3)return {count,confidence:'limited'};
  const low=live[Math.floor(count/4)].low,high=live[count-1-Math.floor(count/4)].low;
  const updated=Math.max(...live.map(r=>r.checked));
  const confidence=count>=5 && high<=1.6*low && now-updated<day?'moderate':'limited';
  const other=input.kind==='other';
  const spec=input.kind==='phone'?String(live[0].storage||''):other?input.spec:'';
  const estimate=model.estimates.find(p=>p.kind===input.kind && p.brand===(other?'':input.brand)
    && p.model===(other?pricing.otherKey(input.model):input.model) && p.spec===spec);
  const supported=estimate && now>=model.checked && now-model.checked<30*day &&
    live.every(a=>String(a.spec||a.storage||'')===spec) && count>=5;
  return {count,confidence,low,high,updated,storage:input.kind==='phone'?spec:undefined,
    prediction:supported?{inr:estimate.inr,count:estimate.count,checked:model.checked}:undefined};
}
