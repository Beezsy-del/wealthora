import {test} from 'node:test';
import assert from 'node:assert/strict';
import {otherListing} from '../backend/other-feeds.mjs';
import {retech,mandi} from '../backend/sources.mjs';
import {openStore} from '../backend/store.mjs';
import {current,indexPage,retrieve} from '../backend/market.mjs';
import {evaluate} from '../api/quote.mjs';

const device={kind:'other',brand:'Unspecified',model:'Pen drive (USB flash drive)',notes:'',age:1,condition:'Working'};
const feed={source:'OLX India',url:'https://www.olx.in/test'};
const ask=(id,price,gb=64)=>otherListing('flash',gb+'GB pen drive',price,'https://www.olx.in/item/drive-iid-'+id);
const compare=(db,overrides={})=>evaluate({...device,...overrides},input=>retrieve(db,input));

test('Other tech rejects bundles, wrong devices and incompatible formats',()=>{
  for(const [key,title] of [['flash','32GB pen drive and 64GB pen drive'],['ssd','Laptop 512GB SSD'],['controller','PS4 console with gamepad'],
    ['hub','Keyboard + mouse and USB hub'],['adapter','Apple 20W charger with cable'],['card','SD card reader 32GB'],
    ['cable','USB-C cable brand new'],['dongle','USB modem dongle 4G'],['dongle','USB-C OTG adapter']]){
    assert.equal(otherListing(key,title,500,feed.url),undefined,title);
  }
  assert.equal(otherListing('ssd','Portable SSD 1TB',5000,feed.url).spec,'1024');
  assert.equal(otherListing('hub','USB-C hub with HDMI',2000,feed.url).spec,'multi');
  assert.equal(otherListing('adapter','Wall charger 20W',450,feed.url).spec,'20');
});
test('Compares by item and size, deduplicates listing IDs, refreshes and expires',async t=>{
  const db=openStore(':memory:'); t.after(()=>db.close());
  await indexPage(db,retech,retech.parse([['monitors-pen-drive','₹5 / piece'],['monitors-external-ssd','₹100 / piece']]));
  await indexPage(db,feed,[ask(1,200),ask(2,300),ask(3,500),ask(4,4000,256)]);
  const mirror={...feed,url:feed.url+'2'};
  await indexPage(db,mirror,[{...ask(2,300),url:'https://www.olx.in/item/renamed-iid-2'}]);
  const result=await compare(db);
  assert.equal(result.resale,300);assert.equal(result.recycling,5);
  assert.equal(result.askCount,3);assert.equal(result.sources.length,4);
  assert.equal((await compare(db,{spec:'256'})).resale,null);
  assert.equal((await compare(db,{condition:'Damaged'})).resale,90);
  await assert.rejects(compare(db,{spec:'bad'}),TypeError);
  await indexPage(db,feed,[ask(1,600),ask(3,700)]);
  assert.equal((await compare(db)).resale,600);
  db.exec('update price_index set checked=checked-259200000');
  assert.equal((await compare(db)).resale,null);
  assert.equal((await compare(db)).recycling,5);
  assert.ok(current(db).every(r=>r.vector.length===384));
  db.exec('update price_index set checked=checked-604800000');
  assert.equal((await compare(db)).manual,true);
});
test('Only memory cards use the bulk proxy. Safety and unknown entries stay gated',async t=>{
  const db=openStore(':memory:');t.after(()=>db.close());
  await indexPage(db,mandi,mandi.parse('NEW DELHI\nE-waste\nE-waste without accessories\n₹36/kg'));
  const card=await compare(db,{model:'Memory card'});
  assert.equal(card.recycling,.009);assert.equal(card.scrap.proxy,true);
  assert.equal(card.sources[0].unit,'kg');assert.equal(card.sources[0].low,36);
  assert.equal((await compare(db,{model:'USB hub'})).manual,true);
  assert.equal((await compare(db,{model:'Memory card reader'})).manual,true);
  assert.equal((await compare(db,{condition:'Battery risk'})).risk,true);
});

test('Imported sales override only their matching comparison',async t=>{
  const db=openStore(':memory:'); t.after(()=>db.close());
  const sale=db.prepare("insert into sales values(?,?,?,?,?,?,date('now'))");
  for(const [i,inr] of [100,150,175].entries())sale.run(String(i),'other',device.brand,device.model+' · 64 GB',12,inr);
  await indexPage(db,feed,[ask(1,200),ask(2,300),ask(3,500)]);
  assert.equal((await compare(db)).resale,150);
  assert.equal((await compare(db,{spec:'128'})).manual,true);
});
