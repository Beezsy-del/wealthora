import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {openStore} from './store.mjs';
let cache;
export function hostedStore(){
  if(cache)return cache;
  const db=openStore(':memory:');
  const rows=JSON.parse(gunzipSync(readFileSync(new URL('./prices.json.gz',import.meta.url))));
  const insert=db.prepare('insert into price_index values(?,?,?,?,?)');
  rows.forEach(([checked,payload,vector],id)=>insert.run('public',String(id),checked,payload,Buffer.from(vector,'base64')));
  db.exec('PRAGMA query_only=ON');
  return cache=db;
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
