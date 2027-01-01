import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,createPublicKey,verify} from 'node:crypto';
import {botIdentity} from '../backend/bot-identity.mjs';
import directoryHandler from '../api/bot-directory.mjs';
import {collectHosted} from '../api/resale.mjs';
import {resaleFeeds} from '../backend/resale.mjs';
import {verifyTech} from '../backend/verify-tech.mjs';
import {decodeBatch} from '../backend/resale-batch.mjs';

import {serve,path} from '../bot-directory/worker.mjs';
const origin='https://wealthora-price-index.example.workers.dev';
const encoded=generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'der'}).toString('base64');
const guide=resaleFeeds[0].url;
const spare=resaleFeeds.at(-1).url;
function check(headers,lines,key){
  const params=headers['Signature-Input'].slice('sig1='.length);
  const base=[...lines,'"@signature-params": '+params].join('\n');
  const signature=Buffer.from(headers.Signature.slice(6,-1),'base64');
  assert.ok(verify(null,Buffer.from(base),createPublicKey({key,format:'jwk'}),signature));
}

test('signed directory exposes only the public key and binds it to Wealthora',async t=>{
  const prev=process.env.WEALTHORA_BOT_ORIGIN;
  process.env.WEALTHORA_BOT_ORIGIN=origin;
  t.after(()=>{if(prev===undefined)delete process.env.WEALTHORA_BOT_ORIGIN;else process.env.WEALTHORA_BOT_ORIGIN=prev});
  const before=process.env.WEALTHORA_BOT_KEY;
  t.after(()=>{if(before===undefined)delete process.env.WEALTHORA_BOT_KEY;else process.env.WEALTHORA_BOT_KEY=before});
  const headers={};
  const res={setHeader(k,v){headers[k]=v},status(code){return {end:body=>({code,body})}}};
  delete process.env.WEALTHORA_BOT_KEY;
  assert.equal((await directoryHandler({method:'GET'},res)).code,404);
  process.env.WEALTHORA_BOT_KEY=encoded;
  const {body,code}=await directoryHandler({method:'GET'},res);
  assert.equal(code,200);
  const upstream=async url=>{
    assert.equal(url,'https://wealthora-ten.vercel.app/api/bot-directory');
    return new Response(body,{headers});
  };
  const published=await serve(new Request(origin+path),upstream);
  assert.equal(published.status,200);
  assert.equal(published.headers.get('signature'),headers.Signature);
  assert.equal(published.headers.get('signature-input'),headers['Signature-Input']);
  assert.equal(await published.text(),body);
  const head=await serve(new Request(origin+path,{method:'HEAD'}),upstream);
  assert.equal(head.status,200);
  assert.equal(head.body,null);
  assert.equal(head.headers.get('content-digest'),headers['Content-Digest']);
  const incomplete=await upstream('https://wealthora-ten.vercel.app/api/bot-directory');
  incomplete.headers.delete('content-digest');
  assert.equal((await serve(new Request(origin+path),async()=>incomplete)).status,503);
  assert.equal((await serve(new Request(origin+'/other'),upstream)).status,404);
  assert.equal((await serve(new Request('https://other.example'+path),upstream)).status,503);
  const [key]=JSON.parse(body).keys;
  assert.deepEqual(Object.keys(key).sort(),['crv','kty','x']);
  assert.equal(headers['Content-Type'],'application/http-message-signatures-directory+json');
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
  const digest='sha-256=:'+Buffer.from(hash).toString('base64')+':';
  assert.equal(published.headers.get('content-digest'),digest);
  assert.match(headers['Signature-Input'],/^sig1=\("@authority";req "content-digest"\)/);
  check(headers,['"@authority";req: '+new URL(origin).host,'"content-digest": '+digest],key);
});

test('only fixed guides receive short-lived signatures with unique nonces',async()=>{
  const bot=await botIdentity(encoded,origin);
  const headers=bot.requestHeaders(guide);
  assert.throws(()=>bot.requestHeaders(spare));
  assert.throws(()=>bot.requestHeaders(guide+'?other=1'));
  assert.notEqual(headers.Signature,bot.requestHeaders(guide).Signature);
  assert.equal(headers['Signature-Agent'],'"https://wealthora-price-index.example.workers.dev"');
  assert.match(headers['Signature-Input'],/;tag="web-bot-auth"/);
  const [,start,end]=headers['Signature-Input'].match(/;created=(\d+);expires=(\d+)/);
  assert.equal(+end-start,60);
  check(headers,['"@authority": techenclave.com','"@method": GET','"@path": '+new URL(guide).pathname,
    '"signature-agent": '+headers['Signature-Agent']],bot.publicKey);
});

for(const status of [401,403,429])test('signed '+status+' stops TechEnclave and leaves Sparexo independent',async()=>{
  const calls=[],reports=[];
  const batch=await collectHosted(async(url,{headers})=>{
    calls.push(url);
    if(url===spare){
      assert.equal(headers.Signature,undefined);
      const product={'@type':'Product',name:'Anker PowerCore Series 3 20000 mAh Power Bank',offers:{
        url,price:1418,priceCurrency:'INR',availability:'https://schema.org/InStock',priceValidUntil:'2099-01-01'}};
      return new Response('<script type="application/ld+json">'+JSON.stringify(product)+'</script>',{headers:{'Content-Type':'text/html'}});
    }
    assert.ok(headers.Signature);
    return new Response('',{status});
  },encoded,s=>reports.push(s),origin);
  assert.deepEqual(calls,[spare,guide]);
  assert.deepEqual(reports,['signed-'+status]);
  assert.equal(decodeBatch(batch)[0].feed.source,'Sparexo');
});

test('cloud verification requires the same Supabase observation including time and price',async()=>{
  const payload={source:'TechEnclave',url:'https://techenclave.com/market/items/12',low:5500};
  const record={feed:guide,payload,checked:Date.now()};
  const rows=[[record.checked,JSON.stringify(payload),'',guide]];
  const validate=(values,stored)=>verifyTech(values,async()=>Response.json(stored),{MARKET_URL:'https://example.org',MARKET_KEY:'fixture'});
  assert.equal(await validate(rows,[record]),1);
  await assert.rejects(validate([], [record]),/No TechEnclave/);
  for(const patch of [{checked:record.checked-1},{payload:{...payload,low:4000}},{feed:spare}])
    await assert.rejects(validate(rows,[{...record,...patch}]),/Cannot confirm/);
});
