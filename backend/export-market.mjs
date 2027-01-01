// Only public feed records. Never include sales, manual rates, history or logs.
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {openStore} from './store.mjs';
import {sources} from './sources.mjs';
const feeds=new Set(sources.map(s=>s.url));
const db=openStore();
const rows=db.prepare('select feed,checked,payload,embedding from price_index where checked>?').all(Date.now()-7*86400000)
  .filter(r=>feeds.has(r.feed)&&r.embedding.length===1536)
  .filter(({payload})=>{
    const item=JSON.parse(payload);
    return /^https:\/\//.test(item.url)&&!/@|\d{9}/.test(item.label);
  }).map(({feed,checked,payload,embedding})=>[checked,payload,Buffer.from(embedding).toString('base64'),feed]);
if(!rows.length)throw Error('No public prices to publish');
writeFileSync(new URL('./prices.json.gz',import.meta.url),gzipSync(JSON.stringify(rows)));
console.log('Exported public records',rows.length);
db.close();
