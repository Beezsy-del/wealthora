// With npm start running, use node tools/privacy-check.mjs. External requests
// are intercepted so this check never needs to contact a map provider.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome'});
try{
  const origin='http://127.0.0.1:4173';
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});
  const requests=[],external=[],errors=[];
  page.on('pageerror',error=>errors.push(error));
  await page.route('**/*',route=>{
    const request=route.request();
    if(new URL(request.url()).origin!==origin){
      external.push(request.url());
      return route.abort();
    }
    requests.push(request.url()+(request.postData()||''));
    return route.continue();
  });
  await page.goto(origin);
  await page.waitForSelector('#boot',{state:'detached'});
  await page.click('#heroMaterials');
  await page.selectOption('#brand','Samsung');
  await page.selectOption('#model','Galaxy S24 Ultra');
  await page.fill('#age','2');
  await page.click('#conditionOptions [value=Damaged]');
  const marker='PRIVATE_TEST_STRING';
  await page.fill('#notes',marker+' cracked screen');
  await page.click('#submitDevice');
  await page.click('#result .button');
  await page.waitForSelector('#next');
  assert.match(await page.textContent('.tasks'),/General management.*Factory data reset/);
  assert.deepEqual(external,[]);
  await page.click('#optionsTab');
  await page.click('#mapOptions summary');
  await page.click('#loadMap');
  await page.locator('#branchMap').scrollIntoViewIfNeeded();
  await page.waitForSelector('#branchMap[src]');
  assert.match(await page.getAttribute('#branchMap','src'),/^https:\/\/maps.google.com\/maps\?q=13\./);
  await page.click('#guideTab');
  await page.check('#cannotErase');
  for(const id of ['directory','planFoot','scrapQuote','boardPlan'])assert(await page.isHidden('#'+id));
  assert.equal(await page.getAttribute('#branchMap','src'),null);
  await page.click('#next .back');
  await page.click('#recycling');
  await page.click('#result .button');
  assert(await page.isChecked('#cannotErase'));
  await page.uncheck('#cannotErase');
  assert(await page.isHidden('#branchMap'));
  const file=page.waitForEvent('download');
  await page.click('#savePlan');
  const plan=await readFile(await (await file).path(),'utf8');
  assert.match(plan,/Factory data reset/);
  assert(requests.some(r=>r.includes('/api/quote')));
  assert(![plan,...requests,...external].some(r=>r.includes(marker)));
  await page.click('#reset');
  await page.waitForSelector('#home');
  assert.equal(await page.inputValue('#notes'),'');
  assert.deepEqual(errors,[]);
  console.log('Private handover checks passed');
}finally{await browser.close()}
