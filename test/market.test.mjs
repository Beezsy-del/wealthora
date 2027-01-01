import test from 'node:test';
import assert from 'node:assert/strict';
import {openStore} from '../backend/store.mjs';
import {indexPage,retrieve,current,search} from '../backend/market.mjs';
import {bullion,buyback,mandi,retech} from '../backend/sources.mjs';
import {evaluate} from '../api/quote.mjs';
import pricing from '../pricing.js';

const phone={kind:'phone',brand:'Apple',model:'iPhone 13',age:4,condition:'Working',notes:''};
const feed=buyback('phone','Apple','iPhone 13','https://www.cashify.in/example','4 GB / 128 GB');
const row={kind:'phone',brand:'Apple',model:'iPhone 13',type:'ceiling',unit:'unit',low:24000,high:24000,label:'Apple iPhone 13'};
test('Nearby product text is required and banner prices are ignored',()=>{
  const html='Sell Old Apple iPhone 13 (4 GB/128 GB) Online '+'unrelated offers '.repeat(8)+'Get Upto ₹999 INR Apple iPhone 13 (4 GB/128 GB) Get Upto ₹24,000 INR';
  assert.equal(feed.parse(html)[0].low,24000);
  assert.equal(feed.parse(html.replaceAll('128 GB','256 GB')).length,0);
});
test('IBJA closing units and dated prices',()=>{
  const rates=bullion.parse('Gold rates per 10gm & Silver rate per 1kg <tr><td data-label="PM"><strong>21/12/2026</strong></td><td data-label="Gold 999">1,20,000</td><td data-label="Silver 999">1,50,000</td></tr>');
  assert.deepEqual(rates.map(r=>r.low),[12000,150]);
  assert.equal(rates[0].published,'2026-12-21');
});
test('Price updates replace current vectors but preserve history and expire',async()=>{
  const db=openStore(':memory:');
  await indexPage(db,feed,[row],Date.now()-1000);
  const old=await evaluate(phone,i=>retrieve(db,i));
  assert.equal(old.resale,24000);
  assert.equal(old.trained,false);
  await indexPage(db,feed,[{...row,low:22000,high:22000}]);
  assert.equal(current(db).length,1);
  assert.equal(current(db)[0].vector.length,384);
  assert.equal((await evaluate(phone,i=>retrieve(db,i))).resale,22000);
  assert.equal(db.prepare('select count(*) n from price_history').get().n,2);
  assert.equal(current(db,Date.now()+8*86400000).length,0);
  assert.equal((await retrieve(db,{...phone,model:'iPhone 13 Pro'})).benchmark,null);
  await assert.rejects(indexPage(db,feed,[]));
  assert.equal(current(db).length,1);
  db.close();
});
test('Three distinct asks required and median resists a high outlier',async()=>{
  const db=openStore(':memory:');
  const asks=[10000,11000,50000].map((low,i)=>({...row,type:'ask',low,high:low,url:feed.url+i}));
  await indexPage(db,feed,asks.slice(0,1));
  assert.equal((await retrieve(db,phone)).benchmark,null);
  await indexPage(db,feed,asks);
  assert.equal((await retrieve(db,phone)).benchmark.low,11000);
  db.close();
});
test('Battery and PCB weights never turn into per-device payouts',async()=>{
  const db=openStore(':memory:');
  const rows=mandi.parse('NEW DELHI\nCopper\nLaal Maal\n₹1000 /kg\nLi-ion Battery\nEarbud, Powerbank & Small Gadget\n₹273 /kg\nPCB\nSmart Phone-128GB\n₹1200 /kg');
  await indexPage(db,mandi,rows);
  await indexPage(db,retech,retech.parse([['mobile-power-bank','₹10 / piece']]));
  assert.equal((await search(db,'phone circuit board'))[0].type,'component');
  const value=await evaluate({...phone,kind:'power'},i=>retrieve(db,i));
  assert.equal(value.recycling,10);
  assert.equal(value.materials.find(m=>m.metal==='copper').rate,1);
  assert.equal(value.recyclingBasis,'per item');
  db.close();
});
test('Power bank damage overrides working status even offline',async()=>{
  const device={...phone,kind:'power',notes:'cracked case'};
  assert.deepEqual(pricing.quote(device),{risk:true});
  assert.deepEqual(await evaluate(device,()=>assert.fail()),{risk:true});
  assert.deepEqual(await evaluate({...device,notes:'intermittent failure'},()=>assert.fail(),async()=>'major'),{risk:true});
});

