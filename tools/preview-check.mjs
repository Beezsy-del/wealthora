// Run against a local server with node tools/preview-check.mjs.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let release,attempt=0,failPad=true;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/geometry/*.bin',async route=>{
    await gate;
    if(route.request().url().includes('/mouse-'))return route.abort();
    if(route.request().url().includes('/pad-')){attempt++;if(failPad)return route.abort()}
    return route.continue();
  });
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173));
  await page.waitForSelector('#boot',{state:'detached'});
  const pick=name=>page.getByRole('group',{name:'Choose your device'})
    .getByRole('button',{name,exact:true}).click();
  const active=key=>page.waitForFunction(key=>document.getElementById('picker').dataset.displayed===key&&
    document.getElementById('signal').hasAttribute('hidden'),key);
  await pick('Earbuds');
  await page.waitForSelector('#modelStatus');
  assert.equal(await page.inputValue('#kind'),'phone');
  await pick('Keyboard');
  release();
  await active('keyboard');
  assert.equal(await page.inputValue('#kind'),'keyboard');
  await pick('Mouse');
  await page.waitForSelector('#modelStatus button');
  assert.equal(await page.inputValue('#kind'),'keyboard');
  await page.click('#compareAction');
  await page.click('#deviceTypes [value=other]');
  await page.selectOption('#techType','controller');
  await page.waitForSelector('#modelStatus button');
  const failures=attempt;
  failPad=false;
  await page.click('#modelStatus button');
  await page.waitForFunction(()=>document.getElementById('preview').dataset.variant==='controller');
  assert.equal(attempt,failures+1);
  failPad=true;
  await page.reload();
  await page.waitForSelector('#boot',{state:'detached'});
  await page.click('#deviceTypes [value=other]');
  await page.selectOption('#techType','controller');
  await page.waitForSelector('#modelStatus button');
  await page.fill('#age','2');
  await page.click('#conditionOptions [value=Working]');
  await page.click('#submitDevice');
  await page.waitForSelector('#result');
  assert.deepEqual(errors,[]);
  console.log('Delayed startup assets, rapid selection and retry passed');
}finally{await browser.close()}
