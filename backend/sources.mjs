import {phoneFeed} from "./phone-feeds.mjs";
import {exactAccessory,resaleFeeds} from './resale.mjs';
import {otherFeeds} from './other-feeds.mjs';
// Read public Indian prices. No user data enters these fixed source URLs.
const phones=[["Apple", "iPhone 13", "apple-iphone-13-4-gb-128-gb"],
  ["Apple", "iPhone 14", "apple-iphone-14-6-gb-128-gb"],
  ["Apple", "iPhone 15", "apple-iphone-15-6-gb-128-gb"],
  ["Samsung", "Galaxy S24 Ultra", "samsung-galaxy-s24-ultra-5g-12-gb-256-gb"],
  ["Samsung", "Galaxy S22", "samsung-galaxy-s22-5g-8-gb-128-gb"],
  ["Samsung", "Galaxy S23", "samsung-galaxy-s23-5g-8-gb-128-gb"],
  ["Samsung", "Galaxy A54", "samsung-galaxy-a54-5g-8-gb-128-gb"],
  ["Xiaomi", "Redmi Note 12", "xiaomi-redmi-note-12-5g-4-gb-128-gb"],
  ["Xiaomi", "Redmi Note 13", "xiaomi-redmi-note-13-5g-6-gb-128-gb"],
  ["Xiaomi", "Xiaomi 13 Pro", "xiaomi-13-pro-5g-12-gb-256-gb"],
  ["OnePlus", "Nord CE 3", "oneplus-nord-ce-3-5g-8-gb-128-gb"],
  ["OnePlus", "OnePlus 11", "oneplus-11-5g-8-gb-128-gb"],
  ["OnePlus", "OnePlus 12", "oneplus-12-12-gb-256-gb"],
  ["Realme", "Narzo 60", "realme-narzo-60-5g-8-gb-128-gb"],
  ["Realme", "Realme 11", "realme-11-5g-8-gb-128-gb"],
  ["Realme", "Realme 12", "realme-12-5g-6-gb-128-gb"]];
const normal=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const amount=s=>Number(s?.replaceAll(',',''));
const clean=s=>s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replaceAll('&#8377;','₹').replaceAll('&amp;','&').replace(/&nbsp;|\s+/g,' ').trim();
const record=(kind,type,label,low,unit='unit',high=low,extra={})=>({kind,type,label,low,high,unit,...extra});
export function buyback(kind,brand,model,url,variant=''){
  const source=url.includes('cashify')?'Cashify':'Budli';
  return {source,url,parse(html){
    const text=clean(html);
    const offers=[...text.matchAll(/Get Up\s?to\s*₹\s*([\d,]+)(?=\s)/gi)];
    const title=normal(text.split('Online')[0].slice(0,140));
    const identity=normal(brand+' '+(model.startsWith(brand+' ')?model.slice(brand.length):model));
    const match=offers.find(m=>{
      const nearby=normal(text.slice(Math.max(0,m.index-85),m.index));
      return nearby.includes(identity)&&nearby.includes(normal(variant));
    });
    if(!match || !title.includes(identity) || !title.includes(normal(variant))) return [];
    return [record(kind,'ceiling',[model.startsWith(brand+' ')?'':brand,model,variant].filter(Boolean).join(' '),amount(match[1]),'unit',undefined,{brand,model})];
  }};
}
const pages=phones.map(([brand,model,slug])=>{
  const [,ram,storage]=slug.match(/-(\d+)-gb-(\d+)-gb$/);
  return buyback('phone',brand,model,'https://www.cashify.in/sell-old-mobile-phone/used-'+slug,ram+' GB / '+storage+' GB');
});
pages.push(buyback('phone','Apple','iPhone XR','https://www.cashify.in/sell-old-mobile-phone/used-apple-iphone-xr-128-gb','3 GB / 128 GB'));
const buds='https://www.cashify.in/sell-old-earbuds/used-samsung-galaxy-buds';
pages.push(buyback('earbuds','Samsung','Galaxy Buds2 Pro',buds+'-2-pro'));
for(const [kind,brand,model,slug] of [
  ['keyboard','Apple','Magic Keyboard for Mac','apple/apple-magic-keyboard-mac'],
  ['keyboard','Logitech','MX Keys Mini','logitech/logitech-mx-keys-mini'],
  ['mouse','Apple','Magic Mouse','apple/apple-magic-mouse'],
  ['mouse','Logitech','MX Master 3S','logitech/logitech-mx-master-3s']
]) pages.push(buyback(kind,brand,model,'https://budli.in/sell-used-othergadgets/'+slug+'/'));

