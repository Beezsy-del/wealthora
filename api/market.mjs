import {hostedStore,allow} from '../backend/hosted.mjs';
import {current} from '../backend/market.mjs';
export default function handler(req,res){
  if(!allow(req,res,'GET'))return;
  res.status(200).json(current(hostedStore()).map(({vector,...item})=>item));
}
