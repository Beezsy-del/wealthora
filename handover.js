// Branch coordinates are from the operators' store listings and directions.
// Map queries contain only the selected branch coordinates.
const branches=[
  {name:"Croma · New BEL Road",address:"Plot 20, Samarth, New BEL Road, Jaladarsini Layout, Mathikere, Bengaluru 560054",phone:"+91 63663 86645",lat:13.032022,lon:77.569864,
    source:"https://store.croma.com/croma-new-bel-road-electronics-retail-and-repair-shop-mathikere-bengaluru-263681/Contact-Us"},
  {name:"Croma · Yeshwanthpur",address:"Brigade Deccan Heights, Yeshwantpur, Bengaluru 560022",phone:"+91 99000 17141",lat:13.026718,lon:77.544817,
    source:"https://store.croma.com/croma-bangalore-yeshwanthpur-electronics-retail-and-repair-shop-yeshwantpur-bengaluru-343185/Home"},
  {name:"Cashify · Mantri Mall",sell:true,address:"2nd floor, Mantri Mall, Sampige Road, Malleshwaram, Bengaluru 560003",phone:"080 6945 6296",lat:12.9913553,lon:77.5705479,
    source:"https://www.cashify.in/offline-stores/cashify-store-mantri-mall-in-bengaluru"},
  {name:"Cashify · Sahakar Nagar",sell:true,address:"325/8, BT Pura, F Block, Sahakar Nagar, Bengaluru 560064",phone:"080 4568 0454",lat:13.0638084,lon:77.5897625,
    source:"https://www.cashify.in/offline-stores/cashify-store-sahakar-nagar-in-bengaluru"}
];
function directions(branch){
  return 'https://www.google.com/maps/dir/?api=1&destination='+branch.lat+','+branch.lon;
}
function deviceType(input){
  return input.kind==='other'?otherKey(input.model||''):input.kind;
}
function dataDevice(input){
  return ['phone','flash','card','ssd','router','dongle','earbuds','keyboard','mouse','controller'].includes(deviceType(input))||!deviceType(input);
}
function prepSteps(input,parts=false){
  const type=deviceType(input);
  const steps=[];
  if(type==='phone'){
    const samsung=input.brand==='Samsung',apple=input.brand==='Apple';
    steps.push(['Back up and check your files', (samsung?'Use Smart Switch or Settings → Accounts and backup. ':apple?'Use an iCloud backup or an encrypted computer backup. ':'Use the backup tool in Settings. ')+
      'Open photos and contacts on another device. Check chats, private folders and authenticator codes separately. Move work data only with permission.']);
    steps.push(['Move your phone number','Activate your number on the new phone and test calls and sign-in codes. Keep the physical SIM and any memory card. '+
      (samsung?'After transfer, go to Settings → Connections → SIM manager, select the old eSIM and remove it.':apple?'After transfer, choose to erase the old eSIM during reset.':'After transfer, remove the old eSIM in network settings if supported.')+' Ask your carrier if unsure.']);
    steps.push(['Unlink your accounts',samsung?
      'Go to Settings → Accounts and backup → Manage accounts. Select each Google account → Remove account, then confirm. Select the Samsung account → Remove account → Sign out. Enter credentials yourself.':
      apple?'Unpair your Apple Watch. In Settings, tap your name and sign out of your Apple Account. Follow the Find My prompts. Avoid deleting synced photos by hand.':
      'In Settings, open Accounts or Passwords & accounts. Remove each Google account and sign out of the maker’s account. Ask your administrator to release any work profile.']);
    steps.push(['Erase the old phone', (samsung?
      'Open Settings → General management → Reset → Factory data reset. Review the list, tap Reset, enter your screen lock privately, then Delete all.':
      apple?'Go to Settings → General → Transfer or Reset iPhone → Erase All Content and Settings. Follow the prompts on your own screen.':
      'Search Settings for “Erase all data” or “Factory data reset”. Follow the maker’s instructions. Resetting network settings alone leaves your files in place.')+
      ' This permanently removes local data. Check your backup first. Cloud copies are separate.']);
    steps.push(['Check the welcome screen','Wait for restart. Leave the phone at setup without signing back in. If a previous owner’s account is required or you cannot confirm the reset, stop. Contact the maker with proof of ownership. Never share a passcode or verification code.']);
  }else if(['flash','ssd','card'].includes(type)){
    steps.push(['Back up your files','Copy the files to another drive. Open some copies and verify the backup before erasing anything.'],
      ['Use a supported secure erase','Use the maker’s erase or sanitize tool for this exact drive and connection. Deleting files or quick formatting can leave data behind. Some cards, USB drives and adapters lack a reliable erase option.'],
      ['Verify the erase','Check the tool’s success report. An empty folder alone proves little. If erasure fails or is unsupported, keep the drive or arrange witnessed destruction with a specialist and request a certificate.']);
  }else{
    const specific={
      keyboard:['Clear saved profiles','Remove Bluetooth pairings and clear stored macros with the maker’s software. Pack the receiver.'],
      mouse:['Forget paired devices','Remove the mouse from Bluetooth settings. Reset onboard profiles in the maker’s app and include its receiver.'],
      earbuds:['Unlink and reset both buds','Remove them from Find My or the maker’s account first. Forget the Bluetooth pairing. Use the maker’s reset instructions for your model and keep the charging case with the buds.'],
      power:['Check the casing','Read the capacity on the label. Stop if the pack is hot, swollen or leaking. Do not charge or open it.'],
      controller:['Clear pairings','Forget the controller on your console or computer. Clear saved profiles using its companion app.'],
      adapter:['Check the label','Note the wattage marked W. Keep the charger closed and do not plug in damaged equipment.'],
      hub:['Disconnect attached devices','Eject connected drives in the operating system. Remove memory cards, receivers and cables.'],
      cable:['Check both ends','Note the connector types and any exposed wire. Keep it unplugged and do not strip the insulation.'],
      dongle:['Remove linked devices','Forget paired devices. Remove any SIM or memory card. Check the maker’s reset instructions for a network dongle.'],
      router:['Back up settings you need','Check with your network provider before resetting a rented router. Record the settings you need privately.']
    };
    steps.push(specific[type]||['Check for personal data','Remove cards, accounts and saved settings. If it stores data, follow the maker’s erase instructions and verify completion before handover.']);
    if(type==='router')steps.push(['Reset the router','Disconnect the network cable. Follow the manufacturer’s factory reset instructions. Verify old Wi-Fi names and account settings are gone.']);
  }
  steps.push([parts?'Ask for a recovery quote':'Confirm the handover',
    'Call first. State the item and fault. Ask who receives it, whether they accept one item, how they handle data and whether the price covers the whole item or just parts.']);
  if(parts)steps.push(['Confirm removal fees','Request the payout in writing after removal, processing and pickup. Ask what happens to leftover parts. Decline if the costs exceed your limit.']);
  steps.push(['Keep the device intact','Leave removal to trained staff. Request a dated receipt naming the recipient and agreed amount. Keep passwords, ID copies and recovery codes private.']);
  return steps;
}

