// Public protocol conformance check. No marketplace access or registration.
import {generateKeyPairSync} from 'node:crypto';
import {botIdentity,validator} from '../backend/bot-identity.mjs';
const key=generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'der'}).toString('base64');
const bot=await botIdentity(key,'https://wealthora-price-index.example.workers.dev');
const response=await fetch(validator,{redirect:'error',signal:AbortSignal.timeout(10000),
  headers:{...bot.requestHeaders(validator),'User-Agent':'WealthoraPriceIndex/1.0 (+https://github.com/Beezsy-del/wealthora)'}});
console.log('Cloudflare test endpoint HTTP',response.status);
if(response.status!==401)throw Error('Expected HTTP 401 for an unregistered test key');
