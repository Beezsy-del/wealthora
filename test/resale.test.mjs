import test from 'node:test';
import assert from 'node:assert/strict';
import {exactAccessory,liveListings,resaleFeeds} from '../backend/resale.mjs';
import {openStore} from '../backend/store.mjs';
import {retrieve,current,search} from '../backend/market.mjs';

test('accessory matching accepts reordered names and rejects bundles and variants',()=>{
  for(const [title,name] of [['Logitech K380 Bluetooth Keywords @ 1500','K380'],['Wireless mouse Logitech M185','M185'],['Anker PowerCore 20,000 mAh power bank','PowerCore 20000']])
    assert.equal(exactAccessory(title,1500)?.model,name);
  for(const title of ['Logitech K380S','Logitech K380 Bluetooth Keywords @ 500','Logitech K380 sealed','Logitech K380 + mouse','Dell mouse + Logi M185','M185 Logitech USB receiver','Logitech M185 brand new','Anker Powercore 10000','Anker Prime 20000','Anker PowerCore Series 3 20000','Anker PowerCore 20000 damaged'])
    assert.equal(exactAccessory(title,1500),undefined,title);
});
test('only the live section contributes TechEnclave asking prices',()=>{
  const card='<li class="pg-row"><a href="/market/items/9">Logitech K380 Keyboard</a><span class="pg-row__price">₹1,500</span></li>';
  const html='<section>Recently sold'+card+'</section><section><h2 class="pg-label">Live now</h2>'+card+'</section>';
  assert.deepEqual(liveListings(html,'keyboard').map(r=>r.low),[1500]);
  assert.deepEqual(liveListings(html,'mouse'),[]);
  assert.deepEqual(liveListings(html.replace('Live now','Sold'),'keyboard'),[]);
});
test('Sparexo open-box references require an in-stock, unexpired INR offer',()=>{
  const feed=resaleFeeds.find(r=>r.source==='Sparexo');
  const read=overrides=>feed.parse('<script type="application/ld+json">'+JSON.stringify({'@type':'Product',name:'Anker PowerCore Series 3 20000 mAh Power Bank',offers:{url:feed.url,price:1418,priceCurrency:'INR',availability:'https://schema.org/InStock',priceValidUntil:'2099-02-01',...overrides}})+'</script>');
  assert.equal(read({})[0].type,'openbox');
  for(const values of [{priceValidUntil:'2020-01-01'},{priceCurrency:'USD'},{availability:'https://schema.org/OutOfStock'}])assert.deepEqual(read(values),[]);
});
test('exact model search and mixed-source prices do not count duplicate ads or open boxes',async t=>{
  const db=openStore(':memory:');t.after(()=>db.close());
  const input={brand:'Logitech',kind:'keyboard',model:'K380',condition:'Working',age:1};
  function add(source,id,low,type='ask'){
    const row={...input,type,low,high:low,source,unit:'unit',label:'Logitech K380',url:'https://example.com/item/'+id};
    db.prepare('insert into price_index values(?,?,?,?,?)').run(source,id,Date.now(),JSON.stringify(row),new Float32Array(384));
  }
  add('OLX India','listing-iid-23',1500);add('OLX India','other-iid-23',1500);
  add('TechEnclave','54',1300);add('Sparexo','58',600,'openbox');
  assert.equal((await retrieve(db,input)).benchmark,null);
  add('TechEnclave','65',1400);
  const result=await retrieve(db,input);
  assert.equal(result.benchmark.count,3);
  assert.equal(result.benchmark.low,1400);
  assert.match(result.benchmark.source,/TechEnclave/);
  assert.match(result.benchmark.source,/OLX India/);
  assert.equal(current(db).length,4);
  assert.equal((await search(db,'Logitech K380')).length,4);
  assert.deepEqual(await search(db,'M185'),[]);
});
