import {readResale} from './resale-reader.mjs';
import {resaleFeeds} from './resale.mjs';
import {appendFileSync} from 'node:fs';
import {readOlx} from './olx.mjs';
import {sources} from './sources.mjs';
import {openStore} from './store.mjs';
import {indexPage} from './market.mjs';
import {setTimeout as delay} from 'node:timers/promises';

async function readPage(feed){
  if(resaleFeeds.includes(feed))return readResale(feed);
  if(feed.source==='OLX India')return readOlx(feed.url);
  if(!feed.render){
    const response=await fetch(feed.url,{redirect:"error",signal:AbortSignal.timeout(18000)});
    if(!response.ok) throw Error('HTTP '+response.status);
    if(new URL(response.url).hostname!==new URL(feed.url).hostname) throw Error('Redirected');
    return response.text();
  }
  const {chromium}=await import('playwright-core');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    await page.goto(feed.url,{waitUntil:'domcontentloaded',timeout:25000});
    if(new URL(page.url()).origin!==new URL(feed.url).origin) throw Error('Unexpected site');
    if(feed.render==='catalogue'){
      const cards=page.locator('article[data-product]');
      await page.locator('article[data-product="mobile-power-bank"] .commerce-price').filter({hasText:'₹'}).first().waitFor({state:'attached',timeout:20000});
      return await cards.evaluateAll(items=>items.map(el=>[el.dataset.product,el.querySelector('.commerce-price')?.textContent.trim()]));
    }
    await page.getByText('Smart Phone-128GB',{exact:true}).first().waitFor({timeout:18000});
    return await page.locator('body').innerText();
  }finally{await browser.close()}
}
const db=openStore();
let count=0,olxAttempts=0,olxFeeds=0,olxPrices=0;
for(const feed of sources){
  if(process.argv.includes("--phone-asks")&&!feed.phoneAsk)continue;
  if(process.env.GITHUB_ACTIONS&&resaleFeeds.includes(feed))continue;
  if(process.argv.includes('--accessories')&&!/techenclave[.]com|sparexo[.]com|q-(?:logitech-)?(?:m185|k380)$|q-anker-power/.test(feed.url))continue;
  if(process.argv.includes('--recovery') && !feed.render && !feed.url.includes('s24-ultra') && !feed.url.includes('ibjarates') && !feed.url.includes('hakimieco'))continue;
  if(process.argv.includes("--other") && !feed.tech && !feed.render)continue;
  const prior=db.prepare('select * from refresh_log where feed=?').get(feed.url);
  if(!process.argv.includes('--force') && prior && Date.now()-prior.attempted<(prior.status==='ok'?12:1)*3600000) continue;
  const olx=feed.source==='OLX India';
  if(olx)olxAttempts++;
  let status='ok';
  try{
    const rows=feed.parse(await readPage(feed));
    await indexPage(db,feed,rows);
    count+=rows.length;
    if(olx){olxFeeds++;olxPrices+=rows.length;}
    console.log(feed.source,rows.length,rows[0].label,rows[0].low);
  }catch(error){
    status=error.message.slice(0,130);
    console.warn(feed.url,status);
  }
  db.prepare('insert or replace into refresh_log values(?,?,?)').run(feed.url,Date.now(),status);
  await delay(450);
}
console.log('Indexed',count,'observations');
if(olxAttempts){
  const message='OLX India returned '+olxPrices+' comparable listings across '+olxFeeds+' of '+olxAttempts+' requested feeds.';
  console.log(message);
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,message+'\n');
  if(process.env.GITHUB_ACTIONS&&!olxFeeds)console.warn('::warning::No OLX listings found. Existing prices retain their original expiry.');
}
db.close();
