// Run against a local server by default. No pickup requests are made.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const flat=!!process.env.NO_GL;
const browser=await chromium.launch({
  ...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'chrome'}),
  args:flat?['--disable-webgl']:['--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage({viewport:{width:1366,height:850}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(20000);
  const testStage=async selector=>{
    await page.waitForSelector('.arrival',{state:'detached'});
    const stage=page.locator(selector);
    await stage.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const box=await stage.boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    const pose=()=>stage.evaluate(el=>{
      if(el.matches('.preview-stage'))return [inspection.yaw,hoverX];
      const canvas=el.querySelector('canvas');
      if(!renderModel)return canvas.style.transform;
      const thumb=document.createElement('canvas');
      thumb.width=thumb.height=64;
      thumb.getContext('2d').drawImage(canvas,0,0,64,64);
      return thumb.toDataURL();
    });
    const rest=await pose();
    await page.mouse.move(x+box.width*.22,y);
    await page.waitForTimeout(400);
    const hover=await pose();
    assert(JSON.stringify(hover)!==JSON.stringify(rest),selector+' hover');
    await page.mouse.down();
    await page.mouse.move(x-100,y-35,{steps:5});
    await page.waitForTimeout(400);
    assert(JSON.stringify(await pose())!==JSON.stringify(hover),selector+' drag');
    await page.mouse.up();
    await page.mouse.move(0,0);
    console.log(selector,'hover and drag passed');
  };
  await page.goto(process.env.SITE||'http://127.0.0.1:4173/');
  await page.waitForSelector('#boot',{state:'detached'});
  await page.click('#picker button:nth-child(2)');
  await page.waitForFunction(()=>!change&&picker.dataset.displayed==='keyboard');
  await page.click('#compareAction');
  await page.waitForSelector('#details');
  await page.waitForSelector('.arrival',{state:'detached'});
  await page.selectOption('#brand','Logitech');
  await page.selectOption('#model','K380');
  await page.fill('#age','1');
  await page.click('#conditionOptions [value=Working]');
  await page.waitForFunction(()=>!pendingModel);
  assert.equal(await page.evaluate(()=>!!renderModel),!flat);
  await testStage('#preview .preview-stage');
  await page.click('#submitDevice');
  await page.waitForSelector('#result');
  await testStage('#result .turntable');
  if(!flat){
    assert(await page.evaluate(()=>byId('quoteDevice').width>=1024));
    await page.click('#turnDevice');
    await page.waitForFunction(()=>quoteInput.turning&&quoteInput.angle>5);
    const box=await page.locator('#result .turntable').boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    assert(await page.evaluate(()=>!rotationFrame&&!quoteInput.turning));
    const start=await page.evaluate(()=>quoteInput.offsets()[0]);
    await page.mouse.move(box.x+box.width/2+70,box.y+box.height/2);
    await page.waitForFunction(start=>quoteInput.offsets()[0]>start+10,start);
    await page.mouse.up();
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.click('#turnDevice');
    await page.waitForFunction(()=>quoteInput.angle===180);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.click('#boardRoute');
    await page.waitForFunction(()=>!rotationFrame);
    await testStage('#result .turntable');
  }
  await page.click('#recycling');
  await page.click('#planAction');
  await page.waitForSelector('#next');
  await testStage('#orbit');
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
