// Read-only check of the production parser and transport. No database writes.
import {sources} from '../backend/sources.mjs';
import {readOlx} from '../backend/olx.mjs';
import {setTimeout as delay} from 'node:timers/promises';
const feeds=sources.filter(f=>f.source==='OLX India');
const sample=[feeds[0],feeds.find(f=>f.url.includes('k120')),feeds.find(f=>f.tech)];
let results=0;
for(const feed of process.argv.includes('--all')?feeds:sample){
  const start=Date.now();
  try{
    const html=await readOlx(feed.url);
    const rows=feed.parse(html);
    console.log(feed.url.split('/').pop(),Date.now()-start,'ms',rows.length,'prices');
    if(rows.length)results++;
  }catch(error){console.warn(feed.url,error.message)}
  await delay(600);
}
console.log('Feeds returning comparable prices',results);
if(!results)process.exitCode=1;
