import {resaleFeeds,resaleRow} from './resale.mjs';

export function compact(row){
  return row.type==='openbox'?[row.model,row.low,row.validUntil]:
    [row.url.split('/').at(-1),row.low,row.kind==='other'?row.label:row.model];
}

export function decodeBatch(input,now=Date.now()){
  if(!input||Buffer.byteLength(input)>60000)throw Error('Invalid resale batch size');
  const groups=JSON.parse(input);
  if(!Array.isArray(groups)||!groups.length)throw Error('No fresh resale prices');
  const seen=new Set();
  const valid=groups.map(({url,checked,prices})=>{
    const feed=resaleFeeds.find(f=>f.url===url);
    if(!feed||seen.has(feed)||!Array.isArray(prices)||!prices.length)throw Error('Invalid resale feed');
    seen.add(feed);
    if(!Number.isSafeInteger(checked)||checked>now||now-checked>6*3600000)throw Error('Invalid collection time');
    const ids=new Set();
    const rows=prices.map(fields=>{
      const row=Array.isArray(fields)&&fields.length===3&&resaleRow(feed,fields,checked);
      if(!row||ids.has(row.url))throw Error('Invalid or duplicate resale price');
      ids.add(row.url);
      return row;
    });
    return {feed,checked,rows:rows.filter(row=>!row.validUntil||Date.parse(row.validUntil+'T23:59:59+05:30')>=now)};
  }).filter(group=>group.rows.length);
  if(!valid.length)throw Error('All offers expired in transit');
  return valid;
}
