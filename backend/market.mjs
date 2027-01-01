import {phoneCapacity} from './pricing-insights.mjs';
import pricing from '../pricing.js';
import {lookup} from './store.mjs';
import {loadEncoder} from './encoder.mjs';
const day=86400000;
const normalize=s=>s.toLowerCase().replace(/[\s-]/g,'');
const matches=(row,input)=>row.kind===input.kind && normalize(row.brand)===normalize(input.brand) &&
  normalize(row.model)===normalize(input.model);

export async function indexPage(db,feed,records,checked=Date.now()){
  if(!records.length) throw Error('No matching prices');
  const items=records.map(r=>{
    if(!(r.low>0 && r.high>=r.low && r.high<1000000) || !['unit','g','kg'].includes(r.unit))
      throw Error('Unexpected rate');
    return {source:feed.source,url:feed.url,...r};
  });
  const embed=await loadEncoder();
  const vectors=await embed(items.map(r=>[r.kind,r.label,r.type,r.unit].join(' ')));
  db.exec('BEGIN IMMEDIATE');
  try{
    db.prepare('delete from price_index where feed=?').run(feed.url);
    items.forEach((r,i)=>{
      const key=[r.kind,r.label,r.url].join('|');
      const args=[feed.url,key,checked,JSON.stringify(r)];
      db.prepare('insert or replace into price_index values(?,?,?,?,?)').run(...args,new Float32Array(vectors[i]));
      db.prepare('insert or ignore into price_history values(?,?,?,?)').run(...args);
    });
    db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
}
export function current(db,now=Date.now()){
  const seen=new Set();
  return db.prepare('select * from price_index where checked between ? and ? order by checked desc').all(now-7*day,now).flatMap(row=>{
    const item=JSON.parse(row.payload);
    const ttl=['ask','metal','component','openbox'].includes(item.type)?2:7;
    if(now-row.checked>ttl*day || row.embedding.byteLength!==384*4) return [];
    if(item.validUntil&&!(Date.parse(item.validUntil+'T23:59:59+05:30')>=now))return [];
    if(item.published){
      // Indian rate sheets use local calendar dates with no time of day.
      const elapsed=now-Date.parse(item.published+'T00:00:00+05:30');
      if(!Number.isFinite(elapsed)||elapsed<0||elapsed>7*day) return [];
    }
    // The same listing can appear in several OLX feeds and under different slugs.
    if(item.type==='ask'){
      const key=item.url.match(/-iid-(\d+)$/)?.[1]||item.url;
      if(seen.has(key))return [];
      seen.add(key);
    }
    return [{...item,checked:row.checked,vector:new Float32Array(Uint8Array.from(row.embedding).buffer)}];
  });
}
// Comparable rows must agree on product, specification and unit before ranking.
async function otherMarket(context,candidates,input){
  const tech=pricing.otherKey(input.model);
  if(!tech)return {...context,sources:[]};
  const spec=pricing.otherSpec(tech,input.spec);
  const group=pricing.otherOptions[tech]?.values[spec] || ({
    dongle:'USB Wi-Fi adapters',controller:'Gamepads',router:'Wi-Fi routers',
    microphone:'USB microphones',webcam:'Webcams'
  })[tech];
  const eligible=candidates.filter(r=>r.kind==='other' && (
    ((r.tech||pricing.otherKey(r.label))===tech && r.unit==='unit' && (r.type==='scrap'||(r.type==='ask' && r.spec===spec))) ||
    (tech==='card' && r.type==='scrap' && r.unit==='kg' && r.label==='E-waste without accessories')
  ));
  // A missing encoder must not discard already verified exact matches.
  const rows=eligible.length?await rank(eligible,input.model+' '+group+' India')
    .catch(()=>eligible.map(({vector,...item})=>item)):[];
  const directItems=rows.filter(r=>r.type==='scrap'&&r.unit==='unit');
  const direct=directItems.find(r=>r.source==='ReTech India')||directItems[0];
  const bulk=rows.find(r=>r.type==='scrap' && r.unit==='kg');
  // One microSD card weighs about 0.25 g. Preserve the original bulk evidence.
  const scrap=direct || (bulk?{...bulk,proxy:true,unit:'unit',low:bulk.low*.00025,high:bulk.high*.00025,
    weightGrams:.25,rateKg:bulk.low,weightUrl:'https://www.samsung.com/ca/memory-storage/memory-card/memory-card-pro-endurance-64gb-mb-mj64ka-am/'}:null);
  const asks=rows.filter(r=>r.type==='ask').sort((a,b)=>a.low-b.low);
  const count=asks.length,mid=Math.floor(count/2);
  const benchmark=count>=3?{type:'ask',source:[...new Set(asks.map(a=>a.source))].join(' + '),label:group,count,
    low:(asks[mid].low+asks[count-1-mid].low)/2}:null;
  return {...context,asks,benchmark,scrap,comparison:group,askCount:count,
    sources:[...directItems,bulk,...asks].filter(Boolean)};
}

export async function retrieve(db,input){
  const context=lookup(db,input);
  const candidates=current(db);
  if(input.kind==="other"){
    context.board=pricing.boardReference(input,candidates);
    return otherMarket(context,candidates,input);
  }
  // A metal grade is an exact match. Embedding similarity must not pick its price.
  const materials=candidates.filter(r=>r.type==='metal'&&(r.kind==='*'||r.kind.split(',').includes(input.kind)))
    .map(({vector,...item})=>item);
  context.board=pricing.boardReference(input,[...materials,...candidates.filter(r=>r.type==='component')]);
  if(!candidates.length) return context;
  const ranked=await rank(candidates.filter(r=>r.kind==='*'||r.kind.split(',').includes(input.kind)),
    [input.kind,input.brand,input.model,'India resale recycling'].join(' '))
    .catch(()=>candidates.filter(r=>r.kind==='*'||r.kind.split(',').includes(input.kind)).map(({vector,...item})=>item));
  const related=ranked.filter(r=>r.type==='openbox'&&matches(r,input));
  const exact=ranked.filter(r=>['ask','ceiling'].includes(r.type)&&matches(r,input));
  const ceiling=exact.find(r=>r.type==='ceiling');
  const capacity=ceiling&&phoneCapacity(ceiling);
  const listedAsks=exact.filter(r=>r.type==='ask');
  const homogeneous=new Set(listedAsks.map(phoneCapacity)).size===1;
  const asks=listedAsks.filter(r=>input.kind!=='phone'||
    (capacity?phoneCapacity(r)===capacity:homogeneous)).sort((a,b)=>a.low-b.low);
  const mid=Math.floor(asks.length/2);
  const median=asks.length>=3 ? (asks[mid].low+asks[asks.length-1-mid].low)/2 : null;
  const benchmark=ceiling ||
    (median?{type:'ask',source:[...new Set(asks.map(a=>a.source))].join(' + '),label:asks[0].label,low:median,count:asks.length}:null);
  // Prefer a general recycler rate for comparisons. Keep regional alternatives visible.
  const eligible=ranked.filter(r=>r.type==='scrap' && r.unit==='unit' && r.kind!=='other' &&
    (!r.label.startsWith('Dead')||input.condition==='Damaged'));
  const scrap=eligible.find(r=>r.source==='ReTech India')??eligible[0];
  const applied=new Set();
  for(const row of materials){
    if(Object.hasOwn(context.rates,row.metal) && !applied.has(row.metal)){
      context.rates[row.metal]=row.low/(row.unit==='kg'?1000:1);
      applied.add(row.metal);
      if(!context.updated.includes(row.metal))context.updated.push(row.metal);
    }
  }
  const components=ranked.filter(r=>r.type==='component'||(r.type==='scrap'&&r!==scrap)).slice(0,4);
  return {...context,asks,askCount:asks.length,benchmark,scrap,sources:[...([ceiling,...asks].filter(Boolean).slice(0,6)),...related,scrap,...components,...materials].filter(Boolean)};
}

async function rank(candidates,text){
  const embed=await loadEncoder();
  const [query]=await embed([text]);
  return candidates.map(({vector,...r})=>({
    ...r,similarity:vector.reduce((sum,x,i)=>sum+x*query[i],0)
  })).sort((a,b)=>b.similarity-a.similarity);
}
export async function search(db,text){
  const rows=current(db);
  // For a catalog model, a similar product is never evidence of its price.
  const query=normalize(text);
  for(const [kind,category] of Object.entries(pricing.categories)){
    for(const [brand,models] of Object.entries(category.models)){
      for(const model of Object.keys(models)){
        if(query===normalize(model)||query===normalize(brand+model)){
          return rows.filter(row=>row.brand&&row.model&&matches(row,{kind,brand,model}))
            .map(({vector,...row})=>row);
        }
      }
    }
  }
  return (await rank(rows,text)).slice(0,8);
}
