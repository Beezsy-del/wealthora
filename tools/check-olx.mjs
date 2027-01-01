// One public feed, no publishing credentials, no listing content in logs.
import {sources} from '../backend/sources.mjs';
import {execFileSync} from 'node:child_process';
const feed=sources.find(f=>f.source==='OLX India');
const start=Date.now();
try {
  const response=await fetch(feed.url,{redirect:'error',signal:AbortSignal.timeout(22000)});
  console.log('HTTP',response.status,'headers after',Date.now()-start,'ms');
  if(response.ok)console.log('Matches',feed.parse(await response.text()).length);
}catch(error){
  console.warn(error.name,error.cause?.code||error.message,Date.now()-start);
  try{
    execFileSync('curl',['--silent','--show-error','--max-time','25','-o','/dev/null','-w','DNS %{time_namelookup} connect %{time_connect} TLS %{time_appconnect} first byte %{time_starttransfer} HTTP %{http_code} total %{time_total}\\n',feed.url],{stdio:'inherit'});
  }catch{console.log('OLX unreachable from this runner')}
}