export const hakimi={source:'HakimiEco · Pune',url:'https://www.hakimieco.in/',parse(html){
  const text=clean(html);
  const rows=[];
  for(const [kind,label,unit] of [['phone','Dead Smartphone','unit'],['mouse','Mouse','unit'],['keyboard','Keyboard','unit'],['other','Mixed Cables','kg'],['other','Router','unit'],['other','Dead Laptop','unit']]){
    const m=text.split(label+' ₹')[1]?.match(/^([\d,]+)\s*[–-]\s*₹([\d,]+)\s*\/(unit|kg)/);
    if(m && m[3]===unit) rows.push(record(kind,'scrap',label,amount(m[1]),unit,amount(m[2])));
  }
  return rows;
}};
export const bullion={source:'IBJA · India',url:'https://ibjarates.com/',parse(html){
  if(!/Gold rates per 10gm & Silver rate per 1kg/i.test(clean(html))) return [];
  // The headline is undated. Use the latest explicitly dated closing row.
  for(const row of html.split('<tr')){
    const date=row.match(/data-label="PM">\s*<strong>(\d{2})\/(\d{2})\/(\d{4})</);
    if(!date) continue;
    const published=date[3]+'-'+date[2]+'-'+date[1];
    return ['Gold','Silver'].flatMap(name=>{
      const raw=row.split('data-label="'+name+' 999">')[1]?.split('<')[0].trim();
      const n=amount(raw);
      return n>0?[record('*','metal',name+' 999 · close',n/(name==='Gold'?10:1000),'g',undefined,{metal:name.toLowerCase(),published})]:[];
    });
  }
  return [];
}};
export const mandi={source:'MetalMandi · New Delhi',url:'https://www.metalmandi.in/scrap-rate',render:true,parse(text){
  if(!text.includes('NEW DELHI')) return [];
  const lines=text.split('\n').map(x=>x.trim());
  const rows=[];
  let section='';
  for(const [i,line] of lines.entries()){
    if(['PCB','Li-ion Battery','Aluminium','Copper','E-waste','Display'].includes(line)){section=line;continue;}
    const price=lines[i+1]?.match(/^₹([\d,.]+)\s*\/kg$/);
    if(!price) continue;
    const put=(kind,type,label,metal)=>rows.push(record(kind,type,label,amount(price[1]),'kg',undefined,{metal}));
    if(section==='Copper' && line==='Laal Maal') put('*','metal','Copper · Laal Maal','copper');
    if(section==='Aluminium' && line==='Heatsink') put('*','metal','Aluminium · heatsink','aluminium');
    if(section==='Li-ion Battery' && ['Smartphone','Earbud, Powerbank & Small Gadget','Laptop'].includes(line))
      put(line==='Smartphone'?'phone':line==='Laptop'?'other':'earbuds,power','component','Li-ion battery · '+line);
    if(section==='PCB' && /^(Smart Phone-|Laptop-|Desktop-)/.test(line))
      put(line.startsWith('Smart')?'phone':'other','component','Circuit board · '+line);
    if(section==='E-waste' && /^E-waste (with|without) accessories$/.test(line)) put('other','scrap',line);
  }
  return rows;
}};
// Restrict asking prices to simple, single-model titles. Never treat them as completed sales.
function asking(kind,brand,model,path,pattern){
  return {source:'OLX India',url:'https://www.olx.in/en-in/'+path,parse(html){
    const rows=[];
    for(const box of html.split('data-aut-id="itemBox').slice(1)){
      const card=box.split('</li>')[0];
      const title=card.match(/data-aut-id="itemTitle">([^<]+)/)?.[1]??'';
      const price=card.match(/data-aut-id="itemPrice">₹\s*([\d,]+)</)?.[1];
      const href=card.match(/href="(\/item\/[\w-]+)"/)?.[1];
      if(!price||!href||!(pattern?pattern.test(title):exactAccessory(title,amount(price))?.model===model)||/new|replica|copy|sealed|case only|fault|broken|combo|pair of|damaged|\+|\&/i.test(title)) continue;
      rows.push(record(kind,'ask',brand+' '+model,amount(price),'unit',undefined,{brand,model,url:'https://www.olx.in'+href}));
    }
    return rows;
  }};
}
export const sources=[hakimi,bullion,mandi,...pages,
  asking('earbuds','Apple','AirPods Pro 2','accessories_c1457/q-airpods-pro-2',/^(?:apple )?airpods pro 2$/i),
  asking('earbuds','Samsung','Galaxy Buds2','accessories_c1457/q-galaxy-buds-2',/^(?:samsung )?galaxy buds ?2$/i),
  asking('keyboard','Logitech','K120','computer-accessories_c1515/q-logitech-k120',/^(?:keyboard logitech k120|logitech k120(?: wired)?(?: usb)? keyboard(?: – good working condition)?)$/i),
  asking('keyboard','Keychron','K2','computer-accessories_c1515/q-keychron-k2',/^keychron k2 wireless mechanical keyboard(?: - mint condition)?$/i),
  asking('mouse','Dell','MS116','computer-accessories_c1515/q-dell-ms116',/^dell ms116 (?:original )?(?:wired )?(?:usb )?(?:optical )?mouse(?: – black| \(black\) dell wire mouse)?$/i),
  asking('mouse','Logitech','M185','computer-accessories_c1515/q-logitech-m185'),
  asking('power','Anker','PowerCore 20000','accessories_c1457/q-anker-powercore'),
  asking('power','Xiaomi','Mi 3i 10000 mAh','accessories_c1457/q-mi-powerbank',/^(?:xiaomi )?mi 3i power ?bank 10,?000\s*mah$/i),
  asking('keyboard','Logitech','K380','computer-accessories_c1515/q-logitech-k380'),
  asking('earbuds','boAt','Airdopes 141','accessories_c1457/q-boat-airdopes-141',/^boat airdopes 141( tws| earbuds| wireless)*$/i)
];