function mapPermission(allow){
  const frame=byId('branchMap'),button=byId('loadMap');
  button.setAttribute('aria-pressed',allow);
  button.textContent=allow?'Close Google Maps':'Load Google Maps';
  frame.hidden=!allow;
  if(allow)showBranchMap();
  else frame.removeAttribute('src');
}
function showBranchMap(){
  const frame=byId('branchMap');
  if(frame.hidden||byId('directory').hidden||byId('next').hidden||!frame.dataset.location)return;
  const url='https://maps.google.com/maps?q='+frame.dataset.location+'&z=19&output=embed';
  if(frame.getAttribute('src')!==url)frame.src=url;
}
// The highlighted estimate drives the next action, the checklist and the download.
const destinations={
  resale:['Plan my sale','Prepare to sell'],
  recycling:['Plan recycling','Prepare to recycle'],
  board:['Plan parts recovery','Recover the parts'],
  review:['Plan a price check','Get a firm quote'],
  risk:['View safety guidance','Battery safety first']
};
function selectedRoute(){
  const route=byId('result').dataset.route||'review';
  byId('planAction').firstChild.textContent=destinations[route][0]+' ';
  return route;
}
let enterPlan,planDevice;
function connectPlan(input){
  const identity=JSON.stringify([input.kind,input.brand,input.model]);
  if(planDevice!==identity)byId('cannotErase').checked=false;
  planDevice=identity;
  let lastRoute;
  selectedRoute();
  enterPlan=()=>{
    const route=selectedRoute();
    // Reopening the same choice preserves the checklist and selected location.
    if(lastRoute!==route){
      preparePlan(input,route);
      lastRoute=route;
    }
    const card=byId(route);
    const line=byId('planEstimate');
    line.hidden=!['resale','recycling','board'].includes(route);
    line.textContent=line.hidden?'':route==='board'?byId('boardRoute').querySelector('strong').textContent:
      card.querySelector('strong').textContent+' · '+card.querySelector('small').textContent;
  };
}
function journeyHeading(id,label){
  const word=document.createElement('span');
  const split=label.lastIndexOf(' ')+1;
  word.textContent=label.slice(split);
  byId(id).replaceChildren(label.slice(0,split),word);
}
function preparePlan(input,route){
  const risk=route==='risk',boardMode=route==='board',sell=route==='resale';

  const page=byId('next'),tasks=page.querySelector('.tasks');
  const title=publicTitle(input);
  const phone=input.kind==='phone';
  const privateSale=sell&&!phone;
  const includeResale=phone&&!boardMode;
  byId('buyerGuide').hidden=true;
  byId('directoryHeading').textContent=boardMode?'Recycling drop-offs':sell?'Phone buyers':route==='recycling'?'Recycling stores':'Nearby options';
  page.querySelector('.verifyPlace').hidden=sell;
  if(privateSale){
    byId('buyerDraft').textContent='I’d like to sell my '+title+' ('+input.condition.toLowerCase()+'). '+(input.age>0?'It’s '+input.age+(input.age===1?' year':' years')+' old.':'It’s less than a year old.')+' Can you quote a price after inspection, including any fees?';
    const copy=byId('copyDraft');
    copy.textContent='Copy message';
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(byId('buyerDraft').textContent);
        copy.textContent='Message copied';
      }catch{copy.textContent='Select the message above to copy it'}
    };
  }
  byId('planModel').textContent=title+' · '+input.condition;
  page.classList.toggle('risk',risk);
  page.classList.remove('complete');
  byId('orbitFill').style.strokeDashoffset=100;
  byId('continuePlan').onclick=null;
  journeyHeading('prepare',destinations[route][1]);
  byId('batteryAdvice').hidden=!risk&&input.kind==='other'&&['flash','ssd','card','cable','adapter','hub'].includes(otherKey(input.model));
  byId('batteryText').textContent=risk?safety:'If a battery is swollen or damaged, stop using and charging it. Contact the manufacturer for safe handling advice. Keep batteries out of household bins.';
  byId('planSummary').textContent=risk?'Contact the manufacturer before moving the device.':'';
  for(const id of ['directory','continuePlan','planFoot'])byId(id).hidden=risk;
  byId('prepList').querySelector('.planHeading').hidden=tasks.hidden=risk;
  tasks.replaceChildren();
  const map=byId('branchMap');
  mapPermission(false);
  byId('loadMap').onclick=()=>mapPermission(map.hidden);
  delete map.dataset.location;
  byId('places').replaceChildren();
  byId('savePlan').onclick=null;
  const locate=byId('locate'),distance=byId('localDistance');
  locate.onclick=null;locate.disabled=false;
  distance.textContent='Distances stay in this tab. Your browser may use a location provider.';
  byId('scrapQuote').querySelector('details').open=false;
  const hold=byId('cannotErase');
  const wasHeld=!risk&&dataDevice(input)&&hold.checked;
  hold.checked=wasHeld;hold.onchange=null;
  byId('holdAdvice').hidden=!wasHeld;
  byId('eraseHelp').hidden=risk||!dataDevice(input);
  byId('scrapQuote').hidden=risk;
  byId('prepList').hidden=risk;
  byId('planSwitch').hidden=risk;
  byId('pickup').hidden=true;
  resetPickup();
  byId('doorstep').hidden=true;
  byId('doorTab').onclick=null;
  byId('doorLink').removeAttribute('href');
  byId('mapOptions').open=false;
  byId('batteryAdvice').open=risk;
  byId('batteryAdvice').querySelector('summary').textContent=risk?'Safe handling':'Battery safety';
  if(risk)return;
  const steps=prepSteps(input,boardMode);
  if(sell){
    steps[steps.length-2]=['Confirm your resale price','Describe any faults and included accessories. Agree on a final figure after inspection. Verify payment in your own account before releasing the item.'];
    steps[steps.length-1]=['Keep a receipt','Record the item, agreed price, date and buyer. Never share unlock codes or account passwords.'];
  }
  const source=byId('eraseSource');
  const [label,url]=phone?(input.brand==='Samsung'?['Samsung reset guide','https://www.samsung.com/in/support/mobile-devices/perform-a-factory-reset-on-samsung-galaxy-device/']:
    input.brand==='Apple'?['Apple handover guide','https://support.apple.com/en-in/109511']:
    ['Android reset guide','https://support.google.com/android/answer/6088915']):['Storage erasure guidance','https://csrc.nist.gov/pubs/sp/800/88/r2/final'];
  const pairing=['dongle','earbuds','keyboard','mouse','controller'].includes(deviceType(input));
  source.hidden=pairing;
  byId('holdLabel').textContent=pairing?'I can’t verify account or pairing removal':'I can’t verify the erase';

  byId('holdAdvice').textContent=pairing?'Keep your device. Ask the maker how to unlink accounts and clear pairings. Do not share passwords or one-time codes.':byId('holdAdvice').dataset.erase;
  source.textContent=label+' ↗';source.href=url;
  byId('scrapName').textContent=({keyboard:'Sell a keyboard for scrap',mouse:'Sell a mouse for scrap'})[input.kind]||'Get a scrap quote';
  const type=input.kind==='other'?otherKey(input.model):input.kind;
  byId('scrapQuote').querySelector('p').textContent=['keyboard','mouse','cable'].includes(type)
    ?'Zolopik lists keyboards, mice and cables. Ask if they’ll collect a single item.'
    :'Ask Zolopik if they buy this item in Bengaluru and whether pickup costs extra.';
  byId('scrapEnquiry').textContent='Do you buy '+title+' ('+input.condition.toLowerCase()+') in Bengaluru? What would I receive after collection fees?';
  if(boardMode){
    byId('scrapName').textContent='Ask about material recovery';
    byId('scrapQuote').querySelector('p').textContent='Check whether Zolopik accepts a single device for parts and what fees apply.';
    byId('scrapEnquiry').textContent='Can you recover parts from my '+title+'? What will I get after removal, processing and pickup?';
  }
  const action=byId('continuePlan');
  let selected=0;
  const guide=byId('guideTab'),options=byId('optionsTab'),rail=byId('taskRail');
  const prev=byId('prevTask'),next=byId('nextTask');
  const destination=privateSale?'Find a buyer':boardMode?'Recovery options':sell?'Phone buyers':'Nearby options';
  options.textContent=destination;
  let current=0;
  const door=byId('doorTab'),doorLink=byId('doorLink');
  const phoneService=phone&&!boardMode&&route!=='review';
  const provider=phoneService?'Cashify':'Zolopik';
  doorLink.textContent='Check '+provider+(phoneService&&sell?' resale':' recycling')+' ↗';
  doorLink.href=phoneService?'https://www.cashify.in/'+(sell?'sell-old-mobile-phone-in-bangalore':'recycle-old-mobile-phone'):
    'https://zolopik.com/services/sell-e-waste-online/';
  let doorstep=false;
  function changeView(pickup,home=false){
    if((pickup||home)&&hold.checked)return;
    doorstep=home;
    guide.setAttribute('aria-pressed',!pickup&&!home);
    options.setAttribute('aria-pressed',pickup);
    door.setAttribute('aria-pressed',home);
    byId('doorstep').hidden=!home;
    byId('pickup').hidden=!pickup;
    byId('prepList').hidden=pickup||home;
    if(!pickup)mapPermission(false);
    byId('visitTitle').textContent=home?'My doorstep plan':privateSale?'Your resale plan':boardMode?'Your recovery plan':branches[selected].name;
  }
  door.onclick=()=>changeView(false,true);
  guide.onclick=()=>changeView(false);
  options.onclick=()=>changeView(true);
  changeView(false);
  byId('mapOptions').ontoggle=()=>{if(!byId('mapOptions').open)mapPermission(false)};
  rail.replaceChildren();
  for(const [i,[title,hint]] of steps.entries()){
    const row=document.createElement('div');
    row.className='taskRow';
    row.innerHTML='<input type="checkbox" hidden><h2></h2><p></p>';
    row.querySelector('h2').textContent=title;
    row.querySelector('p').textContent=hint;
    tasks.append(row);
    const jump=document.createElement('button');
    jump.title=title;
    jump.onclick=()=>showTask(i);
    rail.append(jump);
  }
  const rows=[...tasks.children],checks=rows.map(row=>row.firstChild);
  function showTask(index){
    current=index;
    rows.forEach((row,i)=>{
      row.hidden=i!==current;
      const chip=rail.children[i];
      chip.setAttribute('aria-label', (i+1)+'. '+steps[i][0]+(checks[i].checked?', done':''));
      chip.classList.toggle('done',checks[i].checked);
      chip.setAttribute('aria-current',i===current?'step':'false');
    });
    prev.disabled=current===0;
    next.disabled=current===rows.length-1;
    byId('stepNumber').textContent='Task '+(index+1)+' of '+rows.length;
    action.disabled=hold.checked;
    action.textContent=checks[index].checked?'Undo ✓':'Mark done ✓';
    if(!reduceMotion.matches)rows[index].animate([{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:260});
  }
  prev.onclick=()=>showTask(current-1);
  next.onclick=()=>showTask(current+1);
  const progress=()=>{
    const done=checks.filter(box=>box.checked).length;
    const complete=!hold.checked&&done===steps.length;
    byId('taskCount').textContent=done+' done';
    byId('orbitFill').style.strokeDashoffset=100-100*done/steps.length;
    byId('planSummary').textContent=hold.checked?'Paused · Keep your device':complete?'✓ Checklist complete':'';
    door.disabled=options.disabled=hold.checked;
    byId('directory').hidden=hold.checked||privateSale;
    byId('planFoot').hidden=hold.checked;
    byId('scrapQuote').hidden=hold.checked||sell;
    byId('buyerGuide').hidden=hold.checked||!privateSale;
    byId('boardPlan').hidden=hold.checked||!boardMode;
    if(hold.checked)changeView(false);
    page.classList.toggle('complete',complete);
    byId('visitTitle').textContent=doorstep?'My doorstep plan':privateSale?'Your resale plan':boardMode?'Your recovery plan':branches[selected].name;
    byId('visitDetail').textContent='Private file · Delete on shared devices';
    showTask(current);
  };
  action.onclick=()=>{
    const box=checks[current];
    box.checked=!box.checked;
    const unfinished=checks.findIndex(c=>!c.checked);
    if(box.checked&&unfinished!==-1)current=unfinished;
    progress();
    if(unfinished===-1){
      changeView(true);
      options.focus({preventScroll:true});
      byId('planSwitch').scrollIntoView({block:'nearest',behavior:reduceMotion.matches?'instant':'smooth'});
    }
  };
  hold.onchange=()=>{
    if(hold.checked){for(const box of checks)box.checked=false;current=0}
    byId('holdAdvice').hidden=!hold.checked;
    progress();
  };
  const filters=[...page.querySelectorAll('[data-service]')];
  page.querySelector('.filters').hidden=route!=='review'||!includeResale;
  const controls=[];
  for(const [i,branch] of branches.entries()){
    if(branch.sell&&!includeResale)continue;
    const row=document.createElement('div');
    row.innerHTML='<button class="branch"><span>'+(i+1)+'</span>'+branch.name+'<small>'+(branch.sell?'Phone resale':'Recycling')+'</small></button>'+
      '<div class="branchInfo"><p>'+branch.address+'</p><div><a href="'+directions(branch)+'">Directions ↗</a><a href="tel:'+branch.phone.replaceAll(' ','')+'">'+branch.phone+'</a><a href="'+branch.source+'">Source ↗</a></div></div>';
    for(const link of row.querySelectorAll('a[href^="https"]')){link.target='_blank';link.rel='noopener noreferrer'}
    const button=row.firstElementChild;
    byId('places').append(row);
    button.onclick=()=>choose(i);
    controls.push({i,row,button,service:branch.sell?'sell':'recycle'});
  }
  function choose(id){
    selected=id;
    const branch=branches[id];
    map.dataset.location=branch.lat+','+branch.lon;
    map.title='Google Maps · '+branch.name;
    byId('mapLink').href='https://www.google.com/maps/search/?api=1&query='+map.dataset.location;
    byId('mapLink').textContent=branch.name+' on Google Maps ↗';
    showBranchMap();
    for(const {i,row,button} of controls){

      button.setAttribute('aria-expanded',i===id);
      row.lastElementChild.hidden=i!==id;
    }
    let number=0;
    for(const c of controls)if(!c.row.hidden)c.button.firstChild.textContent=++number;
    const current=controls.find(c=>c.i===id);
    if(current.km!=null)distance.textContent=current.km.toFixed(1)+' km away in a straight line';
    progress();
  }
  // Use the position once to compute distances, without sending it to a server.
  function nearest(){
    const visible=controls.filter(c=>!c.row.hidden);
    return visible.reduce((best,c)=>c.km<best.km?c:best).i;
  }
  locate.onclick=function requestPosition(){
    locate.disabled=true;
    distance.textContent='Checking distance…';
    const fail=()=>{
      if(locate.onclick!==requestPosition||page.hidden||hold.checked){locate.disabled=false;return;}
      locate.disabled=false;
      distance.textContent='Location unavailable. Choose a store below.';
    };
    if(!navigator.geolocation)return fail();
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(locate.onclick!==requestPosition||page.hidden||hold.checked){locate.disabled=false;return;}
      locate.disabled=false;
      const rad=Math.PI/180;
      for(const c of controls){
        const b=branches[c.i],lat=coords.latitude*rad;
        const a=Math.sin((b.lat*rad-lat)/2)**2+Math.cos(lat)*Math.cos(b.lat*rad)*Math.sin((b.lon-coords.longitude)*rad/2)**2;
        c.km=12742*Math.asin(Math.sqrt(Math.min(1,a)));
        c.button.lastChild.textContent=(b.sell?'Phone resale':'Recycling')+' · '+c.km.toFixed(1)+' km';
      }
      choose(nearest());
    },fail,{timeout:9000,maximumAge:60000});
  };
  for(const filter of filters)filter.onclick=()=>{
    for(const btn of filters)btn.setAttribute('aria-pressed',btn===filter);
    const mode=filter.dataset.service;
    for(const {row,service} of controls)row.hidden=mode!=='all'&&mode!==service;
    choose(controls[0].km!=null?nearest():(controls.find(c=>!c.row.hidden && c.i===selected)?.i??controls.find(c=>!c.row.hidden).i));
  };
  const service=sell&&phone?'sell':route==='recycling'||boardMode?'recycle':'all';
  filters.find(f=>f.dataset.service===service).click();
  byId('savePlan').onclick=()=>{
    if(hold.checked)return;
    const b=branches[selected];
    const locationLines=doorstep?['Doorstep collection',pickupSummary(),doorLink.textContent,doorLink.href]:privateSale?['Buyer enquiry',byId('buyerDraft').textContent]:
      [...(boardMode?['Recycling drop-off only. Confirm recovery payment separately.',byId('scrapEnquiry').textContent]:[]),b.name,b.address,b.phone,directions(b),b.source,...(sell?[]:['Scrap enquiries: https://zolopik.com/services/sell-e-waste-online/'])];
    if(!doorstep&&!byId('doorSaved').hidden)locationLines.push('','Doorstep reminder · No pickup booked',pickupSummary());
    const lines=['Wealthora',destinations[route][1],title,input.condition,byId('planEstimate').textContent,...(boardMode?[byId('boardPlan').querySelector('h3').textContent,byId('boardPlan').querySelector('p').textContent]:[]),'',...steps.map(([label,hint],i)=>
      (tasks.children[i].firstChild.checked?'[x] ':'[ ] ')+label+' — '+hint),'',...locationLines,doorstep?'Personal reminder only. No pickup has been booked.':'Call first to confirm acceptance. No appointment has been made.'];
    const link=document.createElement('a');
    link.download='Wealthora-plan.txt';
    link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
}

