import {botIdentity} from '../backend/bot-identity.mjs';
import {verifyWorkflow} from '../backend/cloud-auth.mjs';
import {resaleFeeds} from '../backend/resale.mjs';
import {readResale} from '../backend/resale-reader.mjs';
import {collect} from '../backend/resale-sync.mjs';

// The workflow supplies identity only. The collector owns the source allowlist.
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST')return res.status(405).end();
  const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  if(!token)return res.status(401).end();
  try{await verifyWorkflow(token)}
  catch{return res.status(403).end()}
  try{
    const batch=await collectHosted(fetch,process.env.WEALTHORA_BOT_KEY,status=>{
      res.setHeader('X-TechEnclave-Status',status);
    });
    res.setHeader('Content-Type','application/json');
    return res.status(200).end(batch);
  }catch{
    return res.status(503).end('No fresh public matches');
  }
}

// Ten reads, each limited to four seconds, plus one second spacing.
// Give both hosts a turn early, even if a guide is slow.
export async function collectHosted(request=fetch,key,report=()=>{},origin=process.env.WEALTHORA_BOT_ORIGIN){
  const feeds=[resaleFeeds.at(-1),...resaleFeeds.slice(0,-1)];
  let bot;
  if(key){
    try{bot=await botIdentity(key,origin)}
    catch{
      report('invalid-key');
      return collect(feed=>readResale(feed,request,4000),undefined,feeds.filter(f=>f.source==='Sparexo'));
    }
  }
  async function read(feed){
    if(feed.source!=='TechEnclave')return readResale(feed,request,4000);
    return readResale(feed,async (url,options)=>{
      if(bot)Object.assign(options.headers,bot.requestHeaders(url));
      const response=await request(url,options);
      if([401,403,429].includes(response.status)){
        report((bot?'signed':'unsigned')+'-'+response.status);
      }
      return response;
    },4000);
  }
  return collect(read,undefined,feeds,Date.now()+44000);
}
