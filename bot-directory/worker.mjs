// Only serve the public directory. No key, external URL input, or marketplace traffic.
export const path='/.well-known/http-message-signatures-directory';
export const mime='application/http-message-signatures-directory+json';
const upstream='https://wealthora-ten.vercel.app/api/bot-directory';

export async function serve(request,read=fetch){
  const url=new URL(request.url);
  if(url.pathname!==path||url.search)return new Response(null,{status:404});
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
  try{
    const response=await read(upstream,{redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok||response.headers.get('x-directory-origin')!==url.origin||
      response.headers.get('content-type')?.split(';')[0]!==mime||
      !response.headers.has('signature')||!response.headers.has('signature-input'))
      return new Response(null,{status:503});
    const headers=new Headers({'Content-Type':mime,'Cache-Control':'no-store'});
    for(const field of ['signature','signature-input'])headers.set(field,response.headers.get(field));
    // Support rollout while the previous Vercel release is still serving.
    if(response.headers.has('content-digest'))headers.set('Content-Digest',response.headers.get('content-digest'));
    return new Response(request.method==='HEAD'?null:response.body,{headers});
  }catch{return new Response(null,{status:503})}
}

export default {fetch:request=>serve(request)};
