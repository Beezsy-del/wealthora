import {appendFileSync,readFileSync} from 'node:fs';
import {decodeBatch} from './resale-batch.mjs';
import {indexPage} from './market.mjs';
import {openStore} from './store.mjs';

const groups=decodeBatch(process.argv.includes('--cloud')?readFileSync('resale.json','utf8'):process.env.RESALE_BATCH);
const db=openStore();
try{
  if(db.prepare('select 1 from price_index limit 1').get())throw Error('Expected a clean job database');
  for(const {feed,checked,rows} of groups)await indexPage(db,feed,rows,checked);
  for(const source of ['TechEnclave','Sparexo']){
    const count=groups.filter(g=>g.feed.source===source).reduce((n,g)=>n+g.rows.length,0);
    if(process.env.GITHUB_STEP_SUMMARY){
      const result=count?count+' current prices prepared':'No current matches. Prior prices retain their expiry.';
      appendFileSync(process.env.GITHUB_STEP_SUMMARY,'- **'+source+'** — '+result+'\n');
    }
    console.log(count?source+' prices: '+count:'::warning::No matches from '+source+'. Prior prices retain their expiry.');
  }
}finally{db.close()}
