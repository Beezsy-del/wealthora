import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {resaleFeeds,resaleRow} from './resale.mjs';
import {readResale} from './resale-reader.mjs';
import {compact,decodeBatch} from './resale-batch.mjs';

export async function collect(read=readResale,pause=delay,feeds=resaleFeeds,deadline=Infinity){
  const groups=[],blocked=new Set();
  let previous;
  for(const feed of feeds){
    if(blocked.has(feed.source))continue;
    if(previous===feed.source)await pause(1000);
    if(Date.now()>=deadline)break;
    previous=feed.source;
    try{
      const matches=feed.parse(await read(feed));
      const unique=new Map();
      for(const item of matches){
        const fields=compact(item);
        if(resaleRow(feed,fields))unique.set(item.url,fields);
      }
      if(unique.size)groups.push({url:feed.url,checked:Date.now(),prices:[...unique.values()]});
    }catch(error){
      console.warn(feed.url,error.message);
      if(/^HTTP (401|403|429)/.test(error.message))blocked.add(feed.source);
    }
  }
  // Leave room for the second site. Never publish a truncated feed.
  while(Buffer.byteLength(JSON.stringify(groups))>60000){
    groups.sort((a,b)=>Buffer.byteLength(JSON.stringify(a))-Buffer.byteLength(JSON.stringify(b)));
    console.warn('Skipping oversized feed',groups.pop().url);
  }
  const batch=JSON.stringify(groups);
  decodeBatch(batch);
  return batch;
}

if(import.meta.main){
  const mode=process.argv[2]||'--dry-run';
  if(!['--dry-run','--send','--verify-branch'].includes(mode))throw Error('Unexpected mode');
  const resale=await collect();
  console.log(new Date().toISOString());
  for(const {feed,rows} of decodeBatch(resale))console.log(feed.source,rows.length,rows[0].label,rows[0].low);
  if(mode!=='--dry-run'){
    const verify=mode==='--verify-branch';
    const ref=verify?execFileSync('git',['branch','--show-current'],{encoding:'utf8'}).trim():'main';
    if(verify&&!ref.startsWith('fix/'))throw Error('Expected a fix branch');
    execFileSync('gh',['workflow','run','prices.yml','--repo','Beezsy-del/wealthora','--ref',ref,'--json'],
      {input:JSON.stringify({resale,dry_run:String(verify)}),stdio:['pipe','inherit','inherit']});
  }
}
