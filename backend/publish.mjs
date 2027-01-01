import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const {MARKET_URL,MARKET_KEY,MARKET_WRITE_TOKEN}=process.env;
const rows=JSON.parse(gunzipSync(readFileSync(new URL('./prices.json.gz',import.meta.url))));
const items=rows.map(([checked,payload,vector,feed])=>{
  const bytes=Uint8Array.from(Buffer.from(vector,'base64'));
  return {feed,checked,payload:JSON.parse(payload),embedding:JSON.stringify([...new Float32Array(bytes.buffer)])};
});
const body=JSON.stringify({items});
if(process.argv.includes('--dry-run')){
  console.log('Dry run. Prepared',items.length,'public prices. No database write.');
  process.exit(0);
}
if(!MARKET_URL||!MARKET_KEY||!MARKET_WRITE_TOKEN)throw Error('Missing publisher configuration');
const response=await fetch(MARKET_URL+'/rest/v1/rpc/publish_market',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(45000),
  headers:{apikey:MARKET_KEY,'x-market-write':MARKET_WRITE_TOKEN,'Content-Type':'application/json'},
  body
});
if(!response.ok)throw Error('Publication failed '+response.status+' '+(await response.text()).slice(0,150));
console.log('Published prices',await response.json());
