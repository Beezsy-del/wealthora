import {hostedStore,allow} from '../backend/hosted.mjs';
import {search} from '../backend/market.mjs';
export default async function handler(req,res){
  if(!allow(req,res,'POST'))return;
  const text=req.body?.query;
  if(typeof text!=='string'||!text.trim()||text.length>90)return res.status(400).end();
  res.status(200).json(await search(await hostedStore(res),text.trim()));
}
