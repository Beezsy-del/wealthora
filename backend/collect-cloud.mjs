// Same credential-free collector as the Mac, without a local database or gh login.
import {writeFileSync} from 'node:fs';
import {collect} from './resale-sync.mjs';
import {decodeBatch} from './resale-batch.mjs';

const batch=await collect();
for(const {feed,rows} of decodeBatch(batch))console.log(feed.source,rows.length,rows[0].label,rows[0].low);
writeFileSync('resale.json',batch,{flag:'wx'});
