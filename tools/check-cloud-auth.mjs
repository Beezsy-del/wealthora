// Branch rehearsal only. Use GitHub's real identity provider and a simulated
// collector response. The production API must reject the branch identity.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {verifyWorkflow,endpoint} from '../backend/cloud-auth.mjs';
import {fetchCloud} from '../backend/collect-cloud.mjs';
import {resaleFeeds} from '../backend/resale.mjs';

const ref=process.env.GITHUB_REF;
assert.ok(ref?.startsWith('refs/heads/')&&ref!=='refs/heads/main');
const batch=await fetchCloud(async (url,options)=>{
  if(url!==endpoint)return fetch(url,options);
  const token=options.headers.Authorization.slice(7);
  await verifyWorkflow(token,undefined,ref);
  await assert.rejects(verifyWorkflow(token),/Untrusted workflow/);
  console.log('Verified GitHub identity and confirmed branch is denied. Using sample prices for dry run.');
  const checked=Date.now();
  return Response.json([
    {url:resaleFeeds[0].url,checked,prices:[['1',1200,'K380']]},
    {url:resaleFeeds.at(-1).url,checked,prices:[['PowerCore 20000',1400,'2099-01-01']]}
  ]);
});
writeFileSync('resale.json',batch,{flag:'wx'});
