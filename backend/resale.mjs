import {otherListing} from './other-feeds.mjs';
// Match a whole product, not a substring of a newer model or a bundle.
const targets=[
  ['mouse','Logitech','M185',/\b(?:logitech|logi)\b/,/\bm\s?185\b/,/\b(?:wireless|optical|mouse|usb|receiver|with|nano|2\.4ghz|black|grey|gray|red|blue)\b/g],
  ['keyboard','Logitech','K380',/\b(?:logitech|logi)\b/,/\bk\s?380\b/,/\b(?:wireless|bluetooth|multi ?device|keyboard|keywords|compact|black|white|graphite|rose|pink|grey|gray)\b/g],
  ['power','Anker','PowerCore 20000',/\banker\b/,/\bpower ?core\b/,/\b(?:portable|charger|power ?bank|black|white)\b/g]
];
export function exactAccessory(title,price){
  let text=title.toLowerCase().replace(/[-–—(),]/g,' ').replace(/\s+/g,' ').trim();
  for(const [kind,brand,model,maker,number,words] of targets){
    if(!maker.test(text)||!number.test(text))continue;
    if(kind==='mouse'&&/receiver/.test(text)&&!(/\bmouse\b/.test(text)&&/with (?:usb |nano )?receiver/.test(text)))return;
    if(kind==='power'){
      if(!/\b20 ?000(?: ?mah)?\b/.test(text))return;
      text=text.replace(/\b20 ?000(?: ?mah)?\b/,'');
    }
    // Only a trailing amount that agrees with the card can be removed.
    text=text.replace(/\s*@\s*₹?\s*(\d+)$/, (s,n)=>Number(n)===price?'':s);
    const extra=text.replace(maker,'').replace(number,'').replace(words,'')
      .replace(/\b(?:used|in good condition|excellent condition|working|for sale)\b/g,'').trim();
    if(!extra)return {kind,brand,model};
  }
}
const guides=[
  ['keyboard','peripherals-accessories/keyboards'],
  ['mouse','peripherals-accessories/mice-pointing-devices'],
  ['power','mobile-devices/mobile-accessories'],
  ['earbuds','audio-video-equipment/headphones-headsets'],
  ['phone','mobile-devices/smartphones'],
  ['other','networking-equipment/routers',['router']],
  ['other','peripherals-accessories/cables-adapters',['cable','adapter','hub','dongle']],
  ['other','computer-components/storage-devices',['flash','card','ssd']],
  ['other','video-games-consoles/gaming-accessories',['controller']]
];
// Additional pre-owned devices appear in the guide only. Do not substitute
// them for a device from the form with a similar name.
const models=[
  ['keyboard','Logitech','MX Mechanical Mini',/^logitech mx mechanical mini(?: \(tactile\))?$/i],
  ['keyboard','Logitech','MX Keys Mini',/^logitech mx keys mini(?: keyboard)?$/i],
  ['keyboard','Logitech','K120',/^logitech k120(?: wired)?(?: usb)? keyboard$/i],
  ['mouse','Logitech','Lift',/^logitech lift vertical ergonomic mouse$/i],
  ['mouse','Logitech','MX Master 3S',/^logitech mx master 3s(?: wireless)?(?: mouse)?$/i],
  ['earbuds','Apple','AirPods Pro 2',/^apple airpods pro 2$/i],
  ['earbuds','Samsung','Galaxy Buds2',/^samsung galaxy buds ?2$/i],
  ['earbuds','Oppo','Enco Air5 Pro',/^oppo enco air5 pro$/i],
  ['phone','Apple','iPhone 15',/^apple iphone 15 128gb(?: blue| black| pink| yellow| green)?$/i]
];
export function liveListings(html,category,types=[]){
  const section=html.split(/<h2[^>]*>Live now<\/h2>/i)[1]?.split('</section>')[0]||'';
  const rows=[];
  for(const card of section.matchAll(/<li class="pg-row">([\s\S]*?)<\/li>/g)){
    const [,path,title]=card[1].match(/href="(\/market\/items\/\d+)">([^<]+)<\/a>/)||[];
    const low=Number(card[1].match(/class="pg-row__price">₹([\d,]+)</)?.[1].replaceAll(',',''));
    if(!title||!(low>0))continue;
    if(category==='other'){
      if(/\band\b|[&+]|\b(?:parts|only|damaged|lot|as is|untested)\b/i.test(title))continue;
      const choices=types.map(t=>otherListing(t,title,low,'https://techenclave.com'+path)).filter(Boolean);
      if(choices.length===1)rows.push(choices[0]);
      continue;
    }
    let item=exactAccessory(title,low);
    const found=models.find(([kind,,,rule])=>kind===category&&rule.test(title));
    if(found)item={kind:found[0],brand:found[1],model:found[2]};
    if(item?.kind!==category)continue;
    rows.push({...item,type:'ask',label:item.brand+' '+item.model+(category==='phone'?' 128 GB':''),low,high:low,unit:'unit',url:'https://techenclave.com'+path});
  }
  return rows;
}
export const resaleFeeds=guides.map(([category,path,types])=>({
  source:'TechEnclave',url:'https://techenclave.com/market/price-guide/'+path,tech:types?.[0],parse:html=>liveListings(html,category,types)
}));
const spareUrl='https://www.sparexo.com/shop/anker-series-3-power-bank-20000-mah';
resaleFeeds.push({source:'Sparexo',url:spareUrl,parse(html){
  for(const [,block] of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)){
    let product;
    try{product=JSON.parse(block)}catch{continue}
    if(product['@type']!=='Product'||product.name!=='Anker PowerCore Series 3 20000 mAh Power Bank')continue;
    const offer=product.offers,low=Number(offer?.price);
    if(offer?.url!==spareUrl||offer.priceCurrency!=='INR'||offer.availability!=='https://schema.org/InStock'||
      !(low>0)||!(Date.parse(offer.priceValidUntil+'T23:59:59+05:30')>=Date.now()))continue;
    return [{kind:'power',brand:'Anker',model:'PowerCore 20000',type:'openbox',url:spareUrl,label:product.name,
      low,high:low,unit:'unit',validUntil:offer.priceValidUntil}];
  }
  return [];
}});