export const retech={source:'ReTech India',url:'https://retechindia.in/',render:'catalogue',parse(cards){
  const catalog={
    'mobile-smartphone':['phone','Smartphone'],
    'monitors-pen-drive':['other','Pen drive','flash'],
    'monitors-wi-fi-adapter':['other','USB Wi-Fi adapter','dongle'],
    'monitors-usb-cable':['other','USB cable','cable'],
    'monitors-usb-hub':['other','USB hub','hub'],
    'monitors-external-ssd':['other','External SSD','ssd'],
    'audio-video-game-controller':['other','Game controller','controller'],
    'mobile-mobile-charger':['other','Mobile wall charger','adapter'],
    'networking-wi-fi-router':['other','Wi-Fi router','router'],
    'monitors-webcam':['other','Webcam','webcam'],
    'monitors-microphone':['other','Microphone','microphone'],
    'monitors-keyboard':['keyboard','Keyboard'],
    'monitors-mouse':['mouse','Mouse'],
    'mobile-power-bank':['power','Power bank'],
    'mobile-earphones':['earbuds','Earphones (category proxy)'],
    'computers-motherboard':['other','Desktop motherboard'],
    'computers-processor':['other','Desktop processor'],
    'servers-server-processor':['other','Server processor'],
    'laptops-laptop-processor':['other','Laptop processor'],
    'mobile-mobile-motherboard':['phone','Mobile motherboard']
  };
  // Buyer prices for separately graded materials. Never apply these to total device mass.
  const bulk={
    'mobile-mixed-electronic-circuit-boards':['earbuds,power,other','Circuit board · Mixed electronics','mixed'],
    'non-ferrous-bare-copper-wire':['other','Bare copper wire','wire'],
    'non-ferrous-copper-winding':['earbuds,other','Copper winding','winding'],
    'batteries-lithium-ion-battery-pack':['power,other','Lithium-ion battery pack','pack']
  };
  return cards.flatMap(([key,value])=>{
    if(Object.hasOwn(bulk,key)){
      const [kind,label,grade]=bulk[key],m=value?.match(/^₹([\d,]+)\s*\/\s*kg$/);
      return m?[record(kind,'component',label,amount(m[1]),'kg',undefined,{grade})]:[];
    }
    if(!Object.hasOwn(catalog,key)) return [];
    const [kind,label,tech]=catalog[key];
    const m=value?.match(/^₹([\d,]+)\s*\/\s*piece$/);
    return m?[record(kind,/processor|motherboard/.test(key)?'component':'scrap',label,amount(m[1]),'unit',undefined,{tech,proxy:kind==='earbuds'})]:[];
  });
}};
sources.unshift(retech);

sources.push(...otherFeeds,...resaleFeeds,
  asking('mouse','Logitech','M185','computer-accessories_c1515/q-m185'),
  asking('keyboard','Logitech','K380','computer-accessories_c1515/q-k380'),
  asking('power','Anker','PowerCore 20000','accessories_c1457/q-anker-power-bank'));
for(const [brand,model,slug] of [...phones,['Apple','iPhone XR','xr-128-gb']]){
  sources.push(phoneFeed(brand,model,Number(slug.match(/-(\d+)-gb$/)[1])));
}