// Keep the selected mesh and finish across forward steps. The renderer
// stays attached to the hidden preview while its frames feed the flying canvas.
let stopArrival,deviceRect,phonePrint;
function captureDevice(){
  detailMotion=null;
  if(kind.value==='phone')drawPreview();else positionGear(0,0,true);
  renderModel?.sharpen();
  const source=renderModel?modelCanvas:byId('gearPreview').lastElementChild;
  deviceRect=(renderModel?modelCanvas:previewStage).getBoundingClientRect();
  for(const id of ['quoteDevice','planDevice']){
    const dest=byId(id),ctx=dest.getContext('2d');
    const size=!renderModel&&kind.value==='phone'?1280:source?.width||1024;
    dest.width=dest.height=size;
    dest.style.transform='';
    if(source && (renderModel||kind.value!=='phone')){
      ctx.drawImage(source,0,0,size,size);
    }else{
      ctx.scale(size/800,size/800);ctx.translate(400,400);ctx.rotate(.22);
      ctx.beginPath();ctx.roundRect(-132,-265,264,530,47);
      ctx.fillStyle=preview.style.getPropertyValue('--paint')||'#778986';ctx.fill();
      ctx.strokeStyle='#1f2d32';ctx.lineWidth=5;ctx.stroke();ctx.clip();
      if(phonePrint)ctx.drawImage(phonePrint,-130,-263,260,526);
    }
  }
}
// Share the homepage artwork without duplicating SVG fragment identifiers.
function copyWaves(prefix){
  const copy=waves.cloneNode(true);
  copy.removeAttribute('style');
  copy.removeAttribute('class');
  const paths=copy.querySelector('g');
  paths.removeAttribute('style');
  paths.removeAttribute('id');
  for(const gradient of copy.querySelectorAll('linearGradient')){
    const id=gradient.id;
    gradient.id=prefix+id;
    for(const path of copy.querySelectorAll('[fill="url(#'+id+')"]'))path.setAttribute('fill','url(#'+gradient.id+')');
  }
  return copy;
}
function beginArrival(from,to){
  stopArrival?.();
  const entering=from==='home'&&to==='details';
  if(reduceMotion.matches || !(entering||from==='details'&&to==='result'||from==='result'&&to==='next'))return;
  endRotation();
  const final=to==='next';
  const hero=renderModel?modelCanvas:kind.value==='phone'?camera:byId('gear');
  const origin=entering&&renderModel?renderModel.currentPose():null;
  const start=entering?hero.getBoundingClientRect():final?byId('quoteDevice').getBoundingClientRect():deviceRect;
  if(!start)return;
  return ()=>{
    // Measure after the live canvas has moved from the story to the form.
    if(entering)captureDevice();
    const target=entering?(renderModel?modelCanvas:kind.value==='phone'?camera:byId('gearPreview')):byId(final?'planDevice':'quoteDevice');
    const curtain=document.createElement('div'),fly=document.createElement('canvas');
    curtain.className='arrival';
    const ribbons=copyWaves('arrival');
    const pixels=Math.min(1440,byId('quoteDevice').width);
    fly.width=fly.height=pixels;
    curtain.append(ribbons,fly);
    document.body.append(curtain);
    const ctx=fly.getContext('2d');
    ctx.scale(pixels/640,pixels/640);
    target.style.animation='none';
    const dest=target.getBoundingClientRect();
    target.style.visibility='hidden';
    const duration=entering?1380:final?1490:1270;
    const path='polygon(-80% 0,100% 0,100% 100%,-110% 100%)';
    const easing='cubic-bezier(.4,0,.22,1)';
    curtain.animate([{clipPath:path},{clipPath:path,offset:.44},{clipPath:'polygon(135% 0,145% 0,145% 100%,100% 100%)'}],{duration,easing,fill:'forwards'});
    for(const [i,p] of [...ribbons.querySelectorAll('path')].entries()){
      p.animate([{transform:'translateX(52%)'},{transform:'translateX(-23%)',offset:.5},{transform:'translateX(14%)'}],{duration:duration*.82,delay:i*24,easing,fill:'both'});
    }
    // Fly outside the ribbon mask so the device lands after the wave clears.
    document.body.append(fly);fly.className='deviceFlight';
    const center=Math.min(innerWidth*.84,innerHeight*.72,560);
    const pose=(x,y,w)=>'translate3d('+(x-w/2)+'px,'+(y-w/2)+'px,0) scale('+(w/640)+')';
    const at=rect=>pose(rect.left+rect.width/2,rect.top+rect.height/2,rect.width*(entering&&target===camera?3.1:1));
    const motion=fly.animate([
      {transform:!start.width||start.bottom<0||start.top>innerHeight?pose(innerWidth*.52,innerHeight*.7,100):at(start)},
      {transform:pose(innerWidth*.5,innerHeight*.47,center),offset:.42},
      {transform:at(dest)}],{duration,easing,fill:'forwards'});
    let frame;
    function finish(){
      cancelAnimationFrame(frame);
      target.style.visibility='';target.style.animation='';
      curtain.remove();fly.remove();
      for(const type of ['resize','wheel','pointerdown','keydown'])window.removeEventListener(type,finish);
      if(entering)refreshPhone();
      stopArrival=null;
      if(to==="result"&&!byId("result").hidden)boardArrival?.();
    }
    stopArrival=finish;
    for(const type of ['resize','wheel','pointerdown','keydown'])window.addEventListener(type,finish,{passive:true});
    motion.onfinish=()=>{if(stopArrival===finish)finish()};
    function paint(){
      const t=Math.min(1,(motion.currentTime||0)/duration);
      ctx.clearRect(0,0,640,640);
      const reassemble=final&&!byId('boardPanel').hidden&&boardDeparture;
      const live=renderModel&&(entering||reassemble||!byId('turnDevice').hidden);
      if(live&&typeof reassemble==='function')reassemble(t);
      else if(live)renderModel.orbit(Math.sin(t*Math.PI)*32,origin,t*t*(3-2*t));
      ctx.drawImage(live?modelCanvas:entering?byId("quoteDevice"):target,0,0,640,640);
      frame=requestAnimationFrame(paint);
    }
    paint();
  };
}

