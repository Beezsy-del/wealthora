import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {modelAssets} from '../tools/mesh-assets.mjs';

const assets=modelAssets();
const originals=runInNewContext(readFileSync('sculpts.js','utf8')+';shells');
function loader(fetch){
  return runInNewContext(assets.get('model-loader.js')+
    '\n;({modelFiles,modelReady,loadParts,loadedModels})',
    {fetch,navigator:{},AbortSignal,DecompressionStream,Uint8Array,Response});
}

test('All seven production files recover every sample and original coordinate',async()=>{
  const {loadParts,loadedModels,modelFiles}=loader(path=>new Response(assets.get(path)));
  await Promise.all([loadParts('mouse'),loadParts('mouse','master'),loadParts('earbuds'),
    loadParts('earbuds','buds'),loadParts('other','controller')]);
  assert.equal(loadedModels.size,Object.keys(originals).length);
  for(const [id,original] of Object.entries(originals)){
    const data=loadedModels.get(id);
    assert.deepEqual(Array.from(data.slice(0,4)),Array.from(original.slice(0,4)));
    assert.deepEqual(Buffer.from(data[4]),Buffer.from(original[4],'base64'),id);
    assert.match(modelFiles[id].path,/^geometry\/[a-z]+-[a-f0-9]{16}\.bin$/);
  }
});

test('Home phone and procedural shapes need no downloads. Buds share case requests.',async()=>{
  const calls=[];
  const {loadParts}=loader(path=>{calls.push(path);return new Response(assets.get(path))});
  for(const key of ['phone','keyboard','power','other'])await loadParts(key);
  await loadParts('mouse','magicMouse');
  assert.equal(calls.length,0);
  await Promise.all([loadParts('earbuds'),loadParts('earbuds','budsPro'),loadParts('earbuds')]);
  await loadParts('earbuds','buds');
  assert.equal(calls.length,4);
  assert.equal(new Set(calls).size,4);
});

test('Failed downloads never cache a partial mesh and can be retried',async()=>{
  let count=0;
  const {loadParts,modelReady}=loader(path=>new Response(++count===1?assets.get(path).subarray(0,100):assets.get(path)));
  await assert.rejects(loadParts('mouse'));
  assert.equal(modelReady('mouse'),false);
  await loadParts('mouse');
  assert.equal(modelReady('mouse'),true);
  assert.equal(count,2);
});

test('Recently displayed brands can be reused while homepage buffers leave the cache',()=>{
  const {meshCache,takeMesh}=runInNewContext(assets.get('model-loader.js')+
    '\n;({meshCache,takeMesh})',{navigator:{}});
  const mesh={vertices:new Float32Array(3),indices:new Uint16Array(3)};
  for(const id of ['mouse/master','mouse/magicMouse','mouse/'])meshCache.set(id,mesh);
  assert.equal(takeMesh('mouse','master'),mesh);
  assert.equal(takeMesh('mouse'),mesh);
  assert.deepEqual([...meshCache.keys()],['mouse/magicMouse','mouse/master']);
  assert.equal(takeMesh('mouse','master'),mesh);
});
