// Cloudflare Web Bot Auth uses the quoted URL form of Signature-Agent.
// Only sign the configured public guides, the key directory and Cloudflare's test.
import {createHash,createPrivateKey,createPublicKey,randomBytes,sign} from 'node:crypto';
import {calculateJwkThumbprint} from 'jose';
import {resaleFeeds} from './resale.mjs';

export const validator='https://crawltest.com/cdn-cgi/web-bot-auth';
const guides=new Set(resaleFeeds.filter(f=>f.source==='TechEnclave').map(f=>f.url));

export async function botIdentity(encoded,origin){
  if(!/^https:\/\/wealthora-price-index\.[a-z0-9-]+\.workers\.dev$/.test(origin))throw Error('Invalid bot directory origin');
  if(typeof encoded!=='string'||!encoded.trim())throw Error('Missing bot key');
  const key=createPrivateKey({key:Buffer.from(encoded,'base64'),format:'der',type:'pkcs8'});
  if(key.asymmetricKeyType!=='ed25519')throw Error('Expected Ed25519 bot key');
  const publicKey=createPublicKey(key).export({format:'jwk'});
  const kid=await calculateJwkThumbprint(publicKey);

  // RFC 9421 signature base. All covered components are fixed by the application.
  function headers(fields,tag){
    const now=Math.floor(Date.now()/1000);
    const nonce=randomBytes(24).toString('base64');
    const components=Object.keys(fields).join(' ');
    const params='('+components+');alg="ed25519";keyid="'+kid+'";nonce="'+nonce+'";tag="'+tag+'";created='+now+';expires='+(now+60);
    const lines=Object.entries(fields).map(([name,value])=>name+': '+value);
    lines.push('"@signature-params": '+params);
    const signature=sign(null,Buffer.from(lines.join('\n')),key).toString('base64');
    return {'Signature-Input':'sig1='+params,Signature:'sig1=:'+signature+':'};
  }
  return {
    publicKey,
    signedDirectory(){
      const body=JSON.stringify({keys:[publicKey]});
      const digest='sha-256=:'+createHash('sha256').update(body).digest('base64')+':';
      const proof=headers({
        '"@authority";req':new URL(origin).host,
        '"content-digest"':digest
      },'http-message-signatures-directory');
      return {body,headers:{...proof,'Content-Digest':digest}};
    },
    requestHeaders(url){
      if(!guides.has(url)&&url!==validator)throw Error('Not a public guide');
      const {host,pathname}=new URL(url);
      const agent=JSON.stringify(origin);
      return {'Signature-Agent':agent,...headers({
        '"@authority"':host,'"@method"':'GET','"@path"':pathname,'"signature-agent"':agent
      },'web-bot-auth')};
    }
  };
}
