import test from 'node:test';
import assert from 'node:assert/strict';
import {buybackHistory} from '../backend/buyback-history.mjs';
import {evaluate} from '../api/quote.mjs';
import data from '../backend/buyback-bands.json' with {type:'json'};
import evaluation from '../backend/buyback-evaluation.json' with {type:'json'};

const phone={kind:'phone',brand:'Apple',model:'iPhone 13',age:2,condition:'Working',notes:''};
test('Published brackets remain separate by period and exact model',()=>{
  const [recent,earlier]=buybackHistory(phone);
  assert.deepEqual(recent.ranges,[{from:15000,to:20000},{from:20000,to:30000}]);
  assert.match(recent.source,/\.pdf#page=16$/);
  assert.deepEqual(earlier.ranges,[{from:30000,to:45000}]);
  assert.deepEqual(buybackHistory({...phone,model:'iPhone XR'})[0].ranges,[{from:null,to:10000}]);
  assert.equal(buybackHistory({...phone,model:'iPhone 14'}).length,1);
  for(const patch of [{brand:'Samsung'},{kind:'keyboard'},{model:'iPhone 13 Mini'}])
    assert.deepEqual(buybackHistory({...phone,...patch}),[]);
});
test('Seller brackets cannot alter current prices, confidence or safety',async()=>{
  const quote=await evaluate(phone,()=>({benchmark:{type:'ceiling',low:12345}}));
  assert.equal(quote.buybackHistory.length,2);
  assert.equal(quote.resale,12345);
  assert.equal(quote.matches,0);
  assert.equal(quote.insights.count,0);
  assert.deepEqual(await evaluate({...phone,condition:'Battery risk'}),{risk:true});
});
test('Evaluation counts reported chart entries only',()=>{
  const rows=data.periods.flatMap(p=>p.bands.flat());
  assert.equal(rows.length,42);
  assert.equal(evaluation.distinctModels,new Set(rows).size);
  assert.equal(evaluation.refitEntries,rows.length);
  assert.equal(evaluation.individualPayments,0);
  assert.equal(evaluation.servePredictions,false);
});
