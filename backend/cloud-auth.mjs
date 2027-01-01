import {createRemoteJWKSet,jwtVerify} from 'jose';

export const endpoint='https://wealthora-ten.vercel.app/api/resale';
const issuer='https://token.actions.githubusercontent.com';
const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks'));

export async function verifyWorkflow(token,key=keys,ref='refs/heads/main'){
  const {payload}=await jwtVerify(token,key,{
    issuer,audience:endpoint,algorithms:['RS256'],requiredClaims:['exp','iat'],maxTokenAge:'5m'
  });
  const workflow='Beezsy-del/wealthora/.github/workflows/prices.yml@'+ref;
  if(payload.repository_id!=='1520307653'||payload.workflow_ref!==workflow||
    payload.ref!==ref||!['schedule','workflow_dispatch'].includes(payload.event_name))
    throw Error('Untrusted workflow');
}
