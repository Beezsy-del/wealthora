import test from 'node:test';
import assert from 'node:assert/strict';
import {collect} from '../backend/resale-sync.mjs';
import {resaleFeeds} from '../backend/resale.mjs';
import {decodeBatch} from '../backend/resale-batch.mjs';
import {readResale} from '../backend/resale-reader.mjs';

const now=Date.now();
const keyboard={url:resaleFeeds[0].url,checked:now,prices:[['81',1200,'K380']]};
const spare={url:resaleFeeds.at(-1).url,checked:now,prices:[['PowerCore 20000',1418,'2099-03-21']]};
const decode=(...groups)=>decodeBatch(JSON.stringify(groups),now);

test('rebuilds trusted product and price types and preserves the actual observation time',()=>{
  const [a,b]=decode({...keyboard,source:'untrusted',type:'openbox'},spare);
  assert.equal(a.checked,now);
  assert.equal(a.rows[0].url,'https://techenclave.com/market/items/81');
  assert.equal(a.rows[0].type,'ask');
  assert.equal(b.rows[0].type,'openbox');
  assert.equal(b.rows[0].validUntil,'2099-03-21');
});
test('rejects stale, future, blank, oversized, repeated and unknown inputs',()=>{
  assert.throws(()=>decode());
  assert.throws(()=>decode(keyboard,keyboard));
  assert.throws(()=>decodeBatch(' '.repeat(60001)));
  for(const patch of [{checked:now-21600001},{checked:now+1},{prices:[]},{url:'https://example.org'},
    {prices:[...keyboard.prices,...keyboard.prices]}])assert.throws(()=>decode({...keyboard,...patch}));
  for(const fields of [['5',1,'M185'],['../5',10,'K380'],['5',-1,'K380'],['5',1,'K380','extra']])
    assert.throws(()=>decode({...keyboard,prices:[fields]}));
  for(const date of ['2000-03-01','2099-02-31','invalid'])
    assert.throws(()=>decode({...spare,prices:[['PowerCore 20000',1,date]]}));
});
test('stops requests on a challenged host and retains independent offers',async()=>{
  const calls=[];
  const result=await collect(async feed=>{
    calls.push(feed.source);
    if(feed.source==='TechEnclave')return readResale(feed,async()=>new Response('',{status:403}));
    return '<script type="application/ld+json">'+JSON.stringify({'@type':'Product',
      name:'Anker PowerCore Series 3 20000 mAh Power Bank',offers:{url:feed.url,price:1418,
        priceCurrency:'INR',availability:'https://schema.org/InStock',priceValidUntil:'2099-03-21'}})+'</script>';
  },async()=>{});
  assert.deepEqual(calls,['TechEnclave','Sparexo']);
  assert.equal(decodeBatch(result)[0].feed.source,'Sparexo');
  await assert.rejects(collect(async()=>'',async()=>{}),/No fresh/);
});
test('rejects contact information and mismatched accessories in public titles',()=>{
  const router=resaleFeeds.find(f=>f.tech==='router');
  const check=title=>decode({url:router.url,checked:now,prices:[['98',500,title]]});
  assert.equal(check('Zyxel WiFi Router')[0].rows[0].tech,'router');
  for(const title of ['WiFi Router 12345 67890','WiFi Router @seller','<b>WiFi Router','USB cable'])
    assert.throws(()=>check(title));
});
test('an offer expiring in transit leaves independent feed prices intact',()=>{
  const checked=Date.parse('2026-12-31T23:59:58+05:30');
  const offer={...spare,checked,prices:[['PowerCore 20000',1418,'2026-12-31']]};
  const groups=decodeBatch(JSON.stringify([{...keyboard,checked},offer]),checked+3000);
  assert.deepEqual(groups.map(g=>g.feed.source),['TechEnclave']);
});
