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
    const batch=await collectHosted();
    res.setHeader('Content-Type','application/json');
    return res.status(200).end(batch);
  }catch{
    return res.status(503).end('No fresh public matches');
  }
}

// Ten reads, each limited to four seconds, plus one second spacing.
// Give both hosts a turn early, even if a guide is slow.
export function collectHosted(request=fetch){
  const feeds=[resaleFeeds.at(-1),...resaleFeeds.slice(0,-1)];
  return collect(feed=>readResale(feed,request,4000),undefined,feeds,Date.now()+44000);
}
