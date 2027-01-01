import {writeFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {collect} from './resale-sync.mjs';
import {decodeBatch} from './resale-batch.mjs';

// Public pages only. Stop on an access challenge or redirect.
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({javaScriptEnabled:false,serviceWorkers:'block'});
  await page.route('**/*',route=>{
    const request=route.request();
    if(request.resourceType()!=='document'||request.redirectedFrom())return route.abort();
    return route.continue();
  });
  const batch=await collect(async feed=>{
    const response=await page.goto(feed.url,{waitUntil:'domcontentloaded',timeout:18000});
    if(!response.ok())throw Error('HTTP '+response.status());
    if(response.url()!==feed.url||!response.headers()['content-type']?.includes('text/html'))throw Error('Unexpected page');
    return response.text();
  });
  for(const {feed,rows} of decodeBatch(batch))console.log(feed.source,rows.length,rows[0].label,rows[0].low);
  writeFileSync('resale.json',batch,{flag:'wx'});
}finally{await browser.close()}
