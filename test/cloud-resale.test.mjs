import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT} from 'jose';
import {verifyWorkflow,endpoint} from '../backend/cloud-auth.mjs';
import {fetchCloud} from '../backend/collect-cloud.mjs';
import handler,{collectHosted} from '../api/resale.mjs';
import {resaleFeeds} from '../backend/resale.mjs';
import {decodeBatch} from '../backend/resale-batch.mjs';

test('only the main price workflow can request public reads',async()=>{
  const {privateKey,publicKey}=await generateKeyPair('RS256');
  const claims={repository_id:'1520307653',ref:'refs/heads/main',event_name:'schedule',
    workflow_ref:'Beezsy-del/wealthora/.github/workflows/prices.yml@refs/heads/main'};
  const sign=patch=>new SignJWT({...claims,...patch}).setProtectedHeader({alg:'RS256'})
    .setIssuer('https://token.actions.githubusercontent.com').setAudience(endpoint)
    .setIssuedAt().setExpirationTime('5m').sign(privateKey);
  await verifyWorkflow(await sign({}),publicKey);
  await verifyWorkflow(await sign({event_name:'workflow_dispatch'}),publicKey);
  for(const patch of [{ref:'refs/heads/other'},{event_name:'pull_request'},{repository_id:'12'},{workflow_ref:'checks.yml'}]){
    await assert.rejects(verifyWorkflow(await sign(patch),publicKey),/Untrusted workflow/);
  }
});

test('unauthenticated requests cannot start reads',async()=>{
  const res={setHeader(){},status(code){return {end:()=>code}}};
  assert.equal(await handler({method:'GET'},res),405);
  assert.equal(await handler({method:'POST',headers:{}},res),401);
  assert.equal(await handler({method:'POST',headers:{authorization:'Bearer invalid'}},res),403);
});

test('cloud client uses distinct credentials, rejects redirects, stale prices and errors',async()=>{
  const env={ACTIONS_ID_TOKEN_REQUEST_URL:'https://example.org/id?job=1',ACTIONS_ID_TOKEN_REQUEST_TOKEN:'request'};
  function client(response){
    return fetchCloud(async (url,options)=>{
      assert.equal(options.redirect,'error');
      if(url instanceof URL){
        assert.equal(url.searchParams.get('audience'),endpoint);
        assert.equal(url.searchParams.get('job'),'1');
        assert.equal(options.headers.Authorization,'Bearer request');
        return Response.json({value:'identity'});
      }
      assert.equal(url,endpoint);
      assert.equal(options.headers.Authorization,'Bearer identity');
      return response;
    },env);
  }
  const item={url:resaleFeeds[0].url,checked:Date.now(),prices:[['1',1500,'K380']]};
  assert.deepEqual(JSON.parse(await client(Response.json([item]))),[item]);
  await assert.rejects(client(Response.json([{...item,checked:1}])),/collection time/);
  await assert.rejects(client(new Response('',{status:503})),/HTTP 503/);
});

test('hosted reads retain a valid guide when the other host is blocked',async()=>{
  const calls=[];
  const batch=await collectHosted(async (url,options)=>{
    calls.push(url);
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,undefined);
    if(url!==resaleFeeds[0].url)return new Response('',{status:403});
    return new Response('<section><h2>Live now</h2><li class="pg-row"><a href="/market/items/9">Logitech K380 Keyboard</a><span class="pg-row__price">₹1,500</span></li></section>',{headers:{'Content-Type':'text/html'}});
  });
  assert.equal(calls.length,3);
  assert.equal(decodeBatch(batch)[0].rows[0].low,1500);
});

test('no current matches from either host fails closed',async()=>{
  await assert.rejects(collectHosted(async()=>new Response('',{status:403})),/No fresh resale prices/);
});
