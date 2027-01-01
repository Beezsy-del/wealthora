import test from 'node:test';
import assert from 'node:assert/strict';
import {readOlx} from '../backend/olx.mjs';
const url='https://www.olx.in/en-in/accessories_c1457/q-airpods-pro-2';
test('OLX reader accepts listing cards and restricts network requests',async()=>{
  const html='<li data-aut-id="itemBox">test</li>';
  assert.equal(await readOlx(url,async(file,args,options)=>{
    assert.equal(file,'curl');
    assert.equal(args.at(-1),url);
    assert.equal(args.includes('--location'),false);
    assert.ok(options.maxBuffer&&options.timeout);
    return {stdout:html+'\n200'};
  }),html);
  await assert.rejects(readOlx('https://example.org/en-in/'),/Unexpected/);
});
test('OLX errors and empty pages never become market records',async()=>{
  for(const status of ['301','403','429','503'])
    await assert.rejects(readOlx(url,async()=>({stdout:'empty\n'+status})),/HTTP/);
  await assert.rejects(readOlx(url,async()=>({stdout:'empty\n200'})),/listing/);
  await assert.rejects(readOlx(url,async()=>{throw {code:28}}),/transport/);
});
