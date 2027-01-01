import {botIdentity} from '../backend/bot-identity.mjs';

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(!['GET','HEAD'].includes(req.method))return res.status(405).end();
  if(!process.env.WEALTHORA_BOT_KEY)return res.status(404).end();
  try{
    const bot=await botIdentity(process.env.WEALTHORA_BOT_KEY,process.env.WEALTHORA_BOT_ORIGIN);
    res.setHeader('X-Directory-Origin',process.env.WEALTHORA_BOT_ORIGIN);
    const {body,headers}=bot.signedDirectory();
    for(const [name,value] of Object.entries(headers))res.setHeader(name,value);
    res.setHeader('Content-Type','application/http-message-signatures-directory+json');
    return res.status(200).end(req.method==='HEAD'?undefined:body);
  }catch{return res.status(503).end()}
}
