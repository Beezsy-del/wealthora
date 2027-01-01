// Output only anonymous features, a pseudonymous split ID and a rupee target.
// Limit to public OLX India asks. No imported sales, user notes or seller text.
import {createHash} from 'node:crypto';
import {openStore} from './store.mjs';
import {current} from './market.mjs';
import pricing from '../pricing.js';

export function trainingRows(items,now=Date.now()){
  const seen=new Set(),rows=[];
  for(const r of items.toSorted((a,b)=>b.checked-a.checked)){
    const id=r.url?.match(/^https:\/\/www\.olx\.in\/item\/[\w-]+-iid-(\d+)$/)?.[1];
    if(!id||seen.has(id)||r.source!=='OLX India'||r.type!=='ask'||r.unit!=='unit'||!Number.isSafeInteger(r.low)||
       !(r.low>0&&r.low<1000000)||r.high!==r.low||!(now-r.checked>=0&&now-r.checked<48*3600000))continue;
    if(r.kind==='other'){
      if(!Object.hasOwn(pricing.otherNames,r.tech)||r.brand)continue;
      try{if(pricing.otherSpec(r.tech,r.spec)!==r.spec)continue}catch{continue}
    }else if(!Object.hasOwn(pricing.categories,r.kind)||
      !Object.hasOwn(pricing.categories[r.kind].models,r.brand)||
      !Object.hasOwn(pricing.categories[r.kind].models[r.brand],r.model)||
      (r.kind==='phone'&&![128,256].includes(r.storage)))continue;
    seen.add(id);
    rows.push({id:createHash('sha256').update(id).digest('hex').slice(0,24),kind:r.kind,
      brand:r.brand||'',model:r.tech||r.model,spec:r.spec||String(r.storage||''),inr:r.low,checked:r.checked});
  }
  return rows;
}
if(import.meta.main){
  const db=openStore();
  const local=current(db);
  db.close();
  const live=await fetch('https://wealthora-ten.vercel.app/api/market',{redirect:'error',signal:AbortSignal.timeout(30000)});
  if(!live.ok||live.headers.get('x-market-source')!=='supabase')throw Error('Expected live Supabase observations');
  const data=trainingRows([...local,...await live.json()]);
  if(data.length<100)throw Error('Insufficient listings');
  console.log(JSON.stringify(data));
}
