import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../api/quote.mjs';
import {insights} from '../backend/pricing-insights.mjs';
import {phoneFeed} from '../backend/phone-feeds.mjs';
import {trainingRows} from '../backend/training-rows.mjs';
import model from '../backend/asking-model.json' with {type:'json'};
import pricing from '../pricing.js';

const input={kind:'phone',brand:'Apple',model:'iPhone 14',age:2,condition:'Working'};
test('Private labels preserve fault discounts through the API',async()=>{
  for(const [notes,expected] of [['no scratches or dents',1],['missing box',1],['no missing parts',1],['two keys stick',.7],['left earbud is silent',.5],['space bar unresponsive',.5],
    ['no scratches but cracked screen',.2],['double clicks',.5],['loose port',.7],['stick drift',.5],
    ['missing left earbud',.35],['scratches',.85],['kaam nahi karta',.2],['काम नहीं करता',.2]]){
    const request=pricing.privateQuote({...input,notes});
    assert.equal((await evaluate(request)).adjustment,expected,notes);
    assert.equal(pricing.quote({...input,notes}).adjustment,expected);
  }
  assert.equal(pricing.privateQuote({...input,notes:'call 8888888888 about keys sometimes fail'}).notes,'keys sometimes fail');
  for(const notes of ['battery phool gayi','बैटरी फूल गई','swollen battery and loose port'])
    assert.deepEqual(await evaluate(pricing.privateQuote({...input,notes})),{risk:true});
});
test('Only exact model and reference storage can enter phone training',()=>{
  const card=title=>'<li data-aut-id="itemBox"><a href="/item/used-iphone-test-iid-123"><div data-aut-id="itemPrice">₹ 30,000</div><div data-aut-id="itemTitle">'+title+'</div></a></li>';
  const feed=phoneFeed(input.brand,input.model,128);
  const rows=feed.parse(['iPhone 14 128 GB','iPhone 14 Pro 128 GB','iPhone 14 256GB','iPhone 14 128GB damaged','case iPhone 14 128GB'].map(card).join(''));
  assert.equal(rows.length,1);
  const row={...rows[0],checked:Date.now(),source:feed.source};
  const data=trainingRows([row,row,{...row,type:'ceiling',url:row.url+'9'},{...row,checked:0,url:row.url+'8'}]);
  assert.equal(data.length,1);
  assert.equal(data[0].inr,30000);
  assert.ok(!('url' in data[0]));
});
test('Model stays separate from offers and expires with thin or stale data',async()=>{
  const now=model.checked;
  const asks=Array.from({length:6},(_,i)=>({low:25000+i*1000,storage:128,checked:now}));
  assert.ok(insights(input,{asks},now).prediction.inr>0);
  const labelOnly={low:22000,label:'Apple iPhone 14 128 GB',checked:now};
  assert.ok(insights(input,{asks:[labelOnly,...asks]},now).prediction);
  assert.equal(insights(input,{asks:[{...labelOnly,storage:256},...asks]},now).storage,undefined);
  assert.equal(insights(input,{asks},now+31*86400000).count,0);
  assert.equal(insights(input,{asks:asks.slice(0,4)},now).prediction,undefined);
  assert.equal(insights(input,{asks:asks.map(a=>({...a,storage:256}))},now).prediction,undefined);
  const result=await evaluate({...input,notes:''},()=>({asks,benchmark:{type:'ceiling',low:18000}}));
  assert.equal(result.resale,18000);
});
