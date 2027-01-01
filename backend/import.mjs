import {readFileSync} from 'node:fs';
import {openStore} from './store.mjs';
import pricing from '../pricing.js';
const data=JSON.parse(readFileSync(process.argv[2],'utf8'));
const db=openStore();
function date(day){
  if(new Date(day).toISOString().slice(0,10)!==day || day>new Date().toISOString().slice(0,10)) throw Error('Invalid date');
  return day;
}
db.exec('BEGIN');
try {
  for(const s of data.sales??[]){
    if(!Object.hasOwn(pricing.categories,s.kind) || !Number.isInteger(s.age_months) ||
       !s.source_id || !s.brand || !s.model || [s.brand,s.model].includes('Other')) throw Error('Invalid sale');
    db.prepare('insert into sales values(?,?,?,?,?,?,?)').run(s.source_id,s.kind,s.brand,s.model,s.age_months,s.inr,date(s.observed_on));
  }
  for(const r of data.rates??[]){
    if(!r.source) throw Error('Missing source');
    db.prepare('insert into rates values(?,?,?,?)').run(r.metal,r.inr_gram,r.source,date(r.observed_on));
  }
  db.exec('COMMIT');
} finally { db.close(); }