test('Board payout uses one current motherboard rate or a share, never both',async()=>{
  const db=openStore(':memory:');
  const sample=[
    {kind:'phone',type:'component',label:'Mobile motherboard',unit:'unit',low:20,high:20},
    ...[['gold',12000,'g'],['silver',150,'g'],['copper',1000,'kg']].map(([metal,low,unit])=>
      ({kind:'*',type:'metal',metal,unit,label:metal,low,high:low}))
  ];
  await indexPage(db,retech,sample);
  const xr={...phone,model:'iPhone XR'};
  const {board}=await evaluate(xr,i=>retrieve(db,i));
  assert.equal(board.buyer.low,20);
  assert.ok(!('vector' in board.buyer));
  assert.ok(Math.abs(board.gross-56.05)<1e-6);
  assert.equal(pricing.boardSettlement(board,'buyer',100,50),-30);
  assert.ok(Math.abs(pricing.boardSettlement(board,'share',50,1)-(board.gross/2-1))<1e-8);
  const keys=pricing.boardReference({kind:'keyboard'},sample);
  assert.equal(keys.buyer,null);
  assert.equal(keys.metals[1].grams,2);
  assert.equal(pricing.boardSettlement(keys,'buyer',40,0),null);
  for(const fee of [-1,Infinity,NaN])assert.equal(pricing.boardSettlement(board,'buyer',0,fee),null);
  for(const share of [-1,101,NaN])assert.equal(pricing.boardSettlement(board,'share',share,0),null);
  assert.equal(pricing.boardReference(xr,current(db,Date.now()+3*86400000)).gross,null);
  assert.equal(pricing.boardReference(xr,current(db,Date.now()+3*86400000)).buyer,null);
  assert.equal((await evaluate({...xr,condition:'Battery risk'},i=>retrieve(db,i))).board,undefined);
  db.close();
});

test('Separate accessory grades reach local quotes without counting total device weight',async()=>{
  const db=openStore(':memory:');
  const rates=retech.parse([
    ['mobile-mixed-electronic-circuit-boards','₹100 / kg'],['non-ferrous-bare-copper-wire','₹800 / kg'],
    ['non-ferrous-copper-winding','₹810 / kg'],['batteries-lithium-ion-battery-pack','₹30 / kg'],
    ['mobile-power-bank','₹10 / piece'],['monitors-usb-cable','₹2 / piece']
  ]);
  assert.equal(rates.length,6);
  await indexPage(db,retech,rates);
  const power=await evaluate({...phone,kind:'power',brand:'Anker',model:'PowerCore 20000'},i=>retrieve(db,i));
  assert.equal(power.recycling,10);
  assert.deepEqual(power.board.lots.map(r=>r.grade).sort(),['mixed','pack']);
  const cable=await evaluate({...phone,kind:'other',model:'USB cable'},i=>retrieve(db,i));
  assert.equal(cable.recycling,2);
  assert.deepEqual(cable.board.lots.map(r=>r.grade),['wire']);
  assert.equal(cable.board.lots[0].low,800);
  assert.equal(cable.board.lots[0].vector,undefined);
  assert.equal(pricing.boardReference({kind:'other',model:'memory card'},rates).lots.length,0);
  assert.equal(pricing.boardReference({kind:'other',model:'unlisted'},rates).lots.length,0);
  assert.equal(retech.parse([['non-ferrous-copper-winding','₹810 / piece']]).length,0);
  db.close();
});
