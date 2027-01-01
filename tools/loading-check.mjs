// Run with the local server up. Set BROWSER_PATH to test a specific Chromium browser.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({
  ...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'chrome'}),
  args:process.env.SOFTWARE?['--disable-webgl']:[]
});
try{
  for(const rate of [1,4,6]){
    // A new context per run prevents cached scripts and models hiding startup races.
    const page=await browser.newPage({viewport:process.env.SOFTWARE?{width:390,height:844}:{width:1366,height:850},
      reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const session=await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate',{rate});
    await page.addInitScript(stall=>{
      window.framesOn=[];
      let blocked=false;
      requestAnimationFrame(function sample(){
        const knob=document.querySelector('#bootSwitch svg');
        if(knob){
          const cover=knob.closest('#boot');
          if(cover.classList.contains('ready')){
            // Simulate a driver stall long enough to outlast a fixed fade timer.
            if(stall&&!blocked){
              blocked=true;
              const until=performance.now()+1050;
              while(performance.now()<until){}
            }
            const x=knob.getBoundingClientRect().left-knob.parentElement.getBoundingClientRect().left;
            framesOn.push({x,opacity:Number(getComputedStyle(cover).opacity)});
          }
        }
        if(!window.framesOn.length||knob)requestAnimationFrame(sample);
      });
    },rate===6);
    await page.goto('http://127.0.0.1:'+(process.env.PORT||4173));
    await page.waitForSelector('#boot',{state:'detached'});
    const frames=await page.evaluate(()=>framesOn);
    const settled=frames.filter(f=>f.opacity===1&&Math.abs(f.x-46)<.1);
    assert(settled.length>=2,JSON.stringify(frames));
    assert.deepEqual(errors,[]);
    console.log(browser.version(),rate+'× CPU slowdown',settled.length,'fully visible final frames');
    await page.close();
  }
}finally{await browser.close()}
