// Fictional starting resale prices in rupees for the classroom demo.
const phones = {
  Apple: {"iPhone 13": 26000, "iPhone 14": 31000, "iPhone 15": 39000, "iPhone XR": 11000},
  Samsung: {"Galaxy S24 Ultra": 60000, "Galaxy S22": 19000, "Galaxy S23": 26000, "Galaxy A54": 14000},
  Xiaomi: {"Redmi Note 12": 8000, "Redmi Note 13": 10000, "Xiaomi 13 Pro": 23000},
  OnePlus: {"Nord CE 3": 11000, "OnePlus 11": 22000, "OnePlus 12": 30000},
  Realme: {"Narzo 60": 8500, "Realme 11": 9500, "Realme 12": 12000}
};
// Demo prices in INR and material weights in grams. Never treat as offers.
const categories = {
  phone: {name:"Phone", color:"tangerine", models:phones, base:7000, decay:.75,
    grams:{gold:.03,copper:18,aluminium:25,lithium:2},
    intro:"See what you could get for resale, recycling or parts. Then plan a safe handover.",
    check:"Check the screen, cameras and charging port. Back up and erase personal data before resale.",
    recover:"A recycler can separate the battery, copper coils and circuit board for specialist processing."},
  keyboard: {name:"Keyboard", color:"violet", models:{Apple:{"Magic Keyboard for Mac":5000},Logitech:{"MX Keys Mini":3670,"K380":1100,"K120":350},Keychron:{"K2":3600}},base:600,decay:.8,
    grams:{copper:32,aluminium:60,gold:.003},
    intro:"Compare resale and scrap prices, even with broken keys. See what the board could earn after fees.",
    check:"Test each key and list stuck switches. Include the receiver, cable and any spare keycaps.",
    recover:"A repair shop may reuse switches. Ask a scrap buyer what they pay per keyboard, including the board and cable."},
  mouse: {name:"Mouse",color:"cobalt",models:{Apple:{"Magic Mouse":2000},Logitech:{"M185":350,"MX Master 3S":4200},Dell:{"MS116":180}},base:300,decay:.73,
    grams:{copper:8,gold:.002,aluminium:3},
    intro:"Compare resale and recycling prices. See if a faulty switch still leaves value in the parts.",
    check:"Check tracking, clicks and the scroll wheel. Include the USB receiver if it uses one.",
    recover:"A faulty switch may be repairable. A recycler can separate the cable, sensor board and battery if fitted."},
  earbuds: {name:"Earbuds",color:"iris",models:{Apple:{"AirPods Pro 2":7400},boAt:{"Airdopes 141":550},Samsung:{"Galaxy Buds2 Pro":4150,"Galaxy Buds2":2300}},base:850,decay:.63,
    grams:{copper:5,gold:.003,lithium:.25},
    intro:"Compare the price of a working pair with what a recycler may pay for the buds and case.",
    check:"Check both channels and the case. Unpair them, clean as directed by the maker and disclose battery life.",
    recover:"Keep the buds and case intact. A specialist can handle the tiny cells and separate boards and speaker parts."},
  power: {name:"Power bank",color:"ember",models:{Xiaomi:{"Mi 3i 10000 mAh":550},Anker:{"PowerCore 20000":1700}},base:500,decay:.66,
    grams:{copper:20,aluminium:32,lithium:4},
    intro:"Compare resale and recycling prices. Check how to hand over the battery safely.",
    check:"List the rated capacity and known run time. Never test or charge a damaged unit.",
    recover:"Use a battery recycler that accepts sealed power banks. Leave the cells inside for trained staff."},
  other: {name:"Other tech",color:"indigo",models:{},base:null,
    intro:"From a USB cable to a game controller, compare resale and recycling prices for your item.",
    check:"Identify the model and any faults. Remove personal accounts and include matching accessories if safe.",
    recover:"Ask a registered e-waste recycler if they accept this item and whether batteries need special handling."}
};
// Match whole names only. Similar vectors alone cannot make two gadgets comparable.
const otherNames={
  flash:['pen drive usb flash drive','pen drive','pendrive','usb drive','usb flash drive','flash drive'],
  card:['memory card','micro sd card','microsd','microsd card','sd card'],
  ssd:['external ssd','portable ssd','external solid state drive'],
  adapter:['wall charger','phone charger','mobile charger','usb charger'],
  dongle:['usb dongle wireless receiver','usb dongle','wifi dongle','usb wifi adapter','wi fi adapter','usb wireless receiver'],
  hub:['usb hub','usb c hub'],cable:['usb charging cable','usb cable','charging cable','usb c cable'],
  controller:['game controller','gamepad','gaming controller','game pad'],
  microphone:['usb microphone','usb mic'],router:['router','wifi router','wi fi router'],webcam:['webcam','web cam','usb webcam']
};
function otherKey(name){
  const clean=name.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  return Object.keys(otherNames).find(k=>otherNames[k].includes(clean));
}
const storageSizes={'32':'32 GB','64':'64 GB','128':'128 GB','256':'256 GB'};
const otherOptions={
  flash:{label:'Storage capacity',base:'64',values:storageSizes},
  card:{label:'Storage capacity',base:'64',values:storageSizes},
  ssd:{label:'Storage capacity',base:'1024',values:{512:'500–512 GB',1024:'1 TB',2048:'2 TB'}},
  cable:{label:'Cable type',base:'standard',values:{standard:'Standard USB',apple:'Apple or Lightning'}},
  hub:{label:'Hub type',base:'basic',values:{basic:'Basic USB hub',multi:'USB-C or multiport hub'}},
  adapter:{label:'Charger output',base:'20',values:{18:'18 W',20:'20 W',25:'25 W',33:'33 W'}}
};
function otherSpec(tech,value){
  const options=otherOptions[tech];
  if(!options)return '';
  if(value && (typeof value!=='string'||!Object.hasOwn(options.values,value)))throw new TypeError('Unknown comparison');
  return value||options.base;
}

