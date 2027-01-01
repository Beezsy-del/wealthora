import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const run=promisify(execFile);
// On GitHub runners fetch() stalled on OLX even though curl returned the
// same public page. Keep redirect handling strict and bound the whole read.
export async function readOlx(url,request=run){
  const target=new URL(url);
  if(target.origin!=='https://www.olx.in'||target.username||target.password||
     !target.pathname.startsWith('/en-in/')||target.search||target.hash)
    throw Error('Unexpected OLX feed');
  let result;
  try{
    result=await request('curl',['-q','--silent','--show-error','--compressed','--proto','=https',
      '--connect-timeout','6','--max-time','18','--write-out','\\n%{http_code}',target.href],
      {encoding:'utf8',timeout:21000,maxBuffer:6*1024*1024});
  }catch(error){
    if(error.code===28||error.killed)throw Error('OLX transport timeout');
    throw Error('OLX transport failed ('+(error.code??'unknown')+')');
  }
  const split=result.stdout.lastIndexOf('\n');
  const status=result.stdout.slice(split+1);
  if(status!=='200')throw Error('OLX HTTP '+status);
  const html=result.stdout.slice(0,split);
  if(!html.includes('data-aut-id="itemBox'))throw Error('No OLX listing cards');
  return html;
}
