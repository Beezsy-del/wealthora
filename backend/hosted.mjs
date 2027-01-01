import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {openStore} from './store.mjs';
let cache,refresh,expires=0,origin;
async function cloud(){
  const {MARKET_URL,MARKET_KEY}=process.env;
  if(!MARKET_URL||!MARKET_KEY)throw Error('Offline');
  const rows=[];
  const signal=AbortSignal.timeout(6500);
  for(let offset=0;offset<5000;offset+=750){
    const path='/rest/v1/market_prices?select=checked,payload,embedding&order=id&limit=750&offset='+offset;
    const result=await fetch(MARKET_URL+path,{headers:{apikey:MARKET_KEY},signal,redirect:'error'});
    if(!result.ok)throw Error('Market unavailable');
    const batch=await result.json();
    for(const {checked,payload,embedding} of batch){
      const vector=JSON.parse(embedding);
      if(vector.length!==384||!vector.every(Number.isFinite))throw Error('Invalid embedding');
      rows.push([checked,JSON.stringify(payload),new Float32Array(vector)]);
    }
    if(batch.length<750)break;
  }
  if(!rows.length)throw Error('Empty market');
  return rows;
}
async function load(){
  let rows;
  try{
    rows=await cloud();
    origin='supabase';
  }catch{
    if(cache&&origin==='supabase'){expires=Date.now()+60000;return cache}
    origin='snapshot';
    rows=JSON.parse(gunzipSync(readFileSync(new URL('./prices.json.gz',import.meta.url))));
  }
  const db=openStore(':memory:');
  const insert=db.prepare('insert into price_index values(?,?,?,?,?)');
  rows.forEach(([checked,payload,vector],id)=>insert.run('public',String(id),checked,payload,
    typeof vector==='string'?Buffer.from(vector,'base64'):vector));
  db.exec('PRAGMA query_only=ON');
  expires=Date.now()+(origin==='supabase'?900000:60000);
  cache?.close();
  return cache=db;
}
export async function hostedStore(res){
  if(!cache||Date.now()>=expires){
    refresh??=load().finally(()=>{refresh=null});
    await refresh;
  }
  res.setHeader('X-Market-Source',origin);
  return cache;
}
export function allow(req,res,method){
  res.setHeader('Cache-Control','no-store');
  if(req.method!==method){res.status(405).end();return false}
  if(req.headers['sec-fetch-site']==='cross-site'){res.status(403).end();return false}
  if(method==='POST'){
    if(req.headers['content-type']?.split(';')[0]!=='application/json'){res.status(415).end();return false}
    if(Number(req.headers['content-length'])>4096||JSON.stringify(req.body??{}).length>4096){res.status(413).end();return false}
  }
  return true;
}