const sampleRates = {gold:8500,copper:.85,aluminium:.22,lithium:1.1};
function hazard(input) {
  return input.condition === "Battery risk" || (input.kind==="power" && (input.condition==="Damaged" || gradeNotes(input.notes)==="major")) ||
    /बैटरी.{0,16}(?:फूल|फूली|गर्म|धुआँ)|(?:battery|batteri).{0,16}(?:phool|ful gay|garam|garm)|battery risk|swollen|scorch|sparking|burst|expand|balloon|inflat|seep|burn|hiss|popped open|\bhot\b|melt|split open|sw[oe]ll|puff|bulg|leak|overheat|smok|on fire|too hot|hot to touch|punctur|bloated|battery.{0,16}damag|damag.{0,16}batter/i.test(input.notes);
}
// Only fixed phrases cross the network. Percentages are policy estimates,
// independent of the model trained on ungraded public ads.
function assessNotes(raw=''){
  const text=raw.toLowerCase().replace(/[’']/g,"'").replace(/-/g,' ')
    .replace(/\b(?:no|without) (?:missing (?:parts?|keys?|earbuds?)|sticky (?:keys?|buttons?)|loose (?:ports?|cables?)|battery drain|cracked (?:screen|display))\b/g,' ')
    .replace(/\b(?:no|without|not|never) (?:any |visible )?(?:broken|cracked|damaged|scratch(?:es)?|scuffs?|dents?|cracks?|damage|faults?|issues?|stick drift|double clicks?)(?:(?: or | and |, )(?:scratches|scuffs|dents|cracks|damage))?\b/g,' ')
    .replace(/\b(?:missing (?:the )?(?:original )?(?:box|packaging|invoice|bill)|(?:box|packaging|invoice|bill) (?:is )?missing|nothing missing)\b/g,' ');
  const result=(grade,signal,label,factor)=>({grade,signal,label,factor});
  if(/\b(?:dead|broken|shattered|crack\w*|won'?t (?:turn on|charge|start)|not (?:working|charging|turning on|powering on)|doesn'?t (?:work|charge|start)|no power|water damage|liquid damage|fails? to (?:charge|start))\b|काम नहीं|kaam nahi|doesn'?t power on|won'?t switch on|no display/.test(text))
    return result('major','broken','Major damage',.2);
  if(/missing (?:a |one |left |right )?(?:earbud|bud|receiver|dongle|charging case|case|essential part)|(?:earbud|bud|receiver|dongle|case) (?:is )?missing|only one (?:earbud|bud)/.test(text))
    return result('major','missing essential part','Missing essential part',.35);
  if(/(?:earbud|bud|speaker|side).{0,15}(?:silent|no sound)|no (?:sound|audio)|silent earbud/.test(text))
    return result('major','silent earbud','Audio failure',.5);
  if(/(?:keys?|space ?bar|buttons?|switch|click|screen).{0,28}(?:fail|unresponsive|intermittent|stop|not respond|doesn.t respond|won.t respond)|unresponsive|double click|stick drift|intermittent fault|disconnects/.test(text))
    return result('major','keys sometimes fail','Control or connection fault',.5);
  if(/loose|muffled|sticky|keys? stick|buttons? stick|bent|missing (?:keycap|cable|charger)|weak battery|battery drain|wears out|worn battery/.test(text))
    return result('minor','loose port','Wear affecting use',.7);
  if(/missing/.test(text))return result('major','broken','Missing part',.2);
  if(/scratch|scuff|\bdents?\b|cosmetic|खरोंच/.test(text))return result('minor','scratches','Cosmetic wear',.85);
  if(raw.trim() && !text.replace(/\b(?:works?|working|fine|perfectly|good|condition|clean|like new|all|ok|and|or|is|but|no box)\b|[.,\s]/g,''))
    return result('clean','clean','No reported damage',1);
  return result('unknown','',raw.trim()?'Unclear fault. Choose a matching fault below.':'',1);
}
function gradeNotes(notes){return assessNotes(notes).grade}
function quote(input, {curves,rates=sampleRates,market,benchmark,scrap,grade=gradeNotes(input.notes)}={}) {
  const {kind,brand,model,age,condition}=input;
  const item=categories[kind];
  if (hazard(input) || grade==="unsafe" || (kind==="power"&&grade==="major")) return {risk:true};
  const fault=assessNotes(input.notes);
  const adjustment=Math.min(condition==="Damaged"?.3:1,grade===fault.grade?fault.factor:grade==="major"?.2:grade==="minor"?.85:1);
  if(kind==="other"){
    const reference=market || benchmark?.low;
    if(!reference&&!scrap)return {manual:true};
    const recycling=scrap?Number(((scrap.low+scrap.high)/2).toFixed(4)):null;
    return {grade,resale:reference?Math.round(reference*adjustment):null,recycling,adjustment,
      reference:reference??null,materials:[],recyclingBasis:scrap?.proxy?'bulk by weight':scrap?'per item':null};
  }
  const listed=Object.hasOwn(item.models,brand) && Object.hasOwn(item.models[brand],model);
  const base=listed ? item.models[brand][model] : item.base;
  let factor=item.decay**age;
  const trained=kind==="phone" && !!curves && !market && !benchmark;
  if (trained) {
    const curve=curves[base<11000?0:base<24000?1:2];
    // Smooth the normalized proxy and limit its influence on the demo rule.
    const month=Math.min(36,age*12);
    const lower=Math.floor(month);
    const proxy=curve[lower]+(curve[Math.min(lower+1,36)]-curve[lower])*(month-lower);
    factor=.8*factor+.2*proxy*item.decay**Math.max(0,age-3);
  }
  const reference=market || Math.round(benchmark?.low ?? base*factor);
  const resale=Math.round(reference*adjustment);
  const materials=Object.entries(item.grams).map(([metal,grams])=>({
    metal,grams,rate:rates[metal],value:grams*rates[metal]*.8
  }));
  const recovery=Math.round(materials.reduce((v,m)=>v+m.value,0)*.6);
  const recycling=scrap ? Math.round((scrap.low+scrap.high)/2) : recovery;
  return {resale,recycling,recyclingBasis:scrap?"per item":"material example",recovery,reference,adjustment,materials,trained,grade,approximate:!listed};
}
if(typeof module!=="undefined") module.exports={otherNames,assessNotes,privateQuote,boardReference,boardSettlement,otherKey,otherOptions,otherSpec,categories,sampleRates,quote,hazard,gradeNotes};

// Board only. The mass references below describe product classes, never a model assay.
// Smartphone medians (section 3.3), Basel computing equipment guidance (table 5).
function boardReference(input,rows){
  const phone=input.kind==='phone',keyboard=input.kind==='keyboard';
  if(!phone&&!keyboard&&input.kind!=='mouse'){
    const type=input.kind==='other'?otherKey(input.model):input.kind;
    const grades=({earbuds:['mixed','winding'],power:['mixed','pack'],cable:['wire'],adapter:['mixed','winding'],
      controller:['mixed','winding'],flash:['mixed'],dongle:['mixed'],ssd:['mixed'],hub:['mixed'],card:[]})[type]||[];
    const lots=rows.filter(r=>(type==='cable'&&r.type==='scrap'&&r.label==='Mixed Cables'&&r.unit==='kg')||r.type==='component'&&r.unit==='kg'&&(
      grades.includes(r.grade)||(['power','earbuds'].includes(type)&&r.label==='Li-ion battery · Earbud, Powerbank & Small Gadget')
    )).map(({vector,...r})=>r);
    const metals=(type==='cable'?['copper','gold']:['gold','copper','silver']).map(metal=>{
      const r=rows.find(row=>row.type==='metal'&&row.metal===metal&&['g','kg'].includes(row.unit));
      if(!r)return {metal};
      const {source,url,published,checked}=r;
      return {metal,source,url,published,checked,rate:r.low/(r.unit==='kg'?1000:1)};
    });
    return {lots,metals};
  }
  const boardGrams=keyboard?10:8;
  const weights=phone?{gold:.004,copper:5.2,silver:.019}:
    {gold:boardGrams*.00007,copper:boardGrams*.20,silver:boardGrams*.0007};
  const {vector,...buyer}=phone&&rows.find(r=>r.type==='component'&&r.kind==='phone'&&
    r.label==='Mobile motherboard'&&r.unit==='unit')||{};
  const metals=Object.entries(weights).map(([metal,grams])=>{
    const r=rows.find(row=>row.type==='metal'&&row.metal===metal&&['g','kg'].includes(row.unit));
    if(!r)return {metal,grams,value:null};
    const rate=r.low/(r.unit==='kg'?1000:1);
    return {metal,grams,rate,value:grams*rate,source:r.source,url:r.url,checked:r.checked,published:r.published};
  });
  const gross=metals.every(m=>m.value!=null)?metals.reduce((sum,m)=>sum+m.value,0):null;
  return {metals,gross,buyer:buyer.label?buyer:null,boardGrams:phone?null:boardGrams};
}
function boardSettlement(board,method,share,fees){
  if(!Number.isFinite(fees)||fees<0||fees>1000000)return null;
  if(method==='buyer')return board?.buyer?board.buyer.low-fees:null;
  if(method!=='share'||board?.gross==null||!Number.isFinite(share)||share<0||share>100)return null;
  return board.gross*share/100-fees;
}

// Only fixed catalogue strings and canonical fault signals cross the tab boundary.
function privateQuote(input){
  const {kind,age,condition}=input;
  const catalog=categories[kind].models;
  const brand=Object.hasOwn(catalog,input.brand)?input.brand:'Unspecified';
  let model=brand!=='Unspecified'&&Object.hasOwn(catalog[brand],input.model)?input.model:'Unspecified';
  const tech=kind==='other'&&otherKey(input.model);
  if(tech)model=otherNames[tech][0];
  const notes=hazard(input)?'battery risk':assessNotes(input.notes).signal;
  return {kind,brand,model,age,condition:hazard(input)?'Battery risk':condition,notes,
    ...(tech?{spec:otherSpec(tech,input.spec)}:{})};
}
function publicTitle(input){
  const d=privateQuote(input);
  if(d.kind==='other'){
    const tech=otherKey(d.model);
    return techTypes[tech]||({router:'Wi-Fi router',microphone:'USB microphone',webcam:'Webcam'})[tech]||'Other tech';
  }
  return [d.brand,d.model].filter(x=>x!=='Unspecified').join(' ')||categories[d.kind].name;
}
