// Reference capacities match the buyback page used by the quote UI.
// Only an unambiguous model and capacity are eligible. No seller text is saved.
export function phoneFeed(brand,model,storage){
  const name=model.replace(/^Galaxy /,'');
  const q=(brand==='Apple'||model.startsWith(brand)?'':brand+' ')+name;
  const url='https://www.olx.in/en-in/mobiles_c1411/q-'+q.toLowerCase().replaceAll(' ','-')+'-'+storage+'-gb';
  const expected=name.toLowerCase().replace(/^(realme|xiaomi) /,'').replaceAll(' ','');
  const maker=brand.toLowerCase();
  const allowed=/\b(?:apple|samsung|galaxy|xiaomi|realme|5g|ram|rom|storage|good|great|condition|excellent|mint|clean|neat|working|for|sale|black|blue|green|white|pink|grey|gray|silver|purple|red|titanium|colour|color|indian|india|variant|bill|with|box|charger|battery|health|bh|original|all|accessories|only|warranty|months?|old|used|very|no|scratches|dents|perfect|full|set)\b/g;
  return {url,source:'OLX India',phoneAsk:true,parse(html){
    const rows=[];
    for(const part of html.split('data-aut-id="itemBox').slice(1)){
      const card=part.split('</li>')[0];
      const title=card.match(/data-aut-id="itemTitle">([^<]+)/)?.[1]?.toLowerCase();
      const low=Number(card.match(/data-aut-id="itemPrice">₹\s*([\d,]+)</)?.[1].replaceAll(',',''));
      const path=card.match(/href="(\/item\/[\w-]+-iid-\d+)"/)?.[1];
      if(!path||/\d{9}/.test(path.split('-iid-')[0])||!title||!(low>=1000&&low<300000)||/[+&@]|\d{8}|\b(?:new|clone|replica|broken|repair|damaged|parts|accessories only|box only|only box|non working|not working)\b/.test(title))continue;
      const slugBrand=path.match(/-used-(iphone|apple|samsung|realme|redmi|xiaomi|oneplus|oppo|vivo|nokia|poco|motorola|google|honor|infinix)-/i)?.[1].toLowerCase();
      if(slugBrand&&(({iphone:'apple',redmi:'xiaomi'})[slugBrand]||slugBrand)!==maker)continue;
      let text=title.replace(/[-,()_/|]/g,' ').replace(/\bi phone/g,'iphone').replace(/\bone plus/g,'oneplus').replace(/\s+/g,' ').trim();
      if(!text.includes(maker)&&!['Apple','Samsung','Xiaomi'].includes(brand))continue;
      if(brand==='Samsung'&&!/samsung|galaxy/.test(text))continue;
      if(brand==='Xiaomi'&&!/xiaomi|redmi/.test(text))continue;
      const capacity=new RegExp('\\b'+storage+'\\s*gb\\b');
      if(!capacity.test(text)||/\b(?:4g|clone|not|faulty|crack|locked|refurbished)\b/.test(text)||/\b(?:apple|samsung|xiaomi|realme)\b/g.test(text.replaceAll(maker,'')))continue;
      text=text.replace(capacity,' ').replace(/\b(?:4|6|8|12|16)\s*gb\b/g,' ').replace(/\b(?:[6-9]\d|100)\s*%/g,' ');
      if(text.replace(allowed,'').replace(/\s/g,'')!==expected)continue;
      rows.push({kind:'phone',brand,model,storage,type:'ask',label:(model.startsWith(brand)?model:brand+' '+model)+' '+storage+' GB',unit:'unit',low,high:low,url:'https://www.olx.in'+path});
    }
    return rows;
  }};
}
