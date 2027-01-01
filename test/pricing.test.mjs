import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../api/quote.mjs';
import {openStore,lookup} from '../backend/store.mjs';
import pricing from '../pricing.js';
const input={kind:'phone',brand:'Apple',model:'iPhone 14',age:2,condition:'Working',notes:''};
test('Invalid inputs cannot become a quote',async()=>{
  for(const patch of [{kind:'__proto__'},{age:NaN},{age:-1},{age:16},{notes:'a'.repeat(241)},{condition:'bad'},{brand:' '}])
    await assert.rejects(evaluate({...input,...patch}),TypeError);
});
test('Risk stops pricing before any inference or lookup, including offline',async()=>{
  for(const notes of ['swollen battery','cracked and battery expanded','hot to touch','leaking','hissing sound','pack ballooning','burnt smell','battery punctured','smoking','case popped open']){
    const device={...input,notes};
    assert.deepEqual(pricing.quote(device),{risk:true});
    assert.deepEqual(await evaluate(device,()=>assert.fail()),{risk:true});
  }
  assert.deepEqual(await evaluate({...input,condition:'Battery risk'}),{risk:true});
  assert.deepEqual(await evaluate({...input,kind:'power',condition:'Damaged'}),{risk:true});
});
test('Actual language encoder grades a fault and recognises clean condition',async()=>{
  const result=await evaluate({...input,notes:'keys sometimes fail'});
  assert.equal(result.method,'bge-small-en-v1.5');
  assert.equal(result.grade,'major');
  assert.equal((await evaluate({...input,notes:'no scratches'})).adjustment,1);
});
test('Inference failure retains rules and exposes fallback',async()=>{
  const result=await evaluate({...input,notes:'cracked screen'},null,async()=>{throw Error()});
  assert.equal(result.adjustment,.2);
  assert.match(result.method,/unavailable/);
});
test('Catalogue and metal math stay consistent',async()=>{
  const r=await evaluate({...input,age:0,brand:' apple ',model:'IPHONE 14 '});
  assert.equal(r.resale,31000);
  assert.equal(r.recycling,Math.round((.03*8500+18*.85+25*.22+2*1.1)*.8*.6));
  assert.deepEqual(pricing.quote({...input,kind:'other'}),{manual:true});
});
test('All phone curves decrease with age and remain nonnegative',async()=>{
  for(const model of ['Galaxy A54','iPhone 15','K']){
    let previous=Infinity;
    for(let month=0;month<=180;month++){
      const {resale}=await evaluate({...input,brand:model==='Galaxy A54'?'Samsung':'Apple',model,age:month/12});
      assert.ok(resale>=0 && resale<=previous);
      previous=resale;
    }
  }
});
test('Only recent matching records enter median and rates',async()=>{
  const db=openStore(':memory:');
  const row=db.prepare("insert into sales values(?, 'phone','Apple','iPhone 14',?,?,date('now',?))");
  row.run('a',24,5000,'-31 days');row.run('b',14,8000,'-1 day');
  row.run('c',24,11000,'-1 day');row.run('d',25,13000,'-1 day');
  assert.equal(lookup(db,input).market,null);
  row.run('e',24,99999,'-1 day');
  db.exec("insert into rates values('gold',9000,'test',date('now')),('copper',4,'test',date('now','-8 days'))");
  const result=await evaluate(input,i=>lookup(db,i));
  assert.equal(result.resale,13000);
  assert.equal(result.matches,3);
  assert.deepEqual(result.updated,['gold']);
  db.close();
});
