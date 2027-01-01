import {hostedStore,allow} from '../backend/hosted.mjs';
import {current} from '../backend/market.mjs';
export default async function handler(req,res){
  if(!allow(req,res,'GET'))return;
  res.status(200).json(current(await hostedStore(res)).map(({vector,...item})=>item));
}
