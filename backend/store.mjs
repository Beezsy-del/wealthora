import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import pricing from '../pricing.js';
export function openStore(path=new URL('../wealthora.sqlite',import.meta.url)){
  const db=new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL;");
  db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
  return db;
}
export function lookup(db,{kind,brand,model,age,spec}){
  // Keep the same comparison when the vector model is unavailable.
  if(kind==='other'){
    const tech=pricing.otherKey(model);
    const choice=pricing.otherSpec(tech,spec);
    if(choice)model+=' · '+pricing.otherOptions[tech].values[choice];
  }
  const rows=db.prepare(`select inr from sales where kind=? and brand=? collate nocase and model=? collate nocase
    and age_months between ? and ? and observed_on between date('now','-30 days') and date('now')
    order by observed_on desc limit 51`).all(kind,brand,model,age*12-3,age*12+3);
  const values=rows.map(r=>r.inr).sort((a,b)=>a-b);
  const mid=Math.floor(values.length/2);
  const market=mid>=1 && values.length>=3 ? Math.round((values[mid]+values[values.length-1-mid])/2) : null;
  const rates={...pricing.sampleRates};
  const updated=[];
  for(const key of Object.keys(rates)){
    const row=db.prepare(`select * from rates where metal=? and observed_on between date('now','-7 days') and date('now')
      order by observed_on desc limit 1`).get(key);
    if(row){ rates[key]=row.inr_gram; updated.push(key); }
  }
  return {market,rates,updated,count:market?values.length:0};
}
