// Independent heartbeat on GitHub, even when the Mac has been offline.
import {resaleFeeds} from './resale.mjs';
const {MARKET_URL,MARKET_KEY}=process.env;
for(const source of ['TechEnclave','Sparexo']){
  const url=new URL('/rest/v1/market_prices',MARKET_URL);
  const feeds=resaleFeeds.filter(f=>f.source===source).map(f=>f.url);
  url.search=new URLSearchParams({select:'checked',feed:'in.('+feeds.join(',')+')',order:'checked.desc',limit:1});
  const response=await fetch(url,{headers:{apikey:MARKET_KEY},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Cannot check public prices: '+response.status);
  const [latest]=await response.json();
  const age=(Date.now()-latest?.checked)/3600000;
  if(!(age>=0&&age<30)){
    console.warn('::warning::No fresh '+source+' price in 30 hours. Check collector logs and available offers.');
  }else console.log(source,'last collected',age.toFixed(1),'hours ago');
}