// Compare against both ends of a range. A buyback ceiling is never a promise.
function priceGap(value,low,high,ceiling=false,offer=false){
  if(value==null||low==null||high==null)return 'Only one estimate is available.';
  const lead=offer?'Your offer':ceiling?'Resale limit':'Resale';
  if(value>=low&&value<=high)return low===high?lead+' matches the recycling estimate.':lead+' falls within the recycling range.';
  const gap=Math.min(Math.abs(value-low),Math.abs(value-high));
  const amount=gap<.01?'less than ₹0.01':money(Number(gap.toFixed(2)));
  const target=low===high?'recycling':value>high?'the top of the recycling range':'the bottom of the recycling range';
  return lead+' is '+amount+(value>high?' above ':' below ')+target+'.';
}

// Redraw the selected mesh only while the pointer moves. Keep the pose
// separate from the step-one camera so going back never changes the selection.
let modelFrame,boardPose,quoteInput;
function stopModelInput(){
  cancelAnimationFrame(modelFrame);
  modelFrame=0;
}
function enableModelInput(stage,display){
  let drag=null,x=0,y=0,yaw=0,pitch=0;
  const input={angle:0,turning:false,
    reset(){x=y=yaw=pitch=this.angle=0;this.turning=false},
    offsets(){return [yaw,pitch]}
  };
  function draw(){
    modelFrame=0;
    if(stopArrival||rotationFrame||!stage.getClientRects().length)return;
    const blend=reduceMotion.matches?1:.27;
    yaw+=(x-yaw)*blend;
    pitch+=(y-pitch)*blend;
    if(renderModel){
      if(display.id==='quoteDevice'&&!byId('boardPanel').hidden&&boardPose)boardPose(yaw,pitch);
      else renderModel.orbit(input.angle+yaw,null,1,pitch);
      const ctx=display.getContext('2d');
      ctx.clearRect(0,0,display.width,display.height);
      ctx.drawImage(modelCanvas,0,0,display.width,display.height);
    }else display.style.transform='perspective(900px) rotateY('+yaw+'deg) rotateX('+pitch+'deg)';
    if(Math.abs(x-yaw)+Math.abs(y-pitch)>.02)queue();
  }
  function queue(){
    if(!modelFrame)modelFrame=requestAnimationFrame(draw);
  }
  stage.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    stopArrival?.();
    if(input.turning){
      endRotation();
      input.turning=false;
      // Resume from the nearest equivalent angle, avoiding a full rewind.
      yaw=x=input.angle-360*Math.round(input.angle/360);
      input.angle=0;
    }
    stage.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,yaw,pitch];
  };
  stage.onpointermove=e=>{
    if(!e.isPrimary||stopArrival)return;
    if(drag){
      x=drag[2]+(e.clientX-drag[0])*.52;
      if(!renderModel)x=Math.max(-55,Math.min(55,x));
      y=Math.max(-42,Math.min(42,drag[3]+(drag[1]-e.clientY)*.38));
    }else{
      if(e.pointerType!=='mouse'||reduceMotion.matches)return;
      const rect=stage.getBoundingClientRect();
      x=((e.clientX-rect.left)/rect.width-.5)*42;
      y=(.5-(e.clientY-rect.top)/rect.height)*32;
    }
    if(rotationFrame){
      if(drag){yaw=x;pitch=y}
    }else queue();
  };
  function rest(){
    if(drag)return;
    x=y=0;
    if(rotationFrame)yaw=pitch=0;
    else queue();
  }
  stage.onlostpointercapture=()=>{drag=null;rest()};
  stage.onpointerleave=rest;
  return input;
}
let rotationFrame;
function endRotation(){
  cancelAnimationFrame(rotationFrame);
  rotationFrame=0;
}
// Keep safety instructions visible. Routine advice belongs with the price notes.
function placeAdvice(urgent){
  const note=byId('advice').parentElement;
  if(urgent)byId('planAction').before(note);
  else byId('pricingDetails').querySelector('summary').after(note);
}
function setupComparison(input,prices){
  const page=byId('result'),display=byId('quoteDevice'),rotate=byId('turnDevice');
  quoteInput=enableModelInput(display.parentElement,display);
  enableModelInput(byId('orbit'),byId('planDevice'));
  const blocked=Boolean(prices.risk||prices.manual);
  const {resale,recycling,scrap}=prices;
  placeAdvice(blocked||Boolean(scrap?.proxy));
  // Other tech quotes display a single per-item value, including bulk conversions.
  const low=input.kind==='other'?recycling:(scrap?.low??recycling);
  const high=input.kind==='other'?recycling:(scrap?.high??recycling);
  const offer=byId('offer'),amount=byId('amount'),slider=byId('offerRange');
  const gap=byId('difference'),advice=byId('advice'),reason=byId('reason');
  const original=[advice.textContent,reason.textContent];
  const name=deviceIdentity().title;
  byId('resultName').textContent=name||categories[input.kind].name;
  journeyHeading('valueTitle',blocked?'Your result':'Compare values');
  page.classList.toggle('unpriced',blocked);
  page.dataset.route=prices.risk?'risk':'review';
  rotate.hidden=!renderModel;
  rotate.onclick=()=>{
    if(!renderModel)return;
    stopArrival?.();
    endRotation();
    quoteInput.reset();
    quoteInput.turning=true;
    const started=performance.now();
    const ctx=display.getContext('2d');
    const draw=t=>{
      if(!renderModel)return;
      const fraction=Math.max(0,Math.min(1,(t-started)/1450));
      const angle=reduceMotion.matches?(rotate.dataset.reverse?0:180):180*(1-Math.cos(Math.PI*fraction));
      quoteInput.angle=angle%360;
      quoteInput.turning=!reduceMotion.matches&&fraction<1;
      renderModel.orbit(angle);
      ctx.clearRect(0,0,display.width,display.height);
      ctx.drawImage(modelCanvas,0,0,display.width,display.height);
      rotationFrame=0;
      if(reduceMotion.matches)rotate.dataset.reverse=rotate.dataset.reverse?'':'1';
      else if(fraction<1)rotationFrame=requestAnimationFrame(draw);
    };
    rotationFrame=requestAnimationFrame(draw);
  };
  rotate.dataset.reverse='';
  offer.open=false;
  offer.hidden=blocked||recycling==null;
  gap.hidden=blocked;
  if(blocked){
    for(const card of page.querySelectorAll('.pair button')){
      card.setAttribute('aria-pressed','false');
      card.disabled=true;
      card.onclick=null;
      card.querySelector('small').textContent='';
    }
    gap.textContent=byId('offerResult').textContent=amount.value='';
    return;
  }
  const isLimit=prices.benchmark?.type==='ceiling'&&!prices.matches&&prices.adjustment===1;
  gap.textContent=priceGap(resale,low,high,isLimit);
  const choices=[byId('resale'),byId('recycling')];
  const best=choices.find(c=>c.classList.contains('better'));
  function select(card,explicit){
    if(card)page.dataset.route=card.id;
    selectedRoute();
    for(const choice of choices)choice.setAttribute('aria-pressed',choice===card);
    if(!explicit){
      [advice.textContent,reason.textContent]=original;
      return;
    }
    const sell=card.id==='resale';
    advice.textContent=sell?'Before you sell':'Before you recycle';
    const item=categories[input.kind];
    if(input.kind==='other'){
      const storage=['flash','ssd','card'].includes(otherKey(input.model));
      const note=storage?' Back up and erase personal data first.':'';
      reason.textContent=sell?'Check the exact specification and agree on a final price with the buyer.'+note:
        (scrap?.proxy?'A single card may have no cash payout.':'Ask whether the recycler accepts one item and pays a per-item rate.')+note;
    }else reason.textContent=sell?item.check:item.recover;
    if(!reduceMotion.matches){
      advice.parentElement.animate([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'});
      display.animate([{transform:'none'},{transform:'translateY(-2%) rotate('+(sell?-4:4)+'deg)'},{transform:'none'}],{duration:550,easing:'ease-out'});
    }
  }
  for(const card of choices){
    card.disabled=prices[card.id]==null;
    card.onclick=()=>select(card,true);
  }
  const available=choices.filter(c=>!c.disabled);
  select(best||(available.length===1?available[0]:null),false);
  if(offer.hidden)return;
  const baseline=resale??high;
  const max=Math.max(1,Math.ceil(Math.max(baseline,high)*1.5));
  function update(){
    const valid=amount.value!==''&&amount.validity.valid;
    byId('offerResult').textContent=valid?priceGap(amount.valueAsNumber,low,high,false,true):'Enter ₹0 to ₹9,99,99,999 with up to two decimal places.';
    amount.setAttribute('aria-invalid',String(!valid));
    if(!valid)return;
    if(amount.valueAsNumber>Number(slider.max))slider.max=Math.ceil(amount.valueAsNumber);
    slider.value=amount.value;
    slider.style.setProperty('--filled',100*slider.valueAsNumber/Number(slider.max)+'%');
    slider.setAttribute('aria-valuetext',money(slider.valueAsNumber));
  }
  slider.step='.01';
  slider.oninput=()=>{amount.value=slider.value;update()};
  amount.oninput=update;
  byId('restoreOffer').onclick=()=>{slider.max=max;amount.value=String(Number(baseline.toFixed(2)));update()};
  byId('restoreOffer').click();
}

// One transaction has one basis. Do not apply a loose component rate to an
// assembled device or add bullion value on top of a per-item price.
function materialInfo(input){
  const type=input.kind==='other'?otherKey(input.model||''):input.kind;
  return ({
    keyboard:['Inside a keyboard','Switches and keycaps may be reusable. The cable carries copper. Some boards have gold-plated contacts, while membrane keyboards can use printed tracks.'],
    phone:['Inside a phone','A working camera may be reusable. The board has copper tracks and can contain tiny amounts of gold and silver.'],
    mouse:['Inside a mouse','Switches and sensors may be reusable. A recycler can recover copper from wiring and sort the controller board.'],
    earbuds:['Inside earbuds','Each bud has a speaker coil and a small board. Keep the cells sealed and hand over the charging case too.'],
    power:['Inside a power bank','The charging board controls the cells. A battery specialist can separate it from the pack. Leave the case sealed.'],
    cable:['Inside a cable','The conductors can contain copper. Plug plating varies, so a gold colour alone tells you little about its value.'],
    adapter:['Inside a charger','A recycler can separate copper windings and the power board. Leave the charger sealed.'],
    ssd:['Inside an SSD','A working drive can be reused. Recyclers sort its memory chips and board together. Erase your data first.'],
    card:['Inside a memory card','The memory chip stores your files. The contacts can have thin gold plating. Ask about bulk rates for small items.'],
    flash:['Inside a pen drive','The memory chip holds your data. The board and plug can contain copper and plated contacts.'],
    controller:['Inside a controller','A repairer can test the buttons and sticks for reuse. The main board contains chips and copper tracks.']
  })[type]||['Parts and materials','Working components may be reusable. A recycler can grade any boards and separate wiring from other materials.'];
}

function recoveryRates(rows,input,basis){
  return rows.filter(row=>{
    if(basis==='board')return row.type==='component'&&row.unit==='kg'&&row.label.startsWith('Circuit board · ');
    if(basis==='metal')return row.type==='metal'&&['kg','g'].includes(row.unit);
    if(row.type!=='scrap'||row.unit!=='unit'||!row.kind.split(',').includes(input.kind))return false;
    if(row.label.startsWith('Dead')&&input.condition==='Working')return false;
    if(input.kind!=='other')return true;
    const tech=row.tech||otherKey(row.label);
    return Boolean(tech)&&(!input.model||tech===otherKey(input.model));
  }).sort((a,b)=>{
    if(basis==='metal')return Number(b.unit==='g')-Number(a.unit==='g');
    return Number(a.label.startsWith('Dead'))-Number(b.label.startsWith('Dead'));
  });
}
function lotValue(rate,size){
  if(!rate||!Number.isFinite(size)||size<=0||size>1000000)return null;
  if(rate.unit==='unit'&&!Number.isInteger(size))return null;
  if(!['unit','g','kg'].includes(rate.unit))return null;
  const factor=rate.unit==='kg'?size/1000:size;
  return [rate.low*factor,rate.high*factor];
}

// Each quote owns its controls, animation and handover. Never carry a previous
// fee or market rate into another device.
function supportsBoard(kind){return Object.hasOwn(categories,kind)}
let boardArrival,boardDeparture;
function setupBoard(input,prices){
  const route=byId('boardRoute'),panel=byId('boardPanel'),views=byId('viewControls');
  const page=byId('result'),intent=byId('boardIntent'),rotate=byId('turnDevice');
  const enabled=!prices.risk&&supportsBoard(input.kind);
  const active=()=>!panel.hidden;
  panel.hidden=views.hidden=byId('boardPlan').hidden=true;
  route.hidden=!enabled;
  page.classList.remove('boardOpen');
  boardPose=boardArrival=boardDeparture=null;
  if(!enabled)return;
  const board=prices.board||boardReference(input,[]);
  const phone=input.kind==='phone',buyer=board.buyer;
  const graded=Array.isArray(board.lots),type=deviceType(input),cable=type==='cable';
  const lots=graded?[prices.scrap,...board.lots].filter(Boolean):[];
  const weight=byId('partGrams');
  const viewNoun=cable?'Wires':'Board';
  views.querySelector('[data-view="2"]').textContent=viewNoun;
  byId('boardPlan').querySelector('h3').textContent=graded?'Material recovery':'Board recovery';
  const amount=n=>n==null?'No rate':money(Number(n.toFixed(2)));
  const method=byId('payoutMethod'),share=byId('paidShare'),fees=byId('boardFees');
  method.replaceChildren(new Option('Sell one mobile board','buyer'),new Option('Share of metal value','share'));
  fees.parentElement.hidden=false;
  weight.parentElement.hidden=true;
  method.parentElement.hidden=!buyer;
  method.options[0].disabled=!buyer;
  method.value=buyer?'buyer':'share';
  share.value='40';fees.value='0';weight.value='10';
  const range=(r,format=money)=>format(r.low)+(r.high!==r.low?'–'+format(r.high):'');
  if(graded){
    method.replaceChildren(...lots.map((r,i)=>new Option(r.weightGrams?'Bulk example · microSD':r.unit==='unit'?(r.proxy?'Similar item · ':'Whole item · ')+r.label:r.label+' · '+range(r)+'/kg',i)));
    method.parentElement.hidden=!lots.length;
  }
  const choices=byId('metalChoices'),source=byId('boardSources');
  const sources=source.querySelector('div');
  source.open=false;
  choices.replaceChildren();sources.replaceChildren();
  const note=document.createElement('p');
  note.textContent=graded?'Metal buttons show reference prices for one gram of sorted material. Exact quantities in this device are unknown. A bulk rate applies only if the recycler accepts that grade.':phone?'Typical smartphone board amounts from a study of multiple phones. No measurements for this exact phone.':
    'Example '+board.boardGrams+' g board. We assume 70 mg gold and 700 mg silver per kg of board, plus 20% copper. Actual designs vary.';
  sources.append(note);
  function cite(text,url){
    const a=document.createElement('a');
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=text+' ↗';sources.append(a);
  }
  if(phone)cite('Smartphone study · section 3.3','https://www.sciencedirect.com/science/article/pii/S0921344925006184');
  else if(!graded){
    cite('Keyboard and mouse study · table 5','https://api.globalewaste.org/publications/file/226/Guidelines-on-Environmentally-Sound-Material-Recovery-and-Recycling-of-End-of-Life-Computing-Equipment.pdf');
    cite('Copper in circuit boards','https://www.mdpi.com/2075-163X/16/5/513');
  }
  const date=r=>r.published||new Date(r.checked).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'});
  for(const r of lots)cite(r.label+' · '+(r.rateKg?money(r.rateKg):range(r))+(r.rateKg||r.unit==='kg'?'/kg':' per item')+' · '+r.source+' · '+date(r),r.url);
  if(buyer)cite(buyer.source+' · '+amount(buyer.low)+' per board · '+date(buyer),buyer.url);
  let position=0,material=0;
  const display=byId('quoteDevice'),ctx=display.getContext('2d');
  function move(target,id=0){
    endRotation();
    quoteInput.reset();
    rotate.dataset.reverse='';
    material=id;
    for(const btn of views.querySelectorAll('button'))btn.setAttribute('aria-pressed',+btn.dataset.view===target);
    for(const btn of choices.children)btn.setAttribute('aria-pressed',+btn.dataset.material===id);
    byId('viewHint').textContent=cable&&target===2?'Illustrative wires and plug contacts':['Assembled device','Illustrative layers · keep your device intact','Illustrative board · '+({4:'gold contacts',3:'copper tracks',1:'possible silver in solder',11:'processor package'}[id]||'component side')][target];
    if(!renderModel)return;
    const from=position,start=performance.now();
    const frame=time=>{
      const t=reduceMotion.matches?1:ramp(time-start,0,Math.max(1,Math.abs(target-from)*850));
      if(!renderModel)return;
      position=from+(target-from)*ease(t);
      renderModel.boardView(position,material,...quoteInput.offsets());
      ctx.clearRect(0,0,display.width,display.height);
      ctx.drawImage(modelCanvas,0,0,display.width,display.height);
      rotationFrame=t<1?requestAnimationFrame(frame):0;
    };
    rotationFrame=requestAnimationFrame(frame);
  }
  for(const btn of views.querySelectorAll('button'))btn.onclick=()=>{
    stopArrival?.();move(+btn.dataset.view);
    byId('locationNote').textContent='Select a material to highlight it on the model.';
  };
  const parts={
    gold:[4,'Gold','Thin gold plating protects some connector pads from corrosion.'],
    copper:[3,'Copper','Copper tracks carry power and signals between components.'],
    silver:[1,'Silver','Some solder joints contain silver. Shown here as possible locations.'],
    chip:[11,'Chip',(input.model==='iPhone XR'?'The A12 Bionic':'The chip')+' contains tiny silicon transistors. Ask a repairer about reuse. No separate chip price is included.']
  };
  if(type==='card'||type==='flash'||type==='ssd')parts.chip[2]='Memory chips can retain personal files. Verify erasure before releasing the device or the board.';
  choices.classList.toggle('perGram',graded);
  choices.classList.toggle('wireView',cable);
  if(cable){
    parts.copper[2]='Copper strands carry current under the insulation. Never burn or strip the cable.';
    parts.gold[2]='Some plug contacts are gold plated. A gold colour alone cannot confirm the material.';
  }
  for(const row of cable?board.metals:[...board.metals,{metal:'chip'}]){
    const [id,name,description]=parts[row.metal];
    const btn=document.createElement('button');
    btn.dataset.material=id;
    const qty=graded?'per gram':row.grams<1?Number((row.grams*1000).toFixed(3))+' mg':row.grams+' g';
    btn.innerHTML='<b>'+name+'</b><span>'+(id===11?'Reuse':qty)+'</span><strong>'+(id===11?'Ask':graded?(row.rate?money(row.rate):'No rate'):amount(row.value))+'</strong>';
    btn.onclick=()=>{
      stopArrival?.();move(2,id);
      byId('locationNote').textContent=description;
      if(renderModel&&innerWidth<=800)page.querySelector('.valueScene').scrollIntoView({behavior:reduceMotion.matches?'instant':'smooth',block:'start'});
    };
    choices.append(btn);
    if(row.url)cite(name+' · '+money(row.rate)+'/g · '+row.source+' · '+date(row),row.url);
  }
  function calculateLot(){
    const r=lots[method.value],unit=r?.unit==='unit';
    weight.parentElement.hidden=!r||unit;
    fees.parentElement.hidden=!r;
    byId('shareField').hidden=true;
    const fee=fees.value===''&&!fees.validity.badInput?0:fees.valueAsNumber;
    const result=r&&fees.validity.valid&&(unit||weight.validity.valid)?lotValue(r,unit?1:weight.valueAsNumber):null;
    const net=result?result[0]-fee:null;
    const proxy=r?.proxy||!unit;
    const show=n=>n!==0&&Math.abs(n)<.01?money(Number(n.toFixed(4))):amount(n);
    const ranged=result&&r.low!==r.high;
    const signed=n=>(n<0?'−':'')+show(Math.abs(n));
    const value=ranged?signed(net)+' to '+signed(result[1]-fee):net==null?'—':show(Math.abs(net));
    const summary=net==null?'Ask for a quote':(net<0&&!ranged?'Cost ':'≈ ')+value;
    byId('netLabel').textContent=!r?'Quote needed':net==null?'Check inputs':ranged?'Net range':net<0?'You could owe':proxy?'Example payout':'You could receive';
    byId('netValue').textContent=value;
    byId('basisNote').textContent=!r?'No current rate for this item. Ask a buyer for a written quote.':unit?
      (r.proxy?(r.weightGrams?'Bulk e-waste example for a 0.25 g microSD card. A single card may pay nothing.':'Earphones are a rough comparison. Confirm the rate for wireless buds and their case.'):
       'Whole item price. Do not add a separate component payout.'):
      'Example weight only. Use the recycler’s graded weight for this material alone. Leave the device sealed.';
    byId('netMath').textContent=!r?'':net==null?'Use a positive weight up to 10,00,000 g and a fee from ₹0 to ₹10,00,000.':
      (r.weightGrams?money(r.rateKg)+'/kg × 0.25 g ÷ 1,000':unit?range(r,show)+' per item':range(r)+'/kg × '+weight.value+' g ÷ 1,000')+' − '+show(fee)+' fees · '+r.source;
    route.querySelector('strong').textContent=summary+(net==null?'':proxy?' · example':' · item');
    const plan=byId('boardPlan');
    plan.querySelector('p').textContent=(r?r.label+' · ':'')+summary+'. '+byId('basisNote').textContent+' '+byId('netMath').textContent;
    const link=plan.querySelector('a');
    link.hidden=!r;
    if(r)link.href=r.url;
  }
  function calculate(){
    if(graded)return calculateLot();
    const direct=method.value==='buyer';
    byId('shareField').hidden=direct;
    const fee=fees.value===''&&!fees.validity.badInput?0:fees.valueAsNumber;
    const net=fees.validity.valid?boardSettlement(board,method.value,share.valueAsNumber,fee):null;
    const gross=board.gross;
    const missing=!direct&&gross==null;
    byId('boardPlan').querySelector('a').hidden=!direct||!buyer;
    byId('netLabel').textContent=net==null?'Estimate unavailable':net<0?'You could owe':direct?'You could receive':'Example payout';
    byId('netValue').textContent=net==null?'—':amount(Math.abs(net));
    byId('basisNote').textContent=(gross==null?'Some metal rates are unavailable.':'Metal value before costs ≈ '+amount(gross)+'. ')+
      (direct?' '+buyer.source+' lists a mobile motherboard rate. Confirm acceptance.':' The share is an example. Replace it with the recycler’s terms.');
    byId('netMath').textContent=net==null?(missing?'A fresh price is needed for all three metals.':direct?'Enter a fee from ₹0 to ₹10,00,000.':'Use a share from 0 to 100% and fees up to ₹10,00,000.'):
      (direct?amount(buyer.low)+' per board':share.value+'% of '+amount(gross))+' − '+amount(fee)+' fees. '+(fee===0?'No fees entered.':'');
    const summary=net==null?'Ask for a quote':(net<0?'Cost ':'≈ ')+amount(Math.abs(net));
    route.querySelector('strong').textContent=summary+(direct?' · board':' · example');
    byId('boardPlan').querySelector('p').textContent=(direct?'Listed rate · ':'Example only · ')+summary+' for one board. '+byId('netMath').textContent+' Confirm removal costs before handing it over. Stores on the map may only accept whole devices.';
  }
  fees.oninput=share.oninput=weight.oninput=calculate;
  method.onchange=()=>{weight.value='10';calculate()};
  const link=byId('boardPlan').querySelector('a');
  link.hidden=!buyer;
  if(buyer)link.href=buyer.url;
  calculate();
  const advice=byId('advice'),reason=byId('reason');
  let initial;

  let previousChoice;
  function toggle(open){
    endRotation();
    page.classList.toggle('boardOpen',open);
    placeAdvice(open||prices.manual||prices.scrap?.proxy);
    route.setAttribute('aria-pressed',open);
    intent.setAttribute('aria-pressed',open);
    panel.hidden=!open;
    views.hidden=!open||!renderModel;
    rotate.hidden=open||!renderModel;
    byId('offer').hidden=open||Boolean(prices.manual)||prices.recycling==null;
    byId('difference').hidden=open||!!prices.manual;
    journeyHeading('valueTitle',open?'Parts & metals':prices.manual?'Your result':'Compare values');
    if(open){
      initial=[advice.textContent,reason.textContent];
      previousChoice=page.querySelector('.pair [aria-pressed=true]');
      for(const btn of page.querySelectorAll('.pair button'))btn.setAttribute('aria-pressed','false');
      page.dataset.route='board';
      advice.textContent='Keep the device intact';
      reason.textContent=graded?materialInfo(input)[1]:'Ask a recycler to separate the board. This replaces the whole-device payment.';
      byId('locationNote').textContent=graded?'Reference prices per gram. The amount inside your item is unknown.':'Select a material to highlight it on the model.';
    }else{
      [advice.textContent,reason.textContent]=initial;
      previousChoice?.setAttribute('aria-pressed','true');
      page.dataset.route=previousChoice?.id||'';

    }
    selectedRoute();
    syncDetails();
    if(!page.hidden)move(open?1:0);
  }
  route.onclick=()=>{stopArrival?.();toggle(!active())};
  if(!prices.manual)for(const btn of page.querySelectorAll('.pair button')){
    const select=btn.onclick;
    btn.onclick=()=>{if(active()){stopArrival?.();toggle(false)}select()};
  }
  boardArrival=()=>{if(active())move(1)};
  boardPose=(yaw,pitch)=>renderModel.boardView(position,material,yaw,pitch);
  boardDeparture=t=>renderModel.boardView(position*(1-ease(ramp(t,0,.68))),material,Math.sin(t*Math.PI)*24);
  if(intent.getAttribute('aria-pressed')==='true')toggle(true);
  else route.setAttribute('aria-pressed','false');
}
