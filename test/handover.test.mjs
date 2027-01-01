import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=['pricing.js','gear.js','handover.js'].map(file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')).join('\n');
const {branches,directions,prepSteps,techTypes}=runInNewContext(source+'\n;({branches,directions,prepSteps,techTypes})');

test('each store has a source and Google Maps directions in Bengaluru',()=>{
  assert.ok(branches.some(b=>b.sell)&&branches.some(b=>!b.sell));
  for(const b of branches){
    assert.ok(b.lat>12.978&&b.lat<13.075&&b.lon>77.51&&b.lon<77.626);
    assert.equal(new URL(directions(b)).hostname,'www.google.com');
    assert.equal(new URL(directions(b)).searchParams.get('destination'),b.lat+','+b.lon);
    assert.equal(new URL(b.source).hostname,b.sell?'www.cashify.in':'store.croma.com');
    assert.match(b.phone.replaceAll(' ',''),/^(?:\+91\d{10}|080\d{8})$/);
  }
});

test('all Other tech options have actionable steps and storage gets privacy guidance',()=>{
  for(const [key,model] of Object.entries(techTypes)){
    const steps=prepSteps({kind:'other',model});
    assert.ok(steps.length>=3);
    assert.ok(steps.every(([title,note])=>title&&note));
    if(['card','flash','ssd'].includes(key)){
      assert.match(steps.flat().join(' '),/Back up.*secure erase/);
    }
  }
});

const {priceGap}=runInNewContext(source+'\n;({priceGap})',{money:n=>'₹'+n.toLocaleString('en-IN')});
test('a comparison uses the nearer endpoint of a recycling range',()=>{
  assert.match(priceGap(1500,20,50,true),/limit is ₹1,450 above the top/);
  assert.match(priceGap(10,20,50),/₹10 below the bottom/);
  for(const n of [20,35,50])assert.match(priceGap(n,20,50),/within/);
});
test('offer comparisons preserve ties, missing data and sub-paisa values',()=>{
  assert.match(priceGap(0,0,0,false,true),/Your offer matches/);
  assert.match(priceGap(0,.005,.005,false,true),/less than ₹0.01 below/);
  assert.match(priceGap(null,12,12),/Only one/);
  assert.match(priceGap(159,null,null),/Only one/);
});

const {recoveryRates,lotValue}=runInNewContext(source+'\n;({recoveryRates,lotValue})');
test('whole items, loose boards and metal benchmarks have independent prices',()=>{
  const keyboard={type:'scrap',kind:'keyboard',unit:'unit',label:'Keyboard',low:20,high:50};
  const board={type:'component',label:'Circuit board · Laptop',unit:'kg',low:720,high:720};
  const gold={type:'metal',label:'Gold',unit:'g',low:8000,high:8000};
  const rows=[keyboard,board,gold,{...keyboard,label:'Router',kind:'other'}];
  for(const [basis,rate,qty,low,high] of [['unit',keyboard,10,200,500],['board',board,250,180,180],['metal',gold,.001,8,8]]){
    const found=recoveryRates(rows,{kind:'keyboard'},basis);
    assert.equal(found.length,1);
    assert.equal(found[0],rate);
    assert.deepEqual([...lotValue(rate,qty)],[low,high]);
  }
  assert.equal(recoveryRates(rows,{kind:'other',model:'Router'},'unit').length,1);
  assert.equal(recoveryRates(rows,{kind:'other',model:'Unknown'},'unit').length,0);
  assert.equal(recoveryRates([{...keyboard,label:'Dead keyboard'}],{kind:'keyboard',condition:'Working'},'unit').length,0);
  for(const size of [0,-1,1.5,NaN,Infinity,1000001])assert.equal(lotValue(keyboard,size),null);
});

test('Handover privacy instructions apply to intact and recovery routes',()=>{
  for(const parts of [true,false]){
    const samsung=prepSteps({kind:'phone',brand:'Samsung',model:'Galaxy S24 Ultra'},parts).flat().join(' ');
    assert.match(samsung,/Smart Switch.*eSIM.*Remove account.*General management.*Factory data reset.*Delete all.*welcome screen/);
    assert.match(prepSteps({kind:'phone',brand:'Apple'},parts).flat().join(' '),/Apple Watch.*Find My.*Erase All Content/);
    for(const key of ['flash','ssd','card'])assert.match(prepSteps({kind:'other',model:techTypes[key]},parts).flat().join(' '),/secure erase.*Verify.*destruction/);
  }
});
test('Pricing and downloaded plans exclude arbitrary user text',()=>{
  const {privateQuote,publicTitle}=runInNewContext(source+'\n;({privateQuote,publicTitle})');
  for(const kind of ['phone','other']){
    const input={kind,brand:'Private Name',model:'Private Device',condition:'Damaged',age:3,notes:'Private ID 88888888 cracked display'};
    assert.doesNotMatch(JSON.stringify(privateQuote(input))+publicTitle(input),/Private|8888/);
    assert.equal(privateQuote(input).notes,'broken');
  }
  for(const [type,model] of Object.entries(techTypes)){
    if(type==='custom')continue;
    const data=privateQuote({kind:'other',model,notes:'',age:1,condition:'Working'});
    assert.notEqual(data.model,'Unspecified');
  }
});
