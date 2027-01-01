// Public fixed searches only. Match individual titles rather than page headings.
const computer='computer-accessories_c1515',mobile='accessories_c1457',disk='hard-disk-printers-monitors_c1509';
const games='games-entertainment_c93';
const searches={
  flash:[[computer,'64gb-pendrive','32gb-pendrive','256gb-pendrive','pendrive','pen-drive']],
  card:[[mobile,'64gb-memory-card','128gb-memory-card','32gb-memory-card','256gb-memory-card','32gb-sd-card','sd-card','micro-sd-card']],
  ssd:[[disk,'external-ssd','portable-ssd'],[computer,'external-ssd']],
  dongle:[[computer,'usb-dongle','wifi-adapter']],
  hub:[[computer,'usb-hub','usb-c-hub']],
  adapter:[[mobile,'20w-charger','33w-charger','18w-charger','25w-charger']],
  cable:[[mobile,'usb-cable','type-c-cable']],
  controller:[[games,'gamepad'],[computer,'gamepad']],
  router:[[computer,'wifi-router']],
  microphone:[[computer,'usb-microphone']],
  webcam:[[computer,'webcam']]
};
const criteria={
  flash:[/\b(?:pen\s*drive|flash drive)\b/,/card|multimeter|hdd|ssd|laptop|ps4/],
  card:[/\b(?:memory card|(?:micro\s*)?sd(?:xc|hc)?(?: card)?)\b/,/reader|compactflash|camera|mobile phone|adapter|keypad|ram|graphic|pendrive|headphone/],
  ssd:[/\b(?:external|portable)\b.*\b(?:ssd|solid state drive)\b|\bssd (?:external|portable)\b/,/enclos|case only|laptop|hdd|hard disk|hardisk|desktop|internal/],
  dongle:[/\b(?:wi[ -]?fi|usb|tp[ -]?link).*\b(?:dongle|adapt[eo]r)\b|\bdongle.*\busb\b/,/otg|audio|vga|displayport|charger|converter|airtel|jio|modem|[345]g\b|lte|ethernet|router|mouse|pc |keyboard|hdmi|jabra|bluetooth|sim card/],
  hub:[/\busb\b.*\bhub\b/,/monitor|mouse|keyboard|cable|laptop|display screen/],
  adapter:[/\b(?:18|20|25|33)\s*w(?:att)?\b.*\b(?:charger|adapt[eo]r)\b|\b(?:charger|adapt[eo]r)\b.*\b(?:18|20|25|33)\s*w(?:att)?\b/,/magsafe|qi2|cover|cable|wire|cord|watch|power ?bank|car charger|earphone/],
  cable:[/\b(?:usb|type[ -]?c)\b.*\bcable\b|\bcable.*\b(?:usb|type[ -]?c)\b/,/charger|adabtor|adapt[eo]r|headph|ear|headphone|hdmi|aux|hub|watch|airpod|laptop|extension|printer|audio|converter|ethernet|display/],
  controller:[/\b(?:game ?pad|gaming controller)\b/,/console|r36s|steering|ps[345] with|keyboard|mic |wheel|trigger|mobile phone/],
  router:[/\bwi[ -]?fi.*router\b|\brouter.*wi[ -]?fi\b/,/mesh|dongle|extender|backup|phone|\bsim\b|\b4g\b|with router/],
  microphone:[/\busb.*\bmic(?:rophone)?\b|\bmic(?:rophone)?.*usb/,/webcam|camera|keyboard|headphone|headset|speaker|gamepad|stand only/],
  webcam:[/\bweb ?cam\b/,/capture|monitor|laptop with|stand only|desktop|keyboard/]
};
const exclude=/\b(?:new|unused|unopened|sealed|replica|copy|faulty|broken|defective|damaged|combo|bundle|multiple|wanted|wholesale|bulk|set of|pack of|two|pair|free|not working|spares|repair|without|not used|parts|pieces|pcs)\b|[+&]|\d\s*pcs|https?:|\d{9}/;
export function otherListing(tech,title,price,url){
  const text=title.toLowerCase().replaceAll('&amp;','&').replace(/\s+/g,' ').trim();
  const [match,block]=criteria[tech];
  if(!price||exclude.test(text)||!match.test(text)||block.test(text))return;
  if(tech==='dongle'&&!/wi[ -]?fi|wireless|mbps|tp[ -]?link|wlan/.test(text))return;
  const storage=['flash','card','ssd'].includes(tech);
  const sizes=[...text.matchAll(/\b(\d+)\s*(gb|tb)\b/g)];
  if(storage && sizes.length!==1)return;
  const gb=storage?Number(sizes[0][1])*(sizes[0][2]==='tb'?1024:1):null;
  if(storage && !(tech==='ssd'?[250,256,500,512,1000,1024,2000,2048]:[16,32,64,128,256,512]).includes(gb))return;
  const capacity=gb?({250:256,500:512,1000:1024,2000:2048}[gb]||gb):null;
  let spec=capacity?String(capacity):'';
  if(tech==='adapter'){
    const watts=[...new Set(Array.from(text.matchAll(/\b(\d+)\s*w(?:att)?\b/g),m=>m[1]))];
    if(watts.length!==1)return;
    spec=watts[0];
  }
  if(tech==='hub')spec=/hdmi|dock|multi.?port|ethernet|[5-9] ?-?in|usb[ -]?c\b|type[ -]?c/.test(text)?'multi':'basic';
  if(tech==='cable')spec=/apple|i ?phone|light(?:n)?ing|lightening/.test(text)?'apple':'standard';
  return {spec,kind:'other',tech,type:'ask',label:title.trim(),low:price,high:price,unit:'unit',capacity,url};
}
export const otherFeeds=Object.entries(searches).flatMap(([tech,groups])=>groups.flatMap(([category,...terms])=>terms.map(term=>({
  source:'OLX India',tech,url:'https://www.olx.in/en-in/'+category+'/q-'+term,
  parse(html){
    const rows=[];
    for(const box of html.split('data-aut-id="itemBox').slice(1)){
      const card=box.split('</li>')[0];
      const title=card.match(/data-aut-id="itemTitle">([^<]+)/)?.[1];
      const price=card.match(/data-aut-id="itemPrice">₹\s*([\d,]+)</)?.[1];
      const href=card.match(/href="(\/item\/[\w-]+)"/)?.[1];
      if(!title||!price||!href)continue;
      const row=otherListing(tech,title,Number(price.replaceAll(',','')),'https://www.olx.in'+href);
      if(row)rows.push(row);
    }
    return rows;
  }
}))));
