// One request, same URL and client as production. Never log response content.
import {resaleFeeds} from '../backend/resale.mjs';
import {readResale} from '../backend/resale-reader.mjs';

const feed=resaleFeeds.find(f=>f.source==='TechEnclave');
try{
  const html=await readResale(feed,async (url,options)=>{
    const response=await fetch(url,options);
    console.log('HTTP',response.status,'Cloudflare',response.headers.has('cf-ray'),
      'challenge',response.headers.get('cf-mitigated')==='challenge',
      'retry requested',response.headers.has('retry-after'));
    if(response.status===403){
      const text=await response.clone().text();
      console.log('Cloudflare refusal page',/Sorry, you have been blocked|Cloudflare Ray ID/i.test(text),
        'access policy',/access denied|forbidden|not allowed/i.test(text),
        'Discourse page',/content="Discourse/i.test(text));
    }
    return response;
  });
  console.log('Matched listings',feed.parse(html).length);
}catch(error){console.warn(error.message);process.exitCode=1}
