// Prove the exact observations in the cloud artifact reached Supabase.
// A recent Mac timestamp on its own must never make this check pass.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resaleFeeds} from './resale.mjs';
const feeds=new Set(resaleFeeds.filter(f=>f.source==='TechEnclave').map(f=>f.url));

export async function verifyTech(rows,request=fetch,env=process.env){
  const expected=rows.filter(([, , ,feed])=>feeds.has(feed));
  if(!expected.length)throw Error('No TechEnclave records in this cloud run. Check the collector warnings. Other sources publish independently.');
  if(!env.MARKET_URL||!env.MARKET_KEY)throw Error('Missing read configuration');
  const earliest=Math.min(...expected.map(row=>row[0]));
  const url=new URL('/rest/v1/market_prices',env.MARKET_URL);
  url.search=new URLSearchParams({select:'feed,checked,payload',checked:'gte.'+earliest,order:'checked.desc',feed:'in.('+[...feeds].join(',')+')'});
  const response=await request(url,{headers:{apikey:env.MARKET_KEY},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!response.ok)throw Error('Supabase verification failed: '+response.status);
  const stored=await response.json();
  for(const [checked,json,,feed] of expected){
    const item=JSON.parse(json);
    if(!stored.some(row=>row.feed===feed&&row.checked===checked&&
       row.payload?.source==='TechEnclave'&&row.payload.url===item.url&&row.payload.low===item.low)){
      throw Error('Cannot confirm this cloud observation in Supabase: '+feed);
    }
  }
  return expected.length;
}

if(import.meta.main){
  const rows=JSON.parse(gunzipSync(readFileSync(new URL('./prices.json.gz',import.meta.url))));
  console.log('Verified TechEnclave cloud observations in Supabase',await verifyTech(rows));
}
