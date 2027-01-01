import {writeFileSync} from 'node:fs';
import {endpoint} from './cloud-auth.mjs';
import {decodeBatch} from './resale-batch.mjs';

export async function fetchCloud(request=fetch,env=process.env){
  const url=new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set('audience',endpoint);
  const auth=await request(url,{
    headers:{Authorization:'Bearer '+env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},
    redirect:'error',signal:AbortSignal.timeout(10000)
  });
  if(!auth.ok)throw Error('GitHub identity unavailable: '+auth.status);
  const {value}=await auth.json();
  if(!value)throw Error('Missing GitHub identity');
  const response=await request(endpoint,{
    method:'POST',headers:{Authorization:'Bearer '+value},
    redirect:'error',signal:AbortSignal.timeout(75000)
  });
  const status=response.headers.get('x-techenclave-status');
  if(['invalid-key','signed-401','unsigned-401','signed-403','unsigned-403','signed-429','unsigned-429'].includes(status)){
    console.warn('::warning::TechEnclave '+status+'. Collection stopped for this source. Check access and bot registration.');
  }
  if(!response.ok)throw Error('Public collector HTTP '+response.status+'. Existing prices keep their original expiry.');
  const batch=await response.text();
  decodeBatch(batch);
  return batch;
}

if(import.meta.main){
  const batch=await fetchCloud();
  writeFileSync('resale.json',batch,{flag:'wx'});
}
