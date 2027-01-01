// Use the published market and shop pages only. No credentials or redirects.
export async function readResale(feed,request=fetch){
  const response=await request(feed.url,{
    redirect:'error',
    headers:{'User-Agent':'WealthoraPriceIndex/1.0 (+https://github.com/Beezsy-del/wealthora)','Accept':'text/html,application/xhtml+xml'},
    signal:AbortSignal.timeout(18000)
  });
  if(!response.ok){
    const reason=response.headers.get('cf-mitigated')==='challenge'?' (challenge)':'';
    await response.body?.cancel();
    throw Error('HTTP '+response.status+reason);
  }
  if(!response.headers.get('content-type')?.includes('text/html'))throw Error('Expected HTML');
  return response.text();
}
