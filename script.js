// Short helper for finding a single element by its unique ID.
const byId = id => document.getElementById(id);
const brand = byId("brand");
const model = byId("model");
const device = byId("device");
let hasResult = false;

// Use the address fragment so browser Back and Forward work offline too.
function navigate(event) {
  clearPending();
  const previous=document.querySelector("main > :not([hidden])")?.id;
  const target = location.hash.slice(1);
  let page = ["details", "result", "next"].includes(target) ? target : "home";
  if (!hasResult && (page === "result" || page === "next")) {
    page = "details";
    history.replaceState(null, "", "#details");
  }

  // Resolve a quick selection before reading its on-screen size and pose.
  if(change && previous==="home" && page==="details"){
    finishChange();
    measureStory();
    if(kind.value==="phone")positionPhone(0,0);else positionGear(0,0);
  }
  detailMotion=null;
  previewSpread=0;
  stopModelInput();
  const arrival=event && beginArrival(previous,page);
  for (const view of document.querySelectorAll("main > *")) {
    view.hidden = view.id !== page;
  }
  document.querySelector("nav").hidden = page !== "home";
  if(page!=='home'){
    if(!byId('journeyWaves')){
      const background=copyWaves('journey');
      background.id='journeyWaves';
      background.setAttribute('aria-hidden','true');
      document.body.prepend(background);
    }
  }else byId('journeyWaves')?.remove();
  const progress = byId("progress");
  const stepNumber = ["home","details","result","next"].indexOf(page);
  progress.hidden = page === "home";
  progress.querySelector("span").textContent = stepNumber;
  [...progress.querySelectorAll('li')].forEach((li,i)=>{
    li.classList.toggle('done',i+1<stepNumber);
    if(i+1===stepNumber)li.setAttribute('aria-current','step');
    else li.removeAttribute('aria-current');
  });
  const section = target === "faq" || byId(target)?.classList.contains("chapter");
  const heading = byId(section ? target : page).querySelector("h1,h2");
  if(change && (section || page!=="home"))finishChange();
  if (target || event) heading.focus({preventScroll: true});
  if (section && byId(target).offsetHeight) byId(target).scrollIntoView();
  else window.scrollTo({top:0, behavior:"instant"});
  placePhone();
  if(page==='next'){enterPlan();showBranchMap()}
  else mapPermission(false);
  if(arrival)arrival();
  else if(page==="result"&&previous==="details")boardArrival?.();
  if(page!=="result")endRotation();
}
window.addEventListener("hashchange", navigate);
// A repeated link has no hash change, but still needs to move focus.
document.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (link && link.hash && link.hash === location.hash && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    navigate(event);
  }
});
document.addEventListener("keydown", event => {
  const back = document.querySelector(".page:not([hidden]) .back");
  if (event.key === "Escape" && !document.querySelector("dialog[open]") && back && !event.defaultPrevented) back.click();
});

const kind=byId("kind");
const picker=byId("picker");
const techType=byId("techType"),techName=byId("techName");
for(const [id,title] of Object.entries(techTypes))techType.add(new Option(title,id));
const techSpec=byId("techSpec");
function setComparison(){
  const type=techType.value==="custom"?otherKey(techName.value):techType.value;
  const options=otherOptions[type];
  if(techSpec.dataset.type===(type||""))return;
  techSpec.dataset.type=type||"";
  techSpec.replaceChildren();
  techSpec.parentElement.hidden=techSpec.disabled=!options;
  if(!options)return;
  byId("specLabel").textContent=options.label+" for comparison";
  for(const [id,title] of Object.entries(options.values))techSpec.add(new Option(title,id));
  techSpec.value=options.base;
}
techName.addEventListener("input",setComparison);
techType.onchange=()=>{
  techName.parentElement.hidden=techType.value!=="custom";
  techName.disabled=techName.parentElement.hidden;
  if(techName.disabled)techName.value="";
  setComparison();
};
const safety="Stop using and charging the device. Do not open, mail or bin it. Ask a specialist battery recycler how to handle it safely.";
const icons={
  phone:'<rect x="5" y="1" width="14" height="22" rx="3"/><path d="M10 19h4"/>',
  keyboard:'<rect x="1" y="5" width="22" height="14" rx="3"/><path d="M5 9h.5m4 0h.5m4 0h.5m4 0h.5M5 12h.5m4 0h.5m4 0h.5m4 0h.5M8 15h8"/>',
  mouse:'<rect x="4" y="1" width="16" height="22" rx="8"/><path d="M12 2v7M4 10h16"/>',
  earbuds:'<path d="M6 12a5 5 0 1 1 4-5v12a2 2 0 0 1-4 0zM18 12a5 5 0 1 0-4-5v12a2 2 0 0 0 4 0z"/>',
  power:'<rect x="4" y="3" width="16" height="20" rx="3"/><path d="M9 1h6m-2 6-4 6h6l-4 6"/>',
  other:'<path d="M7 3v5m10-5v5M4 8h16a8 8 0 0 1-16 0ZM12 16v6"/>'
};
// Keep the last complete device on screen until the requested geometry is
// available. A later choice invalidates both the load and any queued action.
let pendingModel=null,failedPreview=null,queuedAction=0;
const modelStatus=byId('modelStatus');
function clearPending(){
  clearTimeout(pendingModel?.timer);
  cancelAnimationFrame(queuedAction);
  failedPreview=null;
  pendingModel=null;
  modelStatus.hidden=true;
  modelStatus.querySelector('button').hidden=true;
  modelStatus.querySelector('button').onclick=null;
}
function previewReady(key,variant){
  if(!modelReady(key,variant))return false;
  if(key==='phone'||workerFailed||!globalThis.Worker||location.protocol==='file:')return true;
  if(!renderModel)return !globalThis.OffscreenCanvas||homeImages.has(variant?meshId(key,variant):key);
  return renderModel.ready(key,variant)||meshCache.has(meshId(key,variant));
}
function requestModel(key,variant,apply){
  clearPending();
  if(previewReady(key,variant))return apply();
  const job=pendingModel={key,variant};
  const text=modelStatus.querySelector('span');
  job.timer=setTimeout(()=>{
    text.textContent='Loading '+categories[key].name.toLowerCase()+' preview…';
    modelStatus.hidden=false;
  },180);
  loadParts(key,variant).then(()=>{
    if(pendingModel===job&&!previewReady(key,variant))return queueMesh(key,variant||'',true,!renderModel);
  }).then(()=>{
    if(pendingModel!==job)return;
    clearPending();
    apply();
    if(job.after)queuedAction=requestAnimationFrame(job.after);
  },()=>{
    if(pendingModel!==job)return;
    clearPending();
    failedPreview=job;
    text.textContent=variant===null?categories[key].name+' unavailable. '+categories[kind.value].name+' selected.':'Preview unavailable.';
    modelStatus.hidden=false;
    const retry=modelStatus.querySelector('button');
    retry.hidden=false;
    retry.onclick=()=>requestModel(key,variant,apply);
    // A failed variant must never block a valid quote. A category failure
    // keeps the previous choice, so never submit it on the visitor's behalf.
    if(variant!==null&&job.after)queuedAction=requestAnimationFrame(job.after);
  });
}
function chooseKind(key){
  if(key===kind.value){
    if(pendingModel?.variant===null||failedPreview?.variant===null)clearPending();
    return;
  }
  requestModel(key,null,()=>commitDetail(kind,key));
}
function anticipate(button,key){
  const hint=()=>{
    if(!navigator.connection?.saveData&&!modelReady(key))loadParts(key,'','low').catch(()=>{});
  };
  button.addEventListener('pointerenter',hint);
  button.addEventListener('focus',hint);
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href="#details"]');
  if(!link||!pendingModel||byId('home').hidden||event.metaKey||event.ctrlKey)return;
  event.preventDefault();
  pendingModel.after=()=>link.click();
},true);
for(const [key,item] of Object.entries(categories)){
  kind.add(new Option(item.name,key));
  const button=document.createElement("button");
  button.innerHTML='<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+icons[key]+'</svg>'+item.name;
  anticipate(button,key);
  button.onclick=()=>chooseKind(key);
  picker.append(button);
}
let revision=0;
function cancelQuote(){
  revision++;
  hasResult=false;
  byId("submitDevice").disabled=false;
  byId("submitDevice").firstChild.textContent=!byId("warning").hidden?"View safety guidance":byId("boardIntent").getAttribute("aria-pressed")==="true"?"Explore parts & metals":"Compare values";
}
// One clock for the selector, colour front, copy, and camera. A new choice
// retargets this sequence, so no delayed text from an earlier tap survives.
const swapMs=1220;
const ramp=(x,a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
const ease=x=>x*x*(3-2*x);
const release=x=>1-(1-x)**3;
let change=null;
const heroLines=['question','objectName','intro','heroActions'].map(id=>byId(id));
function placeIndicator(){
  const selected=picker.children[kind.selectedIndex];
  if(!selected || !selected.offsetWidth)return;
  picker.style.setProperty('--pick-x',selected.offsetLeft+'px');
  picker.style.setProperty('--pick-y',selected.offsetTop+'px');
  picker.style.setProperty('--pick-w',selected.offsetWidth+'px');
  picker.style.setProperty('--pick-h',selected.offsetHeight+'px');
}
new ResizeObserver(placeIndicator).observe(picker);
function writeHero(key){
  const item=categories[key];
  picker.dataset.displayed=key;
  byId('question').textContent=key==='earbuds'?'What are your':'What’s your';
  byId('subject').textContent=(key==='other'?'tech':item.name.toLowerCase())+' worth';
  byId('intro').textContent=item.intro;
}
function showFallback(key,opacity=1){
  const gear=byId('gear');
  handset.hidden=!!renderModel || key!=='phone';
  gear.hidden=!!renderModel || key==='phone';
  gear.style.opacity=handset.style.opacity=opacity===1?'':String(opacity);
}
function finishChange(){
  showFallback(kind.value);
  for(const art of [handset,byId('gear')])art.style.rotate=art.style.translate='';
  if(picker.dataset.displayed!==kind.value)writeHero(kind.value);
  document.body.dataset.color=categories[kind.value].color;
  byId('signal').setAttribute('hidden','');
  ribbons.style.translate='';
  shadow.style.opacity='';
  for(const node of heroLines){
    node.style.removeProperty('translate');
    node.style.removeProperty('opacity');
  }
  change=null;
}
function beginChange(key){
  const previous=picker.dataset.active;
  picker.dataset.active=key;
  placeIndicator();
  const animate=previous && previous!==key && !reduceMotion.matches && !byId('home').hidden;
  if(!animate){finishChange();return;}
  const button=picker.children[kind.selectedIndex].getBoundingClientRect();
  const x=button.left+button.width/2,y=button.top+button.height/2;
  const signal=byId('signal');
  // The sweep starts at the tapped control and opens over the incoming model.
  const frame=stage.getBoundingClientRect();
  const ox=frame.left+frame.width*(frame.width<800?.5:.71);
  const oy=frame.top+frame.height*(frame.width<800?.74:.52);
  const radius=(cx,cy)=>Math.hypot(Math.max(cx,innerWidth-cx),Math.max(cy,innerHeight-cy));
  const dir=Math.sign(kind.selectedIndex-Object.keys(categories).indexOf(previous));
  const now=performance.now();
  // An early second tap redirects the current pulse. A later tap takes
  // each returning line from its actual position, including its stagger.
  const phase=change && !change.swapped ? Math.min(.30,(now-change.start)/swapMs):0;
  const offsets=phase ? change.initial : change?.offsets || [0,0,0,0];
  change={key,dir,tick:now,start:now-phase*swapMs,swapped:false,initial:offsets,offsets:[],
    extent:radius(x,y),clear:radius(ox,oy)};
  signal.dataset.color=categories[key].color;
  signal.removeAttribute('hidden');
  for(const [id,cx,cy] of [['front',x,y],['echo',x,y],['clear',ox,oy],['scan',ox,oy]]){
    byId(id).setAttribute('cx',cx);
    byId(id).setAttribute('cy',cy);
  }
  advanceChange(performance.now());
}
function advanceChange(time){
  if(!change)return;
  // Shader compilation can stall the first frame on a new driver. Advance
  // the shared clock only by visible frame time, never by a whole stall.
  const elapsed=Math.max(0,time-change.tick);
  change.start+=Math.max(0,elapsed-64);
  change.tick=Math.max(time,change.tick);
  const p=Math.max(0,(change.tick-change.start)/swapMs);
  if(p>=1 || reduceMotion.matches || byId('home').hidden || window.scrollY>stage.clientHeight*.32){
    finishChange();
    return;
  }
  if(p>=.32 && !change.swapped){
    document.body.dataset.color=categories[change.key].color;
    writeHero(change.key);
    change.swapped=true;
  }
  if(!renderModel){
    const fade=change.swapped?release(ramp(p,.37,.84)):1-ease(ramp(p,.09,.32));
    showFallback(picker.dataset.displayed,fade);
    const target=picker.dataset.displayed==='phone'?handset:byId('gear');
    const shift=change.dir*(change.swapped?1:-1)*(1-fade);
    target.style.translate=shift*22+'% 0';
    target.style.rotate=shift*19+'deg';
  }
  const expand=ease(ramp(p,0,.42)),clear=release(ramp(p,.48,.94));
  byId('front').setAttribute('r',change.extent*expand);
  byId('echo').setAttribute('r',change.extent*ease(ramp(p,.07,.50)));
  byId('clear').setAttribute('r',change.clear*clear);
  byId('scan').setAttribute('r',change.clear*release(ramp(p,.49,.94)));
  byId('signal').style.opacity=(.48+.47*ease(ramp(p,.22,.46)))*(1-ease(ramp(p,.63,.93)));
  ribbons.style.translate=change.dir*(p<.32?-7*ease(p/.32):10*(1-release(ramp(p,.33,.98))))+'% 0';
  shadow.style.opacity=1-.52*Math.sin(Math.PI*ease(ramp(p,.17,.85)));
  heroLines.forEach((node,i)=>{
    const exit=ease(ramp(p,.025*i,.20+.025*i));
    const enter=release(ramp(p,.39+i*.045,.78+i*.052));
    const initial=change.initial[i];
    const offset=p<.32?initial*(1-exit)+(initial>0?exit:-exit):1-enter;
    change.offsets[i]=offset;
    node.style.translate='0 '+offset*(i<2?112:38)+'%';
    node.style.opacity=i<2?1-Math.abs(offset)**4:1-Math.abs(offset);
  });
  schedulePhone();
}

function selectKind(){
  cancelQuote();
  const key=kind.value;
  const item=categories[key];
  const phone=key==="phone";
  document.body.classList.toggle("accessory",!phone);
  for(const [i,button] of [...picker.children].entries()) button.setAttribute("aria-pressed",kind.selectedIndex===i);
  if(!phone){
    warmVariants(key);
    if(renderModel)renderModel.prepare(key);
    else homePreview(key);
  }
  beginChange(key);
  byId("assembly").hidden=phone;
  byId("assemblyName").textContent=gearScenes[key]?.title||"";
  byId("assemblyText").textContent=gearScenes[key]?.text||"";
  byId("gearPreview").hidden=phone||!!renderModel;


  byId("recover").textContent=item.recover;
  const link=byId("tourLink");
  link.href=phone?"#cover":"#assembly";
  link.textContent=phone?"Inside a phone ↓":"See the parts ↓";
  brand.length=1;
  for(const name of Object.keys(item.models)) brand.add(new Option(name));
  brand.add(new Option("Other"));
  const other=key==="other";
  techType.value=techName.value=brand.value="";
  techType.parentElement.hidden=techType.disabled=!other;
  techType.onchange();
  for(const field of [brand,model,byId("customBrand"),byId("customModel")]){
    field.disabled=other;
    field.closest(".field-group").hidden=other;
  }
  document.querySelector("#how li").textContent=other?"Pick your item and describe its condition.":"Choose your model, age and condition.";
  for(const id of ["customBrand","customModel","condition","age","notes"]) byId(id).value="";
  byId('faultDetails').open=false;
  device.classList.remove("checked");
  for(const error of device.querySelectorAll("small")) error.textContent="";
  for(const field of device.elements) field.removeAttribute("aria-invalid");
  updateModels();
  syncDetails();
  for(const copy of [...captions,byId("assembly").querySelector(".copy")]) {
    copy.style.opacity=copy.style.pointerEvents=copy.style.transform="";
  }
  controls.hidden=true;
  if(!phone) previewKey="";
  updatePreview();
  refreshPhone();
}
kind.onchange=event=>{
  const next=kind.value;
  if(!modelReady(next)){
    event?.stopPropagation();
    kind.value=picker.dataset.active;
    chooseKind(next);
    return;
  }
  clearPending();
  selectKind();
};
function updateModels() {
  model.length = 1;
  for (const name of Object.keys(categories[kind.value].models[brand.value] || {})) model.add(new Option(name));
  model.add(new Option("Other"));
  if (brand.value === "Other") model.value = "Other";
  byId("customBrand").parentElement.hidden = brand.value !== "Other";
  updateCustomModel();
}
function updateCustomModel() {
  byId("customModel").parentElement.hidden = model.value !== "Other";
}
brand.addEventListener("change", updateModels);
model.addEventListener("change", updateCustomModel);

// Each error tells the user what to fix. Hidden custom fields are skipped.
const rules = {
  techType: value=>!value && "Choose an item or select Something else.",
  techName: value=>!value && "Tell us what item you have.",
  brand: () => !brand.value && "Please select a brand.",
  customBrand: value => !value && "Please enter your device brand.",
  model: () => !model.value && "Please select a model.",
  customModel: value => !value && "Please enter your device model.",
  age: value => (!value || !byId("age").validity.valid) && "Please enter a valid age (0-15 years).",
  condition: value => !value && "Please select a condition.",
};

// Link each error to its input for screen readers.
for (const id of Object.keys(rules)) {
  const field = byId(id);
  const error = document.createElement("small");
  error.id = id + "Error";
  error.setAttribute("aria-live", "polite");
  field.setAttribute("aria-describedby", error.id);
  field.after(error);
}
function validate(form) {
  form.classList.add("checked");
  for (const field of form.elements) {
    if (!rules[field.id]) continue;
    const error = byId(field.id + "Error");
    const message = !field.disabled && !field.parentElement.hidden && rules[field.id](field.value.trim());
    if (error.textContent !== (message || "")) error.textContent = message || "";
    field.setAttribute("aria-invalid", String(Boolean(message)));
  }
  return !form.querySelector('[aria-invalid="true"]');
}
for (const form of [device]) {
  form.addEventListener("input", () => {
    if (form === device) hasResult = false;
    if (form.classList.contains("checked")) validate(form);
  });
  form.addEventListener("change", () => {
    if (form.classList.contains("checked")) validate(form);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if(pendingModel){
      pendingModel.after=()=>form.requestSubmit();
      return;
    }
    if (!validate(form)) {
      const invalid=form.querySelector('[aria-invalid="true"]');
      (invalid===conditionField?byId('conditionOptions').firstChild:invalid).focus();
      return;
    }
    showResult();
  });
}

function readDevice(){
  const identity=deviceIdentity();
  return {kind:kind.value,...(techSpec.disabled?{}:{spec:techSpec.value}),brand:identity.make,model:kind.value==="other"?identity.title:model.value==="Other"?byId("customModel").value.trim():model.value,
    age:Number(byId("age").value),condition:byId("condition").value,notes:byId("notes").value.trim()};
}
device.addEventListener("input",cancelQuote);
device.addEventListener("change",event=>{
  if(event.target.tagName==="SELECT")cancelQuote();
});
window.addEventListener("hashchange",()=>{if(location.hash!=="#details" && byId("submitDevice").disabled) cancelQuote();});
function showOtherEstimate(input,prices){
  const {resale,recycling,adjustment,reference,comparison,benchmark,scrap,matches,askCount}=prices;
  const comparable=resale!=null && recycling!=null;
  const sell=comparable && resale>recycling;
  const tie=comparable && resale===recycling;
  const proxy=scrap?.proxy;
  if(comparison)byId("summary").textContent+=" · Compared with "+comparison;
  for(const id of ["resale","recycling"]){
    const card=byId(id),value=prices[id];
    const better=comparable && !tie && (id==="resale"?sell:!sell);
    card.classList.toggle("better",better);
    card.querySelector("b").hidden=!better;
    card.querySelector("strong").textContent=value==null?"Unavailable":value<.01&&value>0?"< ₹0.01":money(value);
    card.querySelector("small").textContent=id==="resale"?
      matches?"Median of "+matches+" local sales":benchmark?"Based on "+benchmark.count+" "+benchmark.source+" asking prices":"Too few recent listings":
      !scrap?"No recent rate":proxy?"Bulk estimate for one microSD card":scrap.source+" · per item";
  }
  byId("advice").textContent=!comparable?"Only one estimate is available":tie?"Ask for a firm quote":sell?"Consider resale":"Consider recycling";
  byId("reason").textContent=(resale==null?"":matches?"Based on local sales. ":"Asking prices can differ from final sale prices. ")+
    (proxy?"A single card may have no cash payout. ":"")+
    (["card","ssd","flash"].includes(otherKey(input.model))?"Back up and erase personal data before handover.":"Confirm the amount with the buyer or recycler before handover.");
  const math=byId("math").querySelector("p");
  math.textContent=(resale==null?(askCount||0)+" matching "+(askCount===1?"listing":"listings")+". At least three are needed. ":
    "The middle price of "+(matches?matches+" recent sales":benchmark.count+" distinct listings")+" is "+money(reference)+". "+
    (adjustment<1?"We applied an estimated "+Math.round(100*(1-adjustment))+"% discount for reported damage. ":"No condition discount was applied. ")+
    (matches?"Sales are matched by age. ":"Listings already cover used items, so no extra age discount was applied. "))+
    (!scrap?"No current recycling price was found.":proxy?
      "No per-card rate was found. We used "+money(scrap.rateKg)+" per kg for mixed e-waste × "+scrap.weightGrams+" g ÷ 1,000 = "+money(recycling)+" per microSD card. ":
      "The recycling estimate uses "+scrap.source+"’s "+scrap.label.toLowerCase()+" rate per item.");
  if(proxy){
    const link=document.createElement("a");
    link.href=scrap.weightUrl;link.target="_blank";link.rel="noopener noreferrer";
    link.textContent="Samsung microSD weight reference ↗";
    math.append(link);
  }
  byId("math").querySelector("ul").replaceChildren();
}

async function showResult(){
  const input=readDevice();
  const ticket=++revision;
  const item=categories[input.kind];
  byId("submitDevice").disabled=true;
  byId("submitDevice").firstChild.textContent="Checking…";
  let prices;
  try{
    if(hazard(input) || location.protocol==="file:") prices=quote(input);
    else {
      const response=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(privateQuote(input)),signal:AbortSignal.timeout(20000)});
      if(!response.ok) throw Error("Service unavailable");
      prices=await response.json();
      if(!prices.risk && !prices.manual && !Array.isArray(prices.materials)) throw Error("Invalid quote");
    }
  }catch{prices=quote(input);}
  if(ticket!==revision) return;
  cancelQuote();
  const {risk,manual}=prices;
  const blocked=Boolean(risk||manual);
  const low=prices.scrap?.low??prices.recycling;
  const high=prices.scrap?.high??prices.recycling;
  const sell=prices.resale>high;
  const close=prices.resale>=low && prices.resale<=high;
  const history=blocked?[]:prices.buybackHistory||[];
  renderBuybackHistory(history);
  byId("evidence").hidden=!prices.sources?.length&&!history.length;
  byId("evidence").open=false;
  renderRates(byId("references"),prices.sources??[]);

  byId("summary").textContent=[input.age+(input.age===1?" year":" years"),input.condition].join(" · ");
  if(!blocked && prices.benchmark?.type==="ceiling" && !prices.matches && input.kind==="phone"){
    byId("summary").textContent+=" · Reference "+prices.benchmark.label.split(" ").slice(-5).join(" ");
  }
  document.querySelector(".pair").hidden=byId("math").hidden=blocked;
  byId("partsStrip").hidden=Boolean(risk);
  byId("resultMaterials").onclick=()=>openMaterials(input,prices.scrap);
  byId("math").open=byId("pricingDetails").open=false;
  byId("pricingDetails").hidden=Boolean(risk)&&byId("evidence").hidden;
  const single=prices.sources?.filter(row=>row.type==="ask")??[];

  showBasis(input,prices,blocked,single);
  showListingEvidence(prices.insights,blocked);
  if(blocked){
    for(const card of document.querySelectorAll(".pair strong")) card.textContent="";
    byId("math").querySelector("p").textContent="";
    byId("math").querySelector("ul").replaceChildren();
    byId("advice").textContent=risk?"Battery safety check needed":"Ask for a manual assessment";
    byId("reason").textContent=risk?safety:"We don’t have a reliable price for this type of device. "+item.recover;
    if(!risk && input.kind==="other" && otherKey(input.model)){
      byId("advice").textContent="Current prices unavailable";
      byId("reason").textContent="We couldn’t verify fresh prices for this item. Check the market price guide or try again after the next update.";
    }
  }else if(input.kind==="other"){
    showOtherEstimate(input,prices);
  }else{
    for(const id of ["resale","recycling"]){
      const card=byId(id);
      card.querySelector("strong").textContent=id==="recycling" && low!==high?money(low)+"–"+money(high):money(prices[id]);
      card.querySelector("small").textContent=id==="resale"?
        prices.matches?"Recent sales":prices.benchmark?(prices.benchmark.type==="ask"?"Median of "+prices.benchmark.count+" asking prices":"Buyback limit"):"Sample estimate":
        prices.scrap?(prices.scrap.proxy?"Earphone rate · approximate":prices.scrap.source):"Sample material estimate";
      if(id==="resale" && prices.benchmark?.type==="ceiling" && !prices.matches && prices.adjustment===1)
        card.querySelector("strong").textContent="Up to "+money(prices.resale);
      const better=!close && (id==="resale"?sell:!sell);
      card.classList.toggle("better",better);
      card.querySelector("b").hidden=!better;
    }
    byId("advice").textContent=close?"Ask for a firm quote":sell?"Consider resale":"Consider recycling";
    byId("reason").textContent=sell?item.check:item.recover;
    const source=prices.benchmark;
    const basis=prices.matches?"Median of "+prices.matches+" recent sales":
      source?(source.type==="ask"?"Median of "+source.count+" "+source.source+" asking prices":source.source+" lists "+source.label+" at up to "+money(source.low))+". This already covers used devices":
      (prices.approximate?"Category":"Model")+" sample price with an age adjustment";
    byId("math").querySelector("p").textContent=basis+". Value before condition adjustment is "+money(prices.reference)+". We deduct "+Math.round(100*(1-prices.adjustment))+"% for condition."+
      (input.notes?" Notes assessed by "+(prices.method||"offline rules")+" ("+prices.grade+").":"")+
      (prices.scrap?" Recycling uses the listed "+prices.scrap.label.toLowerCase()+" rate per item. ":" Recycling uses a sample recovery estimate. ")+
      (prices.scrap?"": "This whole-device example assumes sample weights, 80% recovery and 40% costs. ")+
      (prices.updated?.length?"Updated rates cover "+prices.updated.join(", ")+". Other rates are samples.":"Rates are samples.");
    const list=byId("math").querySelector("ul");
    list.replaceChildren();
    for(const m of prices.scrap?[]:prices.materials){
      const row=document.createElement("li");
      row.textContent=m.metal+" · "+m.grams+" g × ₹"+m.rate+"/g × 80% = ₹"+m.value.toFixed(2);
      list.append(row);
    }
  }
  setupComparison(input,prices);
  captureDevice();
  setupBoard(input,prices);
  connectPlan(input);
  hasResult=true;
  location.hash="result";
}
for(const field of document.querySelectorAll('input,select'))field.autocomplete='off';
function clearSession(){
  mapPermission(false);
  for(const field of document.querySelectorAll('input,select')){
    if(field.type==='checkbox')field.checked=false;
    else if(field.tagName==='SELECT')field.selectedIndex=0;
    else field.value='';
  }
  device.reset();
  byId('marketSearch').reset();
  history.replaceState(null,'',location.pathname+'#home');
  location.reload();
}
byId('reset').onclick=byId('clearSession').onclick=clearSession;
window.addEventListener('pageshow',event=>{if(event.persisted)clearSession()});


// Scroll reveal inspired by React Bits Animated Content, using browser features.
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal");
        observer.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll("li, details").forEach(item => observer.observe(item));
}
// Build a rounded solid from a pair of faces and strips around its perimeter.
// All dimensions use the same units as the 300 by 600 phone frame.
function buildSolid(part) {
  const [width, height, depth, radius] = part.dataset.size.split(" ").map(Number);
  part.style.width = width + "px";
  part.style.height = height + "px";
  part.style.borderRadius = radius + "px";
  part.style.setProperty("--half", depth / 2 + "px");
  if (part.classList.contains("lens")) {
    part.innerHTML = '<div class="face optics"></div><div class="face reverse optics"></div>';
  }

  // Turn each wall outward. The small overlap hides seams between neighbours.
  function wall(x, y, length, angle) {
    if (length <= 0) return;
    const strip = document.createElement("div");
    strip.className = "wall";
    if (length > 400) strip.classList.add("rail");
    if (part.classList.contains("chassis") && angle === Math.PI / 2 && length > 100) {
      strip.classList.add("port");
    }
    strip.style.width = depth + "px";
    strip.style.height = (length + 0.6) + "px";
    strip.style.transform = "translate(-50%,-50%) translate(" + x + "px," + y +
      "px) rotateZ(" + angle + "rad) rotateY(90deg)";

    part.append(strip);
  }
  const turn = Math.PI / 2;
  wall(width, height / 2, height - 2 * radius, 0);
  wall(width / 2, height, width - 2 * radius, turn);
  wall(0, height / 2, height - 2 * radius, turn * 2);
  wall(width / 2, 0, width - 2 * radius, turn * 3);

  // Small internal parts need fewer strips than the outer frame.
  const segments = radius >= 45 ? 8 : 5;
  const arc = turn / segments;
  for (let i = 0; i < 4 * segments; i++) {
    const angle = (i + 0.5) * arc;
    const cx = Math.cos(angle) > 0 ? width - radius : radius;
    const cy = Math.sin(angle) > 0 ? height - radius : radius;
    wall(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle),
      2 * radius * Math.tan(arc / 2), angle);
  }
}
document.querySelectorAll(".solid").forEach(buildSolid);

// Draw surface textures once. The browser keeps them attached to the 3D faces
// while they rotate, so scrolling never needs to redraw individual details.
const surfaceMaps = {};
function paintSurface(selector, w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w * 3;
  canvas.height = h * 3;
  const pen = canvas.getContext("2d");
  pen.scale(3,3);
  paint(pen);
  surfaceMaps[selector] = canvas;
  let image;
  try{image="url("+canvas.toDataURL()+")"}catch{return}
  for (const face of document.querySelectorAll(selector)) {
    face.style.backgroundImage = image;
    face.style.backgroundSize = "100% 100%";
  }
}

function circle(pen, x, y, radius, color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x,y,radius,0,Math.PI * 2);
  pen.fill();
}

// Small variations in brightness simulate the grain of satin glass and metal.
function grain(pen, amount) {
  let image;
  try{image=pen.getImageData(0,0,pen.canvas.width,pen.canvas.height)}
  catch{return} // Privacy modes may restrict canvas readback.
  for (let n = 0; n < image.data.length; n += 4) {
    const shade = (Math.random() - .5) * amount;
    for (let channel = 0; channel < 3; channel++) image.data[n + channel] += shade;
  }
  pen.putImageData(image,0,0);
}

// Rings of polished metal and coated glass with two reflected studio lights.
paintSurface(".optics",300,300,pen => {
  pen.scale(3,3);
  const rim = pen.createConicGradient(.25,50,50);
  ["#0c1013","#b9c8c7","#475457","#fcffff","#5c6364","#14191c","#aab7b8","#f7ffff","#30393c","#0c1013"]
    .forEach((color,i) => rim.addColorStop(i/9,color));
  circle(pen,50,50,50,rim);
  circle(pen,50,50,47,"#1a2024");
  circle(pen,50,50,46,rim);
  const lens = pen.createRadialGradient(50,50,0,50,50,45);
  const colors = ["#020309","#0b1928","#15223a","#020813","#050b0f","#213044","#080b10","#05070a","#1b2024","#07090c","#161b1e"];
  colors.forEach((color,i) => lens.addColorStop(i/10,color));
  circle(pen,50,50,45,lens);
  for (const r of [11,17,21,26,27,30,32,34,41,43]) {
    pen.beginPath();
    pen.arc(50,50,r,0,Math.PI*2);
    pen.strokeStyle = "#bccbd242";
    pen.lineWidth = .42;
    pen.stroke();
  }
  for (const [x,y,r,color] of [[44,41,9,"#6f99eaba"],[58,58,6,"#6d75c99c"],[40,39,3,"#b1ecff"]]) {
    const glow = pen.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);
    glow.addColorStop(1,"transparent");
    circle(pen,x,y,r,glow);
  }
  pen.strokeStyle = "#e3f9ff59";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(50,50,38,3.68,4.66);
  pen.stroke();
  grain(pen,6);
});

// Wrap a fine copper wire around the centre, with a highlight on each turn.
paintSurface(".winding",224,224,pen => {
  pen.fillStyle = "#151719";
  pen.fillRect(0,0,224,224);
  const copper = pen.createConicGradient(.7,112,112);
  ["#6f2c0e","#ffc186","#d8662e","#622107","#dc7539","#ffcf99","#883419","#f59450","#703111","#ffc597","#6f2c0e"]
    .forEach((color,i) => copper.addColorStop(i/10,color));
  for (let radius = 105; radius > 58; radius -= 2.5) {
    for (const [offset, color, thickness] of [[0,copper,2.25],[-.5,"#fff6d595",.48],[.84,"#37160296",.6]]) {
      pen.beginPath();
      pen.arc(112,112,radius+offset,0,Math.PI*2);
      pen.lineWidth = thickness;
      pen.strokeStyle = color;
      pen.stroke();
    }
  }
  for (const [x,y] of [[68,161],[115,173],[153,159]]) circle(pen,x,y,1.3,"#fed786");
  grain(pen,18);
});

// Printed copper paths, solder pads, ceramic capacitors and mounting holes.
paintSurface(".pcb",264,546,pen => {
  pen.fillStyle = "#073e36";
  pen.fillRect(0,0,264,546);
  for (let i=0; i<85; i++) {
    const x = i*3;
    const y = 40 + (i%18)*23;
    pen.strokeStyle = i%3 ? "#407b60" : "#15574a";
    pen.lineWidth = .7;
    pen.beginPath();
    pen.moveTo(x,0);
    pen.lineTo(x,y);
    pen.lineTo(x+29,y+29);
    pen.lineTo(x+29,546);
    pen.stroke();
    circle(pen,x,y,1.2,"#bd9e5f");
  }
  for (let row=0; row<53; row++) {
    for (let col=0; col<19; col++) {
      if (Math.random() < .31) continue;
      const x = 10 + col * 13;
      const y = 10 + row * 10;
      pen.fillStyle = "#041716";
      pen.fillRect(x+1,y+1,10,6);
      pen.fillStyle = Math.random() < .6 ? "#c9c8b7" : "#e5bd65";
      pen.fillRect(x,y,10,5);
      pen.fillStyle = Math.random() < .58 ? "#262827" : "#a67b54";
      pen.fillRect(x+2,y,6,5);
      pen.fillStyle = "#fff6";
      pen.fillRect(x,y,10,1);
    }
  }
  for (const [x,y] of [[17,18],[246,18],[17,527],[246,527]]) {
    circle(pen,x,y,8,"#172321");
    circle(pen,x,y,6,"#ddba66");
    circle(pen,x,y,4,"#0d1413");
  }
  grain(pen,19);
});

// Soft foil creases, heat-sealed seams and a fine printed battery label.
paintSurface(".cell",218,322,pen => {
  const foil = pen.createLinearGradient(0,0,218,20);
  ["#0c0d0e","#484a4b","#27292b","#1e1f20","#252627","#171819","#454749","#101112"]
    .forEach((color,i) => foil.addColorStop([0,.05,.12,.36,.69,.92,.975,1][i],color));
  pen.fillStyle=foil;
  pen.fillRect(0,0,218,322);
  for (let i=0;i<150;i++) {
    const x = Math.random()*218;
    const y = i%2 ? 3 : 319;
    pen.beginPath();
    pen.moveTo(x,y);
    pen.lineTo(x+3,y);
    pen.lineTo(x+Math.random()*16-8,y+(i%2 ? 1 : -1)*Math.random()*19);
    pen.fillStyle = i%3 ? "#00000030" : "#ffffff17";
    pen.fill();
  }
  pen.fillStyle="#babbbc";
  pen.font="7px monospace";
  pen.fillText("W-LI  /  CELL MODULE",26,205);
  pen.fillText("DO NOT CRUSH OR PUNCTURE",26,217);
  pen.fillRect(26,230,164,.7);
  grain(pen,13);
});

// The preview and results share the same name, including custom entries.
function deviceIdentity() {
  if(kind.value==="other"){
    const title=techType.value==="custom"?techName.value.trim():techTypes[techType.value]||"";
    return {make:"Unspecified",shortName:title,title};
  }
  const make = brand.value === "Other" ? byId("customBrand").value.trim() : brand.value;
  const name = model.value === "Other" ? byId("customModel").value.trim() : model.value;
  const shortName = make && name.toLowerCase().startsWith(make.toLowerCase() + " ")
    ? name.slice(make.length + 1) : name;
  return {make, shortName, title:[make,shortName].filter(Boolean).join(" ")};
}

// Draw a chipped edge and branching cracks only on the Damaged finish.
function drawCracks(p, shine) {
  // Fixed coordinates keep the cracks still while the phone tilts.
  const cracks = [
    [440,685,375,621,340,570,263,539,220,470,163,442,103,366,0,338],
    [440,685,405,595,426,528,401,467,425,418,411,345,466,250,456,199,512,91],
    [440,685,458,613,489,579,512,498],
    [440,685,512,626], [440,685,478,711,512,709],
    [440,685,432,748,459,822,435,851,440,931,398,1024],
    [440,685,365,726,331,793,251,837,240,862,142,911,112,973,33,1024],
    [440,685,349,688,311,713,224,691,164,719,64,695,0,728],
    [440,685,404,663,356,665,305,620,254,610],
    [440,685,476,758,512,786],
    [340,570,350,516,323,462,329,397], [426,528,477,495,486,463],
    [365,726,328,741,286,758], [224,691,198,634,155,591],
    [405,595,375,621,349,688,365,726,432,748,478,711],
    [414,659,433,640,451,652,481,651,471,696,451,711,418,698,400,685,414,659]
  ];
  for (const path of cracks) {
    p.beginPath();
    p.moveTo(path[0],path[1]);
    for(let k=2;k<path.length;k+=2) p.lineTo(path[k],path[k+1]);
    p.strokeStyle="#15181a";
    p.lineWidth=4;
    p.stroke();
    p.strokeStyle=shine;
    p.lineWidth=1.6;
    p.stroke();
  }
  circle(p,440,685,11,"#222");
  circle(p,443,681,6,shine);
}

// Only the rear texture changes when someone edits a name or condition.
// Preserve each chosen colour when moving between the form and results.
const chosenFinishes = new Map();
const modelButtons = byId("modelFinishes");
let activeModel = "";
let previewTint = null;

function updateFinishes(name) {
  if (activeModel === name) return;
  activeModel = name;
  modelButtons.replaceChildren();
  const palette = modelFinishes[name];
  if (!palette) {
    previewTint = null;
    preview.style.removeProperty("--paint");
    preview.classList.remove("has-paint");
    return;
  }
  for (const [label, colour] of Object.entries(palette)) {
    const button = document.createElement("button");
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label",label);
    button.style.setProperty("--tone",colour);
    button.onclick = () => {
      chosenFinishes.set(name,label);
      updatePreview();
    };
    modelButtons.append(button);
  }
}

function applyFinish() {
  if (!activeModel) return "";
  const label = chosenFinishes.get(activeModel) || modelButtons.firstChild.title;
  const hex = modelFinishes[activeModel][label];
  previewTint = hex.slice(1).match(/../g).map(pair => parseInt(pair,16)/255);
  for (const button of modelButtons.children) {
    button.setAttribute("aria-pressed",button.title === label);
  }
  preview.classList.add("has-paint");
  preview.style.setProperty("--paint",hex);
  return label;
}

// Position each original vector mark on the back of its phone.
function drawLogo(p,info) {
  const mark = info.logo;
  if (!mark) return;
  const [w,h,path] = phoneLogos[mark];
  const [x,y,width,vertical] = {
    Apple:[256,512,110], Samsung:[256,860,153], OnePlus:[256,512,82],
    Redmi:[80,837,125,true], Xiaomi:[78,868,57], Realme:[77,842,129,true]
  }[mark];
  p.save();
  p.translate(x,y);
  if (vertical) p.rotate(-Math.PI/2);
  p.scale(width/w,width/w);
  p.translate(-w/2,-h/2);
  // Red adds reflected light in the shader, keeping the logo visible on black.
  const dark = previewTint && Math.max(...previewTint) < .46;
  p.fillStyle = dark ? (renderModel ? "#bd5050" : "#aaa") : "#525252";
  p.fill(new Path2D(path),"evenodd");
  p.restore();
}

function rearTexture(info) {
  const sheet = document.createElement("canvas");
  sheet.width=512;
  sheet.height=1024;
  const p=sheet.getContext("2d");
  p.fillStyle="#fff";
  if (!info.fallback) p.fillRect(0,0,512,1024);
  const style = info.style;
  if (style.plate) {
    const [x,y,w,h,r] = style.plate;
    p.save();
    p.scale(512/295,1024/595);
    p.shadowColor="#0009";
    p.shadowBlur=15;
    p.shadowOffsetY=8;
    p.beginPath();
    p.roundRect(x+147.5-w/2,y+297.5-h/2,w,h,r);
    p.fill();
    p.restore();
  }
  // Surface details are painted once per selection, outside the animation loop.
  if (info.finish === "Flowy Emerald") {
    p.save();
    for (let i=0;i<110;i++) {
      const y = 13*i - 125;
      p.strokeStyle = i%3 ? "#0000000a" : "#00000015";
      p.lineWidth = 1 + 5 * Math.abs(Math.sin(i));
      p.beginPath();
      p.moveTo(0,y);
      p.bezierCurveTo(175,y-260*Math.cos(i*.04),215,y+167,512,y-83);
      p.stroke();
    }
    p.restore();
  }
  if (style === cameraStyles.watch) {
    p.fillStyle="#bdbdbd";
    p.fillRect(251,0,10,1024);
    p.fillStyle="#eee";
    p.fillRect(254,0,4,1024);
  }
  if (info.home) {
    p.textAlign="center";
    p.fillStyle="#343434";
    p.font="bold 51px Arial";
    p.fillText("wealthora.",256,915);
  } else {
    drawLogo(p,info);
  }
  // The shader uses red as a reflection mask. The fallback draws white directly.
  if (info.damaged) drawCracks(p,renderModel ? "#ff3838" : "#fff");
  return sheet;
}

// Put the detailed surface drawings into a single texture. Each cell is
// 512 by 1024 pixels. The graphics card reads it without any network calls.
function makeAtlas() {
  const atlas=document.createElement("canvas");
  atlas.width=atlas.height=2048;
  const p=atlas.getContext("2d");
  function tile(number) {
    p.setTransform(1,0,0,1,number%4*512,Math.floor(number/4)*1024);
  }
  [".optics",".winding",".pcb",".cell"].forEach((name,i)=>{
    tile(i+1);
    p.drawImage(surfaceMaps[name],0,0,512,1024);
  });
  tile(0);
  p.drawImage(rearTexture({home:true,style:cameraStyles.standard}),0,0);
  tile(4);
  p.fillStyle="#d2d4d0";
  p.textAlign="left";
  p.font="bold 56px Arial";
  p.fillText("Li-ion",56,145);
  p.font="25px Arial";
  p.fillText("Rechargeable cell",56,202);
  p.font="20px monospace";
  p.fillText("Lithium-ion polymer",56,819);
  p.fillText("Recycle responsibly",56,862);
  for (let i=0;i<108;i++) p.fillRect(56+3*i,272,i%3?1:3,65);
  tile(6);
  p.fillStyle="#242528";
  p.fillRect(0,0,512,1024);
  p.fillStyle="#b9babc";
  p.font="bold 106px Arial";
  p.fillText("W1",57,360);
  p.font="40px monospace";
  p.fillText("WL 3810",57,650);
  p.fillText("SOC  06",57,712);

  // Fine flowing lines form the OLED wallpaper. Its brightness stays
  // independent of the lights shining on the front glass.
  p.save();
  tile(5);
  p.fillStyle="#171538";
  p.fillRect(0,0,512,1024);
  p.beginPath();
  p.rect(0,0,512,1024);
  p.clip();
  for(let i=0;i<900;i++) {
    const t=i/900;
    p.strokeStyle="hsl("+(226+t*34)+" 76% "+(10+68*Math.pow(Math.sin(t*Math.PI*2),8))+"%)";
    p.lineWidth=1.6;
    p.beginPath();
    p.moveTo(-20,420+800*t);
    p.bezierCurveTo(275,500+610*t,230,1250*t-380,530,1080*t+90);
    p.stroke();
  }
  p.restore();
  tile(7);
  p.drawImage(atlas,512,1024,512,1024,0,0,512,1024);
  p.save();
  p.translate(256,512);
  p.rotate(Math.PI/2);
  p.fillStyle="white";
  p.textAlign="center";
  p.font="bold 74px Arial";
  p.fillText("wealthora.",0,28);
  p.fillRect(-85,216,170,6);
  p.restore();
  tile(5);
  p.fillStyle="white";
  p.textAlign="center";
  p.font="bold 128px Arial";
  p.fillText("09:41",256,245);
  p.fillRect(183,991,146,7);
  return atlas;
}

// The vertex shader rotates each component, then the whole phone.
// The fragment shader shades each pixel using its material and viewing angle.
function createRenderer(canvas) {
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"high-performance"});
  if (!gl) return null;
  const program=gl.createProgram();
  function compile(type, source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 uv;
    layout(location=3) in float material;
    layout(location=4) in float part;
    uniform vec4 placement[5];
    uniform vec2 rotation[5];
    uniform vec3 pose;
    uniform vec3 flight;
    uniform float overscan;
    uniform float aspect;
    out vec3 N,P;
    flat out int assembly;
    out vec3 world;
    out vec2 tex;
    flat out int kind;
    mat2 spin(float angle){
      float a=radians(angle);
      return mat2(cos(a),sin(a),-sin(a),cos(a));
    }
    vec3 rotatePoint(vec3 q,vec2 angle){
      q.zx=spin(angle.x)*q.zx;
      q.xy=spin(angle.y)*q.xy;
      return q;
    }
    vec3 turn(vec3 q){
      q.zx=spin(pose.x)*q.zx;
      q.yz=spin(pose.y)*q.yz;
      q.xy=spin(pose.z)*q.xy;
      return q;
    }
    void main(){
      int id=int(part);
      P=point;assembly=id;
      vec4 location=placement[id];
      world=turn((rotatePoint(point,rotation[id])*location.w+location.xyz)*vec3(aspect,1.,1.));
      N=turn(rotatePoint(normal,rotation[id]));
      kind=int(material);
      tex=uv;
      gl_Position=vec4(world.x/465.,-world.y/465.,-world.z/950.,1.-world.z/2150.);
      gl_Position.xy=(gl_Position.xy*flight.z+flight.xy*gl_Position.w)/overscan;
    }`);
  compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 N,P;
    flat in int assembly;
    uniform int design,sideMark,rightMark,highlight;
    uniform float keyHeight;
    in vec3 world;
    in vec2 tex;
    flat in int kind;
    uniform sampler2D atlas, labels;
    uniform float visibility;
    uniform vec3 tint;
    uniform float landscape;
    uniform int mouseMode,mousePrint;
    uniform bool isPower;
    out vec4 pixel;
    vec4 lettering(int id,vec2 coord){
      return texture(labels,(vec2(id%16,id/16)+clamp(coord,.01,.99))/16.);
    }
    vec3 sampleTile(int tile){
      vec2 cell=vec2(tile%4,tile/4);
      vec2 st=clamp(tex,.004,.996);
      return texture(atlas,(cell+st)/vec2(4.,2.)).rgb;
    }
    // A pair of soft studio panels reflected in the machined rim.
    float light(vec3 r,vec3 direction,float sharpness){
      return pow(max(0.,dot(r,normalize(direction))),sharpness);
    }
    void main(){
      vec3 n=normalize(N);
      vec3 eye=normalize(vec3(0.,0.,2150.)-world);
      vec3 r=reflect(-eye,n);
      float edge=pow(max(0.,1.-abs(dot(eye,n))),3.);
      float key=max(0.,dot(n,normalize(vec3(-.5,-.85,.7))));
      float soft=light(r,vec3(-.58,-.77,1.),3.);
      float stripe=light(r,vec3(-.8,-.35,.8),48.)+light(r,vec3(.92,.3,.2),16.);
      float noise=fract(sin(dot(floor(tex*vec2(990.,1980.)),vec2(41.18,12.71)))*41352.1)-.5;
      float reflection=.14+.33*soft+.58*stripe+.28*edge;
      // Narrow light panels running across the side rails.
      float band=r.y+.0016*world.y+.0003*world.x;
      reflection+=.48*exp(-pow(abs(band+.45)*8.,2.))+.25*exp(-pow(abs(band-.52)*12.,2.));
      reflection+=.15*smoothstep(.75,.97,abs(r.x));
      vec3 col=vec3(.025,.027,.03)+.07*soft;
      if(kind==1) col=vec3(.8,.88,.94)*reflection+.15;
      if(kind==2) col=vec3(.092,.102,.109)+reflection*.19;
      if(kind==3) col=vec3(.91,.46,.15)*(.5+reflection);
      if(kind==4) col=vec3(.98,.75,.32)*(.62+reflection);
      if(kind==5 || kind==14){
        vec3 satin=tint*(.55+.45*key-world.y*.00068)+.21*soft+.025*noise;
        if(kind==5) {
          vec3 printColor=sampleTile(0);
          satin=satin*printColor.g+vec3(max(0.,printColor.r-printColor.g));
        }
        else satin=satin*.85+.09*stripe;
        float sweep=smoothstep(.72,1.,dot(r,normalize(vec3(-.9,-.65,.36))));
        col=satin+vec3(edge*.37+.12*stripe+.14*sweep);
      }
      if(kind==6){
        col=sampleTile(1)*.89+.038*soft+.095*stripe+.36*edge;
        float glint=length(tex-vec2(.34+.1*r.x,.34+.12*r.y));
        col+=vec3(.42,.56,.8)*exp(-glint*glint*650.);
        float radius=length(tex-.5);
        col+=vec3(.035,.064,.095)*exp(-abs(radius-.32)*72.)*(.6+.4*r.x);
        col+=vec3(.065,.033,.098)*light(r,vec3(.53,.46,.9),35.);
        col+=vec3(.52,.71,1.)*light(r,vec3(-.65,-.2,1.),65.)*.09;
      }
      if(kind==7) col=sampleTile(2)*(.7+.42*key+.34*stripe);
      if(kind==8) col=sampleTile(3)*(.74+.4*key)+.045*stripe;
      if(kind==9) col=sampleTile(4)*(.81+.29*key)+.076*soft+.048*stripe;
      if(kind==10) col=sampleTile(landscape>.5 ? 7 : 5)+.08*soft+.14*stripe+.28*edge;
      if(kind==11) col=sampleTile(6)+.06*soft+.025*noise;
      if(kind==12) col=mix(vec3(.74,.78,.79),tint,.25)*(.22+reflection*1.1)+.018*noise;
      if(kind==13) col=vec3(1.,.94,.81)*(.96+.04*cos(length(tex-.5)*145.));
      if(kind>=15){
        vec3 ivory=vec3(.96,.937,.882);
        vec3 base=ivory;
        float gloss=.12;
        if(kind==15 || kind==21)base=vec3(.985,.987,1.);
        if(kind==16)base=vec3(.134,.149,.159);
        if(kind==18)base=vec3(1.,.39,.11);
        if(kind==22)base=vec3(.115,.175,.216);
        if(kind==23)base=vec3(.714,.725,.708);
        if(kind==21)gloss=.23;
        if(kind==16 || kind==22)gloss=.075;
        if(kind==24){
          vec2 panel=mouseMode==3?tex/vec2(154.,267.):P.xy/vec2(154.,267.);
          if(mouseMode==1){
            base=vec3(.955,.97,.99);
            gloss=.275;
          }else{
            float split=panel.y+.185-.048*panel.x*panel.x;
            float seam=min(abs(split),split<0.?abs(panel.x)*.63:1.);
            vec3 shell=mouseMode==0?ivory:mouseMode==2?vec3(.231,.244,.26):mouseMode==3?vec3(.34,.35,.37):vec3(.155,.164,.185);
            float wall=P.z-.15*P.y-8.+.00053*P.y*P.y;
            float channel=min(seam,abs(wall)*.004);
            base=mix(vec3(.044),shell,smoothstep(.002,.008,channel))+.07*exp(-abs(channel-.01)*260.);
            if(wall<0.){
              vec2 grid=vec2(P.y/7.,P.z/6.);
              grid.x+=.5*mod(floor(grid.y),2.);
              float d=length(fract(grid)-.5);
              base=vec3(.094+.073*smoothstep(.19,.34,d));
              gloss=.045;
            }
            if(mouseMode==2 && panel.y>-.15)base+=.018*sin(111.*length(panel-vec2(-1.35,1.2)));
            if(mouseMode==3 && abs(wall+11.)<4.)base=vec3(.74,.17,.09);
            if(mouseMode==0 && abs(wall+8.)<1.6)base=vec3(.53,.37,.21);
            float slot=length(vec2(P.x,max(abs(P.y+141.)-38.,0.)));
            if(P.z<38. && slot<36.)base=vec3(.032);
            base*=.38+.62*smoothstep(23.,36.,slot);
          }
          vec2 mark=vec2(panel.x/(mouseMode==1?.33:.48),(panel.y-.47)/(mouseMode==1?.19:.205))+.5;
          if(P.z>15. && all(lessThan(abs(mark-.5),vec2(.5)))){
            vec4 stamp=lettering(mousePrint,mark);
            base=mix(base,stamp.rgb,stamp.a*.84);
          }
        }
        if(kind==26){base=vec3(.54,.49,.72);gloss=.16;}
        if(kind==27){base=vec3(.12,.31,.38);gloss=.22;}
        if(kind==28){base=vec3(.27,.30,.34);gloss=.105;}
        if(kind==29){base=vec3(.76,.79,.82);gloss=.23;}
        if(kind==30){
          if(isPower){
            float screen=1.-smoothstep(.37,.39,tex.x+.17*tex.y);
            base=vec3(.012,.019,.025)+.035*screen+.009*sin(tex.y*140.);
            gloss=.095;
          }else{base=vec3(.11,.12,.135)+.035*length(tex-.5);gloss=.045;}
        }
        if(kind==31){base=vec3(.99,.78,.24);gloss=.14;}
        if(kind==25){
          // Alternate which diagonal strand passes over its neighbour.
          vec2 braid=vec2(12.*tex.x+296.*tex.y,12.*tex.x-296.*tex.y);
          float over=mod(dot(floor(braid),vec2(1.)),2.);
          float fiber=mix(braid.x,braid.y,over);
          float fade=1.-smoothstep(.24,.8,max(fwidth(braid.x),fwidth(braid.y)));
          float weave=sin(fract(fiber)*3.14159)-.63+.09*cos(25.133*fiber);
          base=vec3(.21,.265,.252)+fade*(.21*weave+.042*(over-.5));
          gloss=.07;
        }
        if(kind==20){
          vec2 hole=fract(tex*vec2(48.,28.))-.5;
          base=vec3(.046+.12*smoothstep(.21,.4,length(hole)));
          gloss=.04;
        }
        // Long studio softboxes, narrow reflection cards and a dark horizon.
        float rough=kind==21?.075:kind==29?.16:.38;
        
        float horizon=r.y+.00084*world.y-.22*r.x;
        float hood=1.-smoothstep(.19,.19+rough,abs(horizon+.64));
        float rimLight=1.-smoothstep(.042,.042+rough,abs(r.x-.78+.18*r.y));
        float strip=1.-smoothstep(.045,.045+rough,abs(r.x+.73-.22*r.y));
        float bounce=exp(-pow(abs(horizon-.85)*3.,2.));
        float ambient=.52+.38*key+.145*soft-.153*n.y-world.y*.00013+.08*n.z;
        float grain=kind==21?.002:.019;
        if(kind==16 || kind==28)grain=.025;
        if(kind==15)ambient+=.08;
        if(kind==25)gloss=.095;
        float occ=clamp(length(N),.45,1.);
        vec3 reflectionColor=vec3(.91,.965,1.)*(hood*.63+rimLight*.56+strip*.87+soft*.14)
          +vec3(1.,.91,.78)*bounce*.37;
        if(kind==21){
          base*=vec3(.985,.99,1.);
          ambient=.62+.22*key-.145*n.y+.057*n.z;
          gloss=.155;
        }
        if(kind==29){
          float sweep=r.y+.0019*world.y-.0009*world.x;
          float brushed=fract(sin(floor(P.x*1.9)*2.89)*481.2)-.5;
          ambient=.58+.14*key+.23*exp(-pow(abs(sweep+.5)*3.4,2.))+.045*brushed;
          gloss=.21;
        }
        if(design==6){
          if(kind==27)ambient+=.13*sin(world.x*.012)+.045*noise;
          if(kind==16)ambient+=.08*smoothstep(-180.,180.,world.x)+.105*noise;
          if(kind==22)ambient+=.13*cos(.016*world.x+.005*world.y);
        }
        if(design==5){
          // Short-range occlusion at the foot of each key and the plate.
          if(assembly==0 && kind<32)ambient*=.68+.32*smoothstep(10.,keyHeight,P.z);
          if(assembly==2)ambient*=.79;
        }
        if(design==4 && kind==28 && P.z>=69. && P.y< -31.){
          float dotGrid=length(fract(P.xy*.24)-.5);
          base*=.69+.23*smoothstep(.13,.29,dotGrid);
          gloss=.09;
        }
        if(design==4 && kind==15 && assembly==0 && P.z>0.){
          vec2 p=vec2(abs(P.x),P.y);

          float waist=130.+.3*(p.y-25.)-16.*exp(-pow(abs(p.y-3.)/34.,2.));

          if(p.x<waist && p.y>-35.)base=vec3(.103,.116,.135);
          if(p.y>-35.)base*=.62+.38*smoothstep(.3,3.,abs(p.x-waist));
          float stick=length(p-vec2(91.,53.));
          base*=.52+.48*smoothstep(43.,62.,stick);
          vec2 button=abs(p-vec2(181.,-55.));
          float socket=length(vec2(max(button.x,button.y)-(P.x<0.?31.:44.),min(button.x,button.y)));
          if(p.y<8. && p.x>116.)base*=.3+.7*smoothstep(17.,23.,socket);
          }
        if(design==4 && kind==15 && P.z<=0.){
          base*=.6+.4*smoothstep(0.,2.,abs(P.z+9.));
          if(abs(P.x)>175. && P.y>12.)base+=.045*noise;
        }
        if(design>=1 && design<=3 && assembly<2 && (kind==21||kind==26||kind==16)){
          // The grille, microphone and joint lines follow the curved mould.
          vec2 p=tex;
          float d;
          if(design==2){
            vec2 q=p-vec2(1.,-52.);
            d=length(vec2(max(0.,abs(q.x+.26*q.y)-18.),q.y-.26*q.x))-8.;
            d=min(d,length(p-vec2(46.,-13.))-3.9);
            d=min(d,length(p-vec2(-24.,49.))-3.);
            float joint=abs(length((p-vec2(2.,-5.))*vec2(1.,.91))-72.);
            base*=.64+.36*smoothstep(.1,1.9,joint);
          }else{
            vec2 q=p-vec2(30.,-17.);
            d=length(vec2(max(abs(q.x-.68*q.y)-13.,0.),q.y+.68*q.x))-13.;
            d=min(d,length((p-vec2(-37.,13.))*vec2(1.,.81))-7.);
            d=min(d,length(p-vec2(48.,60.))-2.6);
            base*=.63+.37*smoothstep(.1,1.6,abs(p.x+.33*p.y+54.));
            if(p.y>70. && p.y<132. && abs(p.x-49.)<11.)base*=.9;
            if(p.y>131. && p.y<146. && abs(p.x-51.)<6.){
              vec4 mark=lettering(assembly==0?sideMark:rightMark,vec2((p.x-51.)/12.,(p.y-139.)/15.)+.5);
              base=mix(base,vec3(.29),mark.a);
            }
          }
          float holes=length(fract(vec2(p.x*.72,p.y*.67)+vec2(.5*mod(floor(p.y*.67),2.),0.))-.5);
          float meshShade=.13+.13*smoothstep(.18,.42,holes)*(1.-smoothstep(.35,1.1,fwidth(p.x)));
          if(P.z<12.){
            // Interior sensor and charging contacts face the charging wells.
            d=design==2?length(p-vec2(-11.,-20.))-7.:length((p-vec2(-3.,-5.))*vec2(1.,.83))-10.;
          }
          float mask=1.-smoothstep(-.45,.45,d);
          base=mix(base,vec3(meshShade)*smoothstep(.2,2.5,-d),mask);
          base+=.1*exp(-abs(d-.75)*3.);
          gloss=mix(gloss,.025,mask);
        }
        if(design>=1 && design<=3 && (assembly==4||assembly==2) && (kind==21||kind==26||kind==16)){
          vec3 casePoint=design==2?P/vec3(.91,1.,1.56):P;
          float depth=assembly==4?casePoint.y-137.:-(casePoint.z+80.)-.35*(casePoint.y-129.);
          float bowl=1.-smoothstep(57.,82.,abs(abs(casePoint.x)-94.));
          ambient*=1.-.43*bowl*smoothstep(0.,44.,depth)*(1.-smoothstep(62.,83.,abs(casePoint.z)));
        }
        // Keep highlights narrow on glazed plastic and wider on satin
        // keycaps. Fade tiny surface marks before they alias during a turn.
        float coat=kind==21||kind==26||(kind==24&&mouseMode==1)?1.:0.;
        float metal=kind==29?1.:0.;
        float glint=light(r,vec3(-.38,-.66,.93),mix(17.,96.,coat));
        float fresnel=pow(1.-clamp(abs(dot(n,eye)),0.,1.),5.);
        float micro=1.-smoothstep(.65,2.4,length(fwidth(P.xy)));
        vec3 bounceTint=mix(vec3(1.),vec3(1.04,.99,.92),max(n.y,0.));
        vec3 sheen=vec3(.84,.91,1.)*glint*(.024+.18*coat+.12*metal);
        if(design==5&&assembly==0)ambient*=.9+.1*smoothstep(.05,.92,abs(n.z));
        if(design==6&&kind==22)ambient+=.012*micro*sin(P.x*3.2);
        col=base*ambient*bounceTint+gloss*(reflectionColor+.48*edge)+grain*noise*micro;
        col+=sheen+(.025+.1*coat+.08*metal)*fresnel;
        col*=occ;
        vec3 peaks=max(col-.89,vec3(0.));
        col=min(col,vec3(.89))+.11*(1.-exp(-peaks*9.));
        if(kind==19)col=vec3(.29,.985,.67);
        if(kind>=32){
          vec4 ink=lettering(kind-32,tex);
          if(ink.a<.29)discard;
          col=ink.rgb*(.82+.21*key);
        }
      }
      if(assembly==3 && highlight>0){
        if(kind==highlight){
          vec3 hue=kind==4?vec3(1.,.76,.08):kind==3?vec3(1.,.38,.08):kind==11?vec3(.32,1.,.78):vec3(.85,.94,1.);
          col=hue*(.95+.23*key)+col*.14;
        }else col=mix(col,vec3(.085,.085,.115),.58);
      }
      pixel=vec4(col*visibility,visibility);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  let mesh=makePhoneMesh();
  // Each device has a persistent vertex array. Switching only changes bindings.
  function upload(data){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer=gl.createBuffer(),elements=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
    let offset=0;
    [3,3,2,1,1].forEach((length,index)=>{
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,length,gl.FLOAT,false,40,offset);
      offset+=length*4;
    });
    return {vao,buffer,elements,count:data.indices.length};
  }
  const objects={phone:upload(mesh)};
  // Keep homepage meshes resident and reuse one slot for form selections.
  let selectedMesh;
  function prepare(key,variant=""){
    if(!variant)return objects[key]??=upload(takeMesh(key));
    if(selectedMesh?.key!==key || selectedMesh.variant!==variant){
      if(selectedMesh){
        gl.deleteVertexArray(selectedMesh.vao);
        gl.deleteBuffer(selectedMesh.buffer);
        gl.deleteBuffer(selectedMesh.elements);
      }
      selectedMesh={key,variant,...upload(takeMesh(key,variant))};
    }
    return selectedMesh;
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  // Preserve small legends and logos at oblique viewing angles.
  const filtering=gl.getExtension('EXT_texture_filter_anisotropic');
  function filterSurface(){
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    if(filtering)gl.texParameterf(gl.TEXTURE_2D,filtering.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(4,gl.getParameter(filtering.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  filterSurface();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,makeAtlas());
  gl.generateMipmap(gl.TEXTURE_2D);
  const uniform=name=>gl.getUniformLocation(program,name);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  filterSurface();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,labelAtlas());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(uniform("labels"),1);
  gl.activeTexture(gl.TEXTURE0);
  const highlight=uniform("highlight");
  const flight=uniform("flight"),visibility=uniform("visibility");
  const pose=uniform("pose"), placement=uniform("placement[0]"), rotation=uniform("rotation[0]"), tint=uniform("tint");
  const design=uniform('design'),keyHeight=uniform('keyHeight');
  gl.uniform1i(uniform('rightMark'),ink('R')-32);
  gl.uniform1i(uniform('sideMark'),ink('L')-32);
  const isPower=uniform("isPower");
  const mouseMode=uniform("mouseMode"),mousePrint=uniform("mousePrint");
  const orientation=uniform("landscape");
  // The hero phone uses anodised tangerine. Selected finishes take precedence.
  const defaultTint=[.98,.32,.075];
  const aspect=uniform("aspect"),overscan=uniform("overscan");
  let phoneAspect=1;
  gl.uniform1f(aspect,1);
  // Keep the final image sharp. During motion, avoid saturating software
  // rasterizers with a large transparent antialiased surface.
  const debug=gl.getExtension("WEBGL_debug_renderer_info");
  const software=debug && /SwiftShader|llvmpipe|Basic Render Driver|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  let last=null;
  let stillTimer=0,refine=false;
  function renderSize(moving){
    const size=moving && software ? Math.min(fullSize,480) : fullSize;
    if(canvas.width!==size)canvas.width=canvas.height=size;
  }
  // Restart from the exact displayed poses when a new choice interrupts a swap.
  // Positions are in stage pixels so a wider product never kicks its neighbour.
  let displayed=[],transition=null,activeKey="";

  function draw(view,travel,opacity,frame,overlap){
    const obj=prepare(view.key,view.variant);
    gl.bindVertexArray(obj.vao);
    const mode=Math.max(0,["","magicMouse","master","compactMouse","wiredMouse"].indexOf(view.variant));
    const style=view.key==='earbuds'?(['buds','budsPro'].includes(view.variant)?2:view.variant==='airdopes'?3:1):
      view.variant==='controller'?4:view.key==='keyboard'?5:view.key==='power'?6:view.key==='other'?7:0;
    gl.uniform1i(design,style);
    gl.uniform1f(keyHeight,view.variant==='magicKeys'?15:(!view.variant||view.variant==='keychron')?40:19);
    gl.uniform1i(isPower,view.key==="power"?1:0);
    gl.uniform1i(mouseMode,mode);
    gl.uniform1i(mousePrint,ink(["w.","Apple","~logi","~logi","~DELL"][mode])-32);
    gl.uniform1f(aspect,view.key==="phone"?phoneAspect:1);
    gl.uniform1f(orientation,Math.abs(view.roll)>46 ? 1 : 0);
    gl.uniform3f(pose,view.yaw+travel*118,view.pitch+Math.abs(travel)*12,view.roll+travel*9);
    gl.uniform3fv(tint,view.tint);
    gl.uniform4fv(placement,view.points);
    gl.uniform2fv(rotation,view.turns);
    gl.uniform1f(visibility,opacity);
    const r=frame.scale*465;
    gl.uniform3f(flight,(view.x-frame.x)/r+travel*.135,(frame.y-view.y)/r+.105*Math.sin(Math.abs(travel)*Math.PI),
      view.scale/frame.scale*(1-.145*Math.abs(travel)));
    if(overlap){
      // Resolve the nearest opaque surface before fading it over the departing mesh.
      gl.colorMask(false,false,false,false);
      gl.drawElements(gl.TRIANGLES,obj.count,gl.UNSIGNED_INT,0);
      gl.colorMask(true,true,true,true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.drawElements(gl.TRIANGLES,obj.count,gl.UNSIGNED_INT,0);
    if(overlap)gl.disable(gl.BLEND);
  }
  function render(yaw,pitch,roll,x,y,scale){
    const key=kind.value;
    const view={key,variant:key==="phone"||byId("details").hidden?"":preview.dataset.variant,yaw,pitch,roll,x,y,scale,points:positions.slice(),turns:angles.slice(),
      tint:previewTint || defaultTint};
    if(change && activeKey && (activeKey!==key || transition?.owner!==change)){
      const direction=change.dir;
      const returning=displayed.find(item=>item.view.key===key);
      transition={
        owner:change,direction,
        from:displayed.filter(item=>item.view.key!==key && item.opacity>.04).slice(-2),
        travel:returning?.travel??direction,opacity:returning?.opacity??0
      };
    }
    activeKey=key;
    if(!change || reduceMotion.matches || !byId("details").hidden)transition=null;
    const moving=!!transition || (!!last && !reduceMotion.matches && !refine &&
      (Math.abs(last.yaw-yaw)+Math.abs(last.pitch-pitch)+Math.abs(last.roll-roll)>.02 || Math.abs(velocity)>.002));
    clearTimeout(stillTimer);
    renderSize(moving);
    refine=false;
    if(moving)stillTimer=setTimeout(()=>{refine=true;schedulePhone()},180);
    displayed=[];
    if(transition){
      const p=ramp(change.tick-change.start,0,swapMs);
      // Anticipation, a quick turn through edge-on, then a small damped settle.
      const twist=ramp(p,.18,.565);
      const out=twist**2.6-.065*Math.sin(Math.PI*ease(ramp(p,.02,.38)));
      const enter=1-(1-ramp(p,.435,.975))**3.25;
      const blend=ease(ramp(p,.465,.535));
      const settle=.04*Math.sin(Math.PI*ramp(p,.65,1));
      for(const item of transition.from){
        const opacity=item.opacity*(1-blend);
        const exit=-transition.direction;
        if(opacity>.01)displayed.push({view:item.view,travel:item.travel+(exit-item.travel)*out,opacity});
      }
      displayed.push({view,travel:transition.travel*(1-enter-settle),
        opacity:transition.opacity+(1-transition.opacity)*blend});
      schedulePhone();
    }else displayed.push({view,travel:0,opacity:1});
    // Add room for both silhouettes, compensating in clip space so their
    // apparent size and position stay constant at both ends of the transition.
    const margin=transition?1.26:1;
    canvas.style.scale=String(margin);
    gl.uniform1f(overscan,margin);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Some drivers compile blend and depth-only variants on their first draw.
    // Warm both with one triangle while the initial loading screen is still up.
    if(!last){
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0,0,1,1);
      gl.bindVertexArray(objects.phone.vao);
      gl.colorMask(false,false,false,false);
      gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_INT,0);
      gl.colorMask(true,true,true,true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_INT,0);
      gl.disable(gl.BLEND);
      gl.disable(gl.SCISSOR_TEST);
    }
    for(const item of displayed){
      if(item.opacity<.01)continue;
      if(item!==displayed[0])gl.clear(gl.DEPTH_BUFFER_BIT);
      draw(item.view,item.travel,item.opacity,view,item!==displayed[0]);
    }
    last=view;
  }
  // Interpolate the same five mesh assemblies used by the story and the ribbon.
  // The board stays full size as its neighbours peel away, then fills the stage.
  render.boardView=(position,material,angle=0,tilt=0)=>{
    if(!last)return;
    const phone=last.key==='phone',keys=last.key==='keyboard';
    const spread=Math.min(position,1),zoom=Math.max(0,position-1);
    const view={...last,points:last.points.slice(),turns:last.turns.slice()};
    const mix=(a,b,f)=>a+(b-a)*f;
    const other=last.key==='other',buds=last.key==='earbuds',power=last.key==='power';
    const profile=other?last.variant:last.key;
    const target=buds?[-23,-16,-8]:profile==='cable'?[-21,-29,-14]:phone?[-56,-8,10]:keys?[-9,-56,-10]:[-55,-12,10];
    for(const [i,axis] of ['yaw','pitch','roll'].entries()){
      view[axis]=mix(mix(last[axis],target[i],spread),[0,-8,keys?-7:phone?78:-8][i],zoom);
    }
    view.yaw+=angle;view.pitch+=tilt;
    for(let i=0;i<5;i++){
      const k=i*4;
      const depth=profile==='cable'?[179,179,-64,28,28][i]:buds?[96,96,40,105,-120][i]:power?[222,126,110,-45,-226][i]:other?[204,104,50,-22,-217][i]:phone?[275,145,35,-122,-263][i]:keys?[236,128,26,-108,-260][i]:[218,100,0,-75,-190][i];
      const f=spread**(.84+i*.11);
      view.points[k+2]=mix(mix(last.points[k+2],depth,f),0,zoom);
      if(buds){
        view.points[k]+=([30,-30,0,-160,120][i])*spread*(1-zoom);
        view.points[k+1]+=([22,22,-40,-42,-44][i])*spread*(1-zoom);
      }
      if(i===3){
        if(profile==='cable'){
          view.points[k]-=7*zoom;
          view.points[k+2]+=63*zoom;
        }
        const center={cable:-210,earbuds:212,power:last.variant?192:-209,hub:69,controller:-23,adapter:58,card:41,dongle:110,flash:9};
        view.points[k+1]-=(center[profile]||0)*zoom;
      }
      view.points[k+3]=i===3?1:1-zoom;
      if(i!==3)view.points[k+2]+=zoom*(i<3?260:-260);
    }
    const boardScale={cable:8.1,controller:1.99,card:1.96,ssd:1.54,hub:1.72,flash:3.16,dongle:3.12,adapter:2.22,custom:1.52,earbuds:2.48,power:2.52};
    view.scale*=mix(mix(1,keys?.95:other?.81:.91,spread),boardScale[profile]||(keys?1.15:phone?1.36:2.12),zoom);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(highlight,position>=1.8?material:0);
    draw(view,0,1,last,false);
    gl.uniform1i(highlight,0);
  };
  render.sharpen=()=>{
    clearTimeout(stillTimer);
    renderSize(false);
    gl.viewport(0,0,canvas.width,canvas.height);
    render.orbit(0);
  };
  render.prepare=prepare;
  render.ready=(key,variant)=>variant?selectedMesh?.key===key&&selectedMesh.variant===variant:!!objects[key];
  render.currentPose=()=>last;
  render.orbit=(angle,origin,t=1,tilt=0)=>{
    if(!last)return;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const pose={...last};
    if(origin?.key===last.key){
      for(const axis of ['yaw','pitch','roll']){
        const delta=origin[axis]-last[axis];
        pose[axis]+=(delta-360*Math.round(delta/360))*(1-t);
      }
    }
    pose.yaw+=angle;pose.pitch+=tilt;pose.roll+=Math.sin(angle*Math.PI/180)*5;
    draw(pose,0,1,last,false);
  };
  // Reuse GPU buffers. Only camera changes require new geometry.
  let oldStyle = cameraStyles.standard;
  let oldScale = 1;
  let lastHome=true;
  render.update = info => {
    if(info.home && lastHome)return;
    lastHome=info.home;
    if (info.style !== oldStyle || info.lensScale !== oldScale) {
      mesh=makePhoneMesh(info.style,info.lensScale);
      gl.bindVertexArray(objects.phone.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,objects.phone.buffer);
      objects.phone.count=mesh.indices.length;
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
      oldStyle = info.style;
      oldScale = info.lensScale;
    }
    phoneAspect=info.aspect;
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,rearTexture(info));
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  return render;
}

const modelCanvas = byId("modelCanvas");
let fullSize=1024;
const positions = new Float32Array(20);
const angles = new Float32Array(10);
let renderModel;
function loadModel() {
  try {
    renderModel = createRenderer(modelCanvas);
  } catch(error) {
    console.warn("Using the CSS phone.",error.message);
    renderModel = null;
  }
  modelCanvas.hidden = !renderModel;
  document.querySelector(".handset").hidden = Boolean(renderModel);
}
loadModel();
modelCanvas.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  renderModel = null;
  modelCanvas.hidden = true;
  byId('turnDevice').hidden=byId('viewControls').hidden=true;
  endRotation();
  stopArrival?.();
  showFallback(kind.value);
  byId("gearPreview").hidden=kind.value==="phone";
  previewKey = "";
  updatePreview();
});
modelCanvas.addEventListener("webglcontextrestored", () => {
  loadModel();
  showFallback(kind.value);
  byId("gearPreview").hidden=kind.value==="phone"||!!renderModel;
  previewKey = "";
  updatePreview();
});
const story = document.querySelector(".story");
const stage = document.querySelector(".stage");
const camera = document.querySelector(".camera");
const handset = document.querySelector(".handset");
const waves = document.querySelector(".waves");
const ribbons=byId("ribbons");
const shadow = document.querySelector(".shadow");
const parts = document.querySelectorAll(".part");
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
const motionChoice=byId('motionChoice');
let playMotion=false;
const reduceMotion={get matches(){return systemMotion.matches&&!playMotion}};
// Apply the tab-only opt-in to nested mobile styles as well as JS.
const motionRules=new Map();
function syncMotion(){
  if(playMotion&&!motionRules.size){
    const collect=rules=>{
      for(const rule of rules){
        if(!(rule instanceof CSSMediaRule))continue;
        if(rule.media.mediaText.includes('prefers-reduced-motion'))motionRules.set(rule,rule.media.mediaText);
        collect(rule.cssRules);
      }
    };
    const sheet=byId('theme').sheet;
    if(sheet)collect(sheet.cssRules);
  }
  for(const [rule,original] of motionRules){
    rule.media.mediaText=playMotion?original.replace(/\(prefers-reduced-motion:\s*(no-preference|reduce)\)/g,
      (_,value)=>value==='reduce'?'(max-width: 0px)':'(min-width: 0px)'):original;
  }
  motionChoice.hidden=!systemMotion.matches;
  motionChoice.textContent=playMotion?'Reduce animations':'Play animations';
  motionChoice.setAttribute('aria-pressed',String(playMotion));
}
motionChoice.onclick=()=>{playMotion=!playMotion;syncMotion();refreshPhone()};
syncMotion();
const chapters = [...document.querySelectorAll(".chapter:not(#assembly)")];
const accessoryChapters=[chapters[0],byId("how"),byId("assembly"),byId("compare")];
let accessoryStops=[];
const captions = chapters.map(chapter => chapter.querySelector(".copy"));
const downArrow = document.querySelector(".down");
const layers = ["cover","coil","battery","board","chassis"].map(name => handset.querySelector("." + name));

// First turn the whole phone sideways. Then let the five layers move
// independently. The summary fans them out before they reassemble.
const poses = [
  { x:69, yaw:-25,  pitch:-8, roll:14,  size:.72 },
  { x:27, yaw:-193, pitch:14, roll:-84, size:.61 },
  { x:69, yaw:-360, pitch:0, roll:0, size:.67 },
  { x:69, yaw:-360, pitch:0, roll:0, size:.67 },
  { x:69, yaw:-360, pitch:0, roll:0, size:.67 },
  { x:69, yaw:-360, pitch:0, roll:0, size:.67 },
  { x:69, yaw:-360, pitch:0, roll:0, size:.67 },
  { x:69, yaw:-422, pitch:-10, roll:-7, size:.48 },
  { x:28, yaw:-340, pitch:6, roll:-12, size:.68 }
];
const closed = [20, 13, 5, -6, 0];
const exploded = [377, 197, 48, -119, -356];
const magnification = [1.01, 1.56, 1.37, 1.1, 1.01];
const wallpaper = document.querySelector(".wallpaper");
const reflection = document.querySelector(".reflection");

// A part waits in the phone on the right, moves toward the viewer, then
// joins the stack on the left. Only one part gets the full close-up.
function partPose(scene, i) {
  const active = scene - 2;
  if (scene < 2 || scene >= 7) {
    const depths = scene === 7 ? exploded : closed;
    return {x:0, z:depths[i], turn:0, tilt:0, size:1};
  }
  if (i === active) {
    return {x:0, z:135, turn:i === 4 ? -166 : -14, tilt:i % 2 ? -8 : 7, size:magnification[i]};
  }
  if (i < active) {
    return {x:-242 - (active-i-1)*24, z:-180 + i*42, turn:-64, tilt:-8, size:.45};
  }
  // Stack the waiting pieces just above the tray, in its tilted plane.
  const spacing = [0, 42, 30, 14, 0][i];
  return {x:270 - spacing*.61, z:-130 + spacing*.79, turn:-38, tilt:8, size:.48};
}

// Giving the outgoing part a head start keeps the next one visible.
function moveLayers(index, t) {
  layers.forEach((layer, i) => {
    const a = partPose(index, i);
    const b = partPose(index + 1, i);
    let progress = t;
    if (index >= 2 && index < 6) {
      if (i === index - 2) progress = 1 - (1 - t) ** 2;
      if (i === index - 1) progress = t * t;
    }
    const blend = key => a[key] + (b[key] - a[key]) * progress;
    if (renderModel) {
      // The board wraps around the cell until the battery lifts out.
      const packed = i === 2 ? 1 - Math.min(1,Math.max(0,index + progress - 3),8-index-t) : 0;
      const shift = packed * blend('size');
      positions.set([blend('x') - shift*22, shift*38, blend('z') - shift*18, blend('size')],i*4);
      angles.set([blend('turn'),blend('tilt')],i*2);
      return;
    }
    layer.style.transform = 'translate3d(' + blend('x') + 'px,0,' + blend('z') +
      'px) rotateZ(' + blend('tilt') + 'deg) rotateY(' + blend('turn') +
      'deg) scale3d(' + blend('size') + ',' + blend('size') + ',' + blend('size') + ')';
  });
}

// The parts share one scroll position for wheel, touch, keyboard and arrows.
const scenes = document.querySelector(".scenes");
const controls = document.querySelector(".part-controls");
const firstPart = chapters.indexOf(byId("cover"));
const lastPart = chapters.indexOf(byId("display"));
const count = byId("partCount");
let visiblePart = -1;
const partNames = chapters.map(section => section.querySelector("h1,h2").innerText.replace(/\n/g," "));

function slideParts(step, scroll, target) {
  const position = Math.max(firstPart, Math.min(lastPart, step));
  const strength = Math.max(0, 1 - Math.abs(step - position));
  scenes.style.opacity = strength;
  scenes.style.transform = "translate3d(" + (firstPart - position) * 100 + "%,0,0)";
  const active = Math.round(position);
  controls.hidden = strength < .8;
  if (active !== visiblePart) {
    visiblePart = active;
    count.textContent = (active - firstPart + 1) + " / " + (lastPart - firstPart + 1);
    count.setAttribute("aria-label", partNames[active]);
  }

  // Hold the captions at the same height while they move sideways.
  const pinned = Math.max(stops[firstPart], Math.min(stops[lastPart], scroll));
  for (let i = firstPart; i <= lastPart; i++) {
    const copy = captions[i];
    const distance = i - position;
    const fade = Math.max(0, Math.min(1, (0.5 - Math.abs(distance)) * 3.5));
    const x = distance * width * (distance < 0 ? .38 : .87);
    const y = pinned - stops[i] + target - scroll;
    copy.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    copy.style.opacity = fade * strength;
    copy.style.pointerEvents = fade * strength < .2 ? "none" : "auto";
  }
}

function goToPart(direction) {
  clearTimeout(wheelTimer);
  wheelTimer = null;
  const chapter = chapters[visiblePart + direction];
  chapter.scrollIntoView({behavior:reduceMotion.matches ? "instant" : "smooth"});
  if (!chapter.classList.contains("inside") || chapter.id === "breakdown") {
    chapter.querySelector("h2").focus({preventScroll:true});
  }
}
byId("previousPart").onclick = () => goToPart(-1);
byId("nextPart").onclick = () => goToPart(1);
document.addEventListener("keydown", event => {
  if (controls.hidden || byId("home").hidden || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    goToPart(event.key === "ArrowLeft" ? -1 : 1);
  }
});

// A sideways wheel or trackpad gesture advances the same track. Leave
// vertical scrolling and browser zoom alone.
let wheelTimer;
let wheelStart;
story.addEventListener("wheel", event => {
  if (controls.hidden || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
    clearTimeout(wheelTimer);
    wheelTimer = null;
    return;
  }
  if (!wheelTimer) wheelStart = visiblePart;
  event.preventDefault();
  const pixels = event.deltaX * (event.deltaMode === 1 ? 16 : 1);
  window.scrollBy({top:pixels * height / Math.min(720,width), behavior:"instant"});
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => {
    wheelTimer = null;
    if (controls.hidden || byId("home").hidden) return;
    const position = window.scrollY - storyTop;
    const shift = position - stops[wheelStart];
    let nearest = stops.reduce((a,b) => Math.abs(a-position) < Math.abs(b-position) ? a : b);
    // A short deliberate swipe should still reach the next part.
    if (nearest === stops[wheelStart] && Math.abs(shift) > height * .12) {
      nearest = stops[wheelStart + Math.sign(shift)];
    }
    window.scrollTo({top:storyTop + nearest,behavior:"instant"});
  }, 150);
}, {passive:false});

let startTouch;
story.addEventListener("touchstart", event => {
  startTouch = !controls.hidden && event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
story.addEventListener("touchend", event => {
  if (!startTouch || controls.hidden) return;
  const dx = event.changedTouches[0].clientX - startTouch.clientX;
  const dy = event.changedTouches[0].clientY - startTouch.clientY;
  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.5) goToPart(dx < 0 ? 1 : -1);
  startTouch = null;
}, {passive:true});

// Measure the layout only when it changes, before writing any styles.
let width, height, stops, storyTop;
function measureStory() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  stops = chapters.map(chapter => chapter.offsetTop);
  accessoryStops=accessoryChapters.map(section=>section.offsetTop);
  if(kind.value!=="phone")stops=accessoryStops;
  storyTop = story.getBoundingClientRect().top + window.scrollY;
  const resolution = Math.round(Math.min(2160,Math.max(640,Math.min(width*.78,height*1.15)*Math.max(1.8,devicePixelRatio))));
  fullSize=resolution;
}

// Keep turning across chapter boundaries. These are the speeds at each
// chapter, in degrees per chapter. Zero marks a stop or direction change.
const turnRates = [0, -165, 0, 0, 0, 0, 0, 0, 0];
function positionPhone(scroll, target) {
  const small = width < 800 && !(width >= 560 && height <= 520);
  let index = 0;
  while (index < chapters.length - 2 && scroll >= stops[index + 1]) index++;
  const start = stops[index];
  const distance = stops[index + 1] - start;
  const fraction = Math.min(1, Math.max(0, (scroll - start) / distance));
  const from = poses[index];
  const to = poses[index + 1];
  // Smooth acceleration and braking at each stop.
  const t = reduceMotion.matches ? Math.round(fraction) : fraction * fraction * (3 - 2 * fraction);
  const mix = (a,b) => a + (b - a) * t;
  const step = index + t;
  downArrow.style.opacity = Math.max(0,1 - step * 5);
  downArrow.style.pointerEvents = step >= .2 ? "none" : "auto";
  // Blend the start and end speeds into the turn (cubic interpolation).
  const u = reduceMotion.matches ? t : fraction;
  const yaw = hoverX * 13 + mix(from.yaw, to.yaw) + u * (1 - u) *
    ((1 - u) * turnRates[index] - u * turnRates[index + 1]);
  const pitch = mix(from.pitch, to.pitch) - hoverY * 10;
  const roll = mix(from.roll, to.roll) + hoverX*2;
  const size = mix(from.size, to.size);
  const horizontal = mix(from.x,to.x);
  const open = Math.min(1, Math.max(0, step - 1), poses.length - 1 - step);
  const closeUp = Math.min(open, Math.max(0, 7 - step));
  const x = small ? 50 + (horizontal - 50) * (.28 - .24 * open) : horizontal;
  const side = Math.max(0, 1 - Math.abs(step - 1));
  const y = small ? (height <= 750 ? 80 : 77) - open * 10 - side * 4 : 52;
  const mobileHeight = height * ((height <= 750 ? .34 : .39) + open * .1);
  const scale = small ? Math.min(mobileHeight, width * (.77 + open * .13 - closeUp * .09)) : Math.min(height * .72, width * .49);
  // Moving the painted model avoids recalculating its layout on every frame.
  const center = width * x / 100 + hoverX * 15;
  // On short screens keep the full part in view below its caption.
  const available = small ? Math.min(window.innerHeight, height) : height;
  const top = hoverY * 11 + height * y / 100 - (height - available) * .87 * Math.min(step,1) - (small ? 15 * closeUp : 0);
  const fit = (1 - (1 - available / height) * open) * (1 - (small ? .07 * closeUp : 0));
  camera.style.transform = "translate3d(" + center + "px," + top +
    "px,0) translate(-50%,-50%) scale(" + scale * size * fit / 432 + ")";
  if (!renderModel) handset.style.transform = "rotateZ(" + roll + "deg) rotateX(" + pitch + "deg) rotateY(" + yaw + "deg)";

  moveLayers(index,t);
  if (renderModel) renderModel(yaw,pitch,roll,center,top,scale*size*fit/432);
  slideParts(step,scroll,target);
  // Keep the clock upright when the display turns to landscape.
  wallpaper.classList.toggle("landscape", step < 1.55);
  const highlight = Math.sin(yaw * Math.PI / 180) * 85 + Math.sin(step * 3.14) * 32;
  reflection.style.transform = "translateX(" + highlight + "%)";
  // On a phone, let each caption fade out above the model. Otherwise
  // the next block of text would slide across the spinning hardware.
  if (small && !reduceMotion.matches) {
    captions.forEach((copy,i) => {
      if (i >= firstPart && i <= lastPart) return;
      const offset = scroll - stops[i];
      const fade = Math.min(1, Math.max(0, (Math.abs(offset) / height - .17) / .3));
      const lift = Math.max(-height * .47, Math.min(height * .47, offset));
      copy.style.transform = "translateY(" + (lift * .83 + target - scroll) + "px)";
      copy.style.opacity = 1 - fade;
      copy.style.pointerEvents = fade > .9 ? "none" : "auto";
    });
  } else {
    for (const [i,copy] of captions.entries()) {
      if (i >= firstPart && i <= lastPart) continue;
      // Keep the text beside its phone pose even during quick wheel strokes.
      copy.style.opacity = "";
      copy.style.pointerEvents = "";
      copy.style.transform = target === scroll ? "" : "translateY(" + (target - scroll) + "px)";
    }
  }
  const floor = small ? 95 - open * 9 - side * 8 : 87 - open * 7 - side * 12;
  shadow.style.transform = "translate3d(" + center + "px," + (height * floor / 100 - (height - available) * Math.min(step,1)) + "px,0) translateX(-50%)";
  waves.style.rotate = step * 15 + "deg";
  waves.style.scale = 1 + Math.min(1,step) * .45;
  waves.style.opacity = 1 - Math.min(1,step) * .65;
  for (const part of parts) {
    part.style.rotate = step * 130 + "deg";
    part.style.opacity = Math.max(0,1 - step * 3);
  }
}

// A wheel event can move the page 100 pixels at once. Let the phone follow
// that target over several frames while the browser handles normal scrolling.
// Pointer movement layers a gentle tilt on top of the scroll pose.
// Ease back to the resting pose on exit. Touch scrolling stays native.
let pointerX=0, pointerY=0, hoverX=0, hoverY=0;
function releasePhone() {
  pointerX=pointerY=0;
  schedulePhone();
}
function followPointer(event) {
  if (event.pointerType !== "mouse" || inspection.drag || reduceMotion.matches) return;
  const box = (!renderModel&&kind.value!=="phone"?byId(preview.contains(camera)?"gearPreview":"gear"):camera).getBoundingClientRect();
  pointerX = Math.tanh((event.clientX-box.left-box.width/2) / Math.max(165,box.width));
  pointerY = Math.tanh((event.clientY-box.top-box.height/2) / Math.max(220,box.height*.6));
  schedulePhone();
}
const preview = byId("preview");
const previewStage = preview.querySelector(".preview-stage");

// Reuse the live preview and its graphics context at a larger size.
const inspector=byId("inspector");
const inspectButton=byId("inspectButton");
const inspection={yaw:0,pitch:0,zoom:1,drag:null};
function resetInspection(){
  Object.assign(inspection,{yaw:0,pitch:0,zoom:1,drag:null});
  schedulePhone();
}
function adjustView(dx,dy,zoom=0){
  const clamp=(n,max)=>Math.max(-max,Math.min(max,n));
  inspection.yaw=!renderModel||kind.value==="phone"?clamp(inspection.yaw+dx,62):(inspection.yaw+dx)%360;
  inspection.pitch=clamp(inspection.pitch+dy,38);
  inspection.zoom=Math.max(.75,Math.min(1.7,inspection.zoom+zoom));
  schedulePhone();
}
inspectButton.onclick=()=>{
  byId("inspectName").textContent=deviceIdentity().title||categories[kind.value].name;
  pointerX=pointerY=hoverX=hoverY=0;
  resetInspection();
  inspector.append(previewStage);
  inspector.showModal();
  refreshPhone();
};
function leaveInspection(){
  preview.append(previewStage);
  if(inspector.open)inspector.close();
  resetInspection();
  refreshPhone();
}
inspector.onclose=()=>{if(!inspector.open && inspector.contains(previewStage))leaveInspection()};
byId("closeInspection").onclick=leaveInspection;
byId("resetView").onclick=resetInspection;
byId("zoomIn").onclick=()=>adjustView(0,0,.2);
byId("zoomOut").onclick=()=>adjustView(0,0,-.2);
inspector.onkeydown=e=>{
  const shifts={ArrowLeft:[-9,0],ArrowRight:[9,0],ArrowUp:[0,-8],ArrowDown:[0,8]};
  if(renderModel && Object.hasOwn(shifts,e.key)){
    e.preventDefault();
    adjustView(...shifts[e.key]);
  }
};
previewStage.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  if(!inspector.open)stopArrival?.();
  previewStage.setPointerCapture(e.pointerId);
  inspection.drag=[e.clientX,e.clientY];
};
previewStage.onpointermove=e=>{
  if(!inspection.drag||!previewStage.hasPointerCapture(e.pointerId))return;
  const [x,y]=inspection.drag;
  adjustView((e.clientX-x)*.45,(y-e.clientY)*.36);
  inspection.drag=[e.clientX,e.clientY];
};
previewStage.onlostpointercapture=()=>{inspection.drag=null};

for (const area of [story,preview]) {
  area.addEventListener("pointermove",followPointer);
  area.addEventListener("pointerleave",releasePhone);
}

// Read the final dropdown values after the brand has rebuilt the model list.
function updatePreview() {
  const editing = !byId("details").hidden;
  const identity = editing ? deviceIdentity() : {make:"",shortName:"",title:""};
  const selected = kind.value==="phone" && editing && model.value !== "Other" ? modelStyles[model.value] : null;
  const [layout,lensScale,aspect] = selected || [editing && defaultStyle[brand.value] || "standard",1,1];
  const condition = editing ? byId("condition").value : "";
  updateFinishes(selected ? model.value : "");
  const finish = applyFinish();
  const logo = !editing || !Object.hasOwn(phones,brand.value) ? "" :
    model.value.startsWith("Redmi") ? "Redmi" : brand.value;
  const info = {...identity,home:!editing,logo,finish,style:cameraStyles[layout],lensScale,aspect,damaged:condition==="Damaged"};
  const variant=editing?previewVariant(kind.value,brand.value,model.value,techType.value):"";
  if(editing&&variant&&!previewReady(kind.value,variant)){
    if(pendingModel?.variant===null)return;
    if(failedPreview?.key===kind.value&&failedPreview.variant===variant)return;
    if(pendingModel?.key!==kind.value||pendingModel.variant!==variant)requestModel(kind.value,variant,()=>{
      updatePreview();
      startDetailTurn();
    });
    return;
  }
  if(pendingModel?.variant||failedPreview?.variant)clearPending();
  if(editing&&variant&&renderModel)renderModel.prepare(kind.value,variant);
  preview.dataset.variant=variant;
  preview.dataset.kind=kind.value;
  inspectButton.hidden=false;
  if(editing && kind.value!=="phone"){
    byId("notes").placeholder=kind.value==="other"?"e.g. Bent connector or missing cable":"Describe any faults or missing parts";
  }else byId("notes").placeholder="e.g. Cracked screen or loose charging port";
  const key = JSON.stringify([kind.value,variant,editing,logo,finish,layout,lensScale,aspect,info.make,info.shortName,condition]);
  if (key === previewKey) return;
  previewKey = key;
  const label = byId("previewName");
  label.textContent = info.title || categories[kind.value].name;
  const sample=variant && kind.value!=="other" && !model.value;
  const generic=editing && (techType.value==="custom" || (kind.value!=="phone" && model.value==="Other"));
  if(variant && ["Apple","Xiaomi"].includes(logo)){
    const [w,h,path]=phoneLogos[logo];
    const mark=document.createElementNS("http://www.w3.org/2000/svg","svg");
    mark.setAttribute("viewBox","0 0 "+w+" "+h);
    mark.setAttribute("aria-hidden","true");
    const shape=document.createElementNS(mark.namespaceURI,"path");
    shape.setAttribute("d",path);
    mark.append(shape);
    label.prepend(mark);
  }
  if (condition || finish || sample || generic) {
    const state = document.createElement("span");
    state.textContent = [generic?"Generic illustration":"",sample?"Example · "+Object.keys(categories[kind.value].models[brand.value])[0]:"",finish,condition].filter(Boolean).join(" · ");
    label.append(state);
  }
  if(kind.value!=="phone"){schedulePhone();return;}
  if (renderModel) renderModel.update(info);
  else updateFallback(info,editing);
  schedulePhone();
}

// The non-WebGL view uses a flat rear print on the existing 3D shell.
function updateFallback(info,editing) {
  const cover = handset.querySelector(".cover");
  cover.classList.toggle("custom-rear",editing);
  if (!editing) return;
  const sheet = rearTexture({...info,fallback:true});
  const p = sheet.getContext("2d");
  p.translate(256,512);
  p.scale(512/295,1024/595);
  if (info.style.plate) {
    const [x,y,w,h,r] = info.style.plate;
    p.fillStyle = info.style.dark ? "#333" : preview.style.getPropertyValue("--paint") || "#bbb";
    p.beginPath();
    p.roundRect(x-w/2,y-h/2,w,h,r);
    p.fill();
  }
  for(const [x,y,r] of info.style.lenses) {
    const size = r * info.lensScale;
    p.drawImage(surfaceMaps[".optics"],x-size,y-size,size*2,size*2);
  }
  if (info.style.port) circle(p,...info.style.port,"#121212");
  circle(p,...info.style.flash,11,"#555");
  circle(p,...info.style.flash,9,"#fff4da");
  phonePrint=sheet;
  try{cover.style.setProperty("--rear","url("+sheet.toDataURL()+")")}
  catch{cover.style.removeProperty("--rear")}
}

let previewKey = "";
device.addEventListener("change",event=>{
  if([kind,brand,model,techType].includes(event.target))resetInspection();
  updatePreview();
  if(!pendingModel&&[kind,brand,model,techType].includes(event.target))startDetailTurn();
});
device.addEventListener("input",event=>{
  if (["customBrand","customModel","techName"].includes(event.target.id)) updatePreview();
});

// Move the original canvas between views to keep its WebGL context and finish.
function placePhone() {
  if(!byId("result").hidden||!byId("next").hidden)return;
  if(inspector.open)leaveInspection();
  resetInspection();
  const inForm = !byId("details").hidden;
  if (inForm) {
    previewStage.append(camera);

  } else if (camera.parentElement !== stage) {
    stage.insertBefore(camera,parts[0]);

  }
  pointerX=pointerY=hoverX=hoverY=0;
  updatePreview();
  refreshPhone();
}

function positionGear(scroll,target,inForm=false){
  const key=kind.value,scene=gearScenes[key];
  const small=width<800 && !(width>=560 && height<=520);
  let i=0;
  while(i<2 && scroll>=accessoryStops[i+1]) i++;
  const fraction=inForm?0:Math.min(1,Math.max(0,(scroll-accessoryStops[i])/(accessoryStops[i+1]-accessoryStops[i])));
  if(inForm)i=0;
  const t=reduceMotion.matches?Math.round(fraction):fraction*fraction*(3-2*fraction);
  const step=i+t,open=Math.max(0,1-Math.abs(step-2));
  let [yaw,pitch,roll,size]=scene.poses[i].map((a,j)=>a+(scene.poses[i+1][j]-a)*t);
  const variant=inForm?preview.dataset.variant:"";
  if(inForm)[yaw,pitch,roll,size]=formPose(key,variant);
  if(inForm)yaw+=detailTurn()*28;
  const inspect=inForm && inspector.open;
  if(inForm){
    yaw+=inspection.yaw;
    pitch+=inspection.pitch;
    size*=inspection.zoom;
  }
  const w=inForm?previewStage.clientWidth:width,h=inForm?previewStage.clientHeight:height;
  if(!w||!h)return;
  // The alternating left/right poses leave the copy clear at each stop.
  const side=(1+Math.cos(step*Math.PI))*.5;
  const x=(inForm||small) ? .5 : .26+.464*side;
  const y=inForm ? .52 : small ? (height<=750 ? .788 : .737)-.028*Math.min(step,1) : .52;
  const span=inspect?Math.min(w*.86,h*(key==="keyboard"?1.32:.93)):inForm?Math.min(w*.86,h*.88):small?Math.min(w*.73,h*.36):Math.min(w*.455,h*.71);
  const scale=span*size/432;
  const cx=w*x+hoverX*12,cy=h*y+hoverY*10;
  camera.style.transform='translate3d('+cx+'px,'+cy+'px,0) translate(-50%,-50%) scale('+scale+')';
  for(let j=0;j<5;j++){
    const [dx,dy,dz]=scene.offsets[j]||[0,0,0];
    const amount=open+Math.sin(open*Math.PI)*(.08-j*.04);
    positions.set([dx*amount,dy*amount,dz*amount,1],j*4);
    angles.set([key==='earbuds'&&j<2?(j?18:-18)*open:0,0],j*2);
  }
  if(renderModel){
    if(inForm){
      const resolution=detailResolution(scale);
      fullSize=resolution;
    }
    renderModel(yaw+hoverX*18,pitch-hoverY*15,roll+hoverX*4,cx,cy,scale);
  }else{
    const art=byId(inForm?'gearPreview':'gear');
    if(art.dataset.key!==key+variant){
      const old=art.lastElementChild;
      if(inForm){
        const cached=homeImages.get(variant?meshId(key,variant):key);
        if(cached){
          const copy=cached.cloneNode();
          copy.getContext('2d').drawImage(cached,0,0);
          art.append(copy);
        }else art.append(flatPreview(key,variant,yaw,pitch,roll));
      }else art.append(homePreview(key));
      art.dataset.key=key+variant;
      if(inForm&&!reduceMotion.matches)art.lastElementChild.animate([
        {opacity:.15,transform:'perspective(900px) translateX(18%) rotateY(-35deg) scale(.88)'},
        {opacity:1,transform:'perspective(900px) translateX(0) rotateY(0) scale(1)'}
      ],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
      if(old){
        for(const extra of [...art.children].slice(0,-2))extra.remove();
        if(!inForm || reduceMotion.matches)old.remove();
        else old.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(-42%) rotate(-13deg)'}],
          {duration:310,easing:'ease-in',fill:'forwards'}).onfinish=()=>old.remove();
      }
    }
    art.style.left=cx+'px';
    art.style.top=cy+'px';
    art.style.width=inspect?"min(87%,67svh)":"";
    art.style.scale=inspect&&!variant?String(inspection.zoom):"";
    art.style.transform=variant?'translate(-50%,-50%) perspective(900px) rotateY('+(inspection.yaw+hoverX*18)+'deg) rotateX('+(inspection.pitch-hoverY*15)+'deg) scale('+inspection.zoom+')':'translate(-50%,-50%) perspective(900px) rotateY('+(yaw*.55+hoverX*13)+'deg) rotateX('+(pitch*.42-hoverY*11)+'deg) rotateZ('+(roll-scene.poses[0][2])+'deg)';
  }
  if(inForm)return;
  shadow.style.transform='translate3d('+cx+'px,'+h*(small ? .942 : .88)+'px,0) translate(-50%,-50%) scale('+(.83-open*.22)+')';
  waves.style.rotate=step*24+'deg';
  waves.style.scale=1+Math.min(step,1)*.55;
  waves.style.opacity=1-Math.min(step,1)*.62;
  downArrow.style.opacity=Math.max(0,1-step*5);
  downArrow.style.pointerEvents=step>.2?'none':'auto';
  accessoryChapters.forEach((chapter,j)=>{
    const copy=chapter.querySelector('.copy');
    const offset=scroll-accessoryStops[j];
    const fade=reduceMotion.matches?0:Math.min(1,Math.max(0,(Math.abs(offset)/h-.19)/.31));
    copy.style.opacity=1-fade;
    copy.style.pointerEvents=fade>.95?'none':'auto';
    copy.style.transform='translateY('+(target-scroll+(small&&!reduceMotion.matches?offset*.65:0))+'px)';
  });
}

// Keep enough pixels for the larger comparison view even on compact forms.
function detailResolution(scale){
  return Math.max(1024,Math.min(2160,Math.round(scale*930*Math.max(2.25,devicePixelRatio))));
}
function drawPreview() {
  const w = previewStage.clientWidth;
  const h = previewStage.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(w / 595,h / 755)*(inspector.open?inspection.zoom:1);
  const resolution = detailResolution(scale);
  fullSize=resolution;
  const yaw = -26 + detailTurn()*28 + hoverX*15 + inspection.yaw;
  const pitch = -8 - hoverY*12 + inspection.pitch;
  const roll = 13 + hoverX*3;
  camera.style.transform = "translate3d(" + (w*.5+hoverX*9) + "px," + (h*.48+hoverY*6) +
    "px,0) translate(-50%,-50%) scale(" + scale + ")";
  moveLayers(0,0);
  if (renderModel) renderModel(yaw,pitch,roll,w*.5+hoverX*9,h*.48+hoverY*6,scale);
  else handset.style.transform = "rotateZ(" + roll + "deg) rotateX(" + pitch + "deg) rotateY(" + yaw + "deg)";
}

window.addEventListener("blur",releasePhone);
let current = 0;
let velocity = 0;
let lastTime = 0;
let frame = 0;
let previewSpread=0;
let needsMeasure = true;

function animatePhone(time) {
  frame = 0;
  advanceChange(time);
  const inForm = !byId("details").hidden;
  if (!inForm && byId("home").hidden) {
    needsMeasure = true;
    return;
  }
  if (inForm) {
    const follow = lastTime ? 1-Math.exp(-Math.max(0,time-lastTime)/88) : .17;
    if (reduceMotion.matches) pointerX=pointerY=hoverX=hoverY=0;
    hoverX += (pointerX-hoverX)*follow;
    hoverY += (pointerY-hoverY)*follow;
    if(kind.value==="phone") drawPreview();
    else positionGear(0,0,true);
    // Peel the preview open only after its incoming ribbon has landed.
    const intent=byId('boardIntent');
    const opening=!intent.hidden&&intent.getAttribute('aria-pressed')==='true'&&supportsBoard(kind.value);
    if(renderModel&&!inspector.open&&!stopArrival){
      const step=reduceMotion.matches?1:Math.min(48,lastTime?Math.max(0,time-lastTime):16)/950;
      previewSpread=Math.max(0,Math.min(1,previewSpread+(opening?step:-step)));
      if(previewSpread>0)renderModel.boardView(ease(previewSpread),0,(hoverX*15+inspection.yaw)*ease(previewSpread),(inspection.pitch-hoverY*12)*ease(previewSpread));
      if(previewSpread!==(opening?1:0))schedulePhone();
    }
    lastTime = time;
    if (frame||Math.abs(hoverX-pointerX)+Math.abs(hoverY-pointerY) > .001) schedulePhone();
    else lastTime = 0;
    return;
  }
  if (needsMeasure) measureStory();
  const actual = window.scrollY - storyTop;
  const target = Math.max(0, Math.min(stops[stops.length - 1], actual));
  if (needsMeasure || reduceMotion.matches) {
    current = target;
    velocity = 0;
    needsMeasure = false;
  } else {
    // A critically damped spring slows down at the target without bouncing.
    // Use elapsed milliseconds so 60 Hz and 120 Hz displays feel alike.
    const dt = lastTime ? Math.min(34, Math.max(0, time - lastTime)) : 1000 / 60;
    const speed = 1 / 68;
    const decay = Math.exp(-speed * dt);
    const gap = current - target;
    const change = velocity + speed * gap;
    current = target + (gap + change * dt) * decay;
    velocity = (velocity - change * speed * dt) * decay;
  }
  const follow = lastTime ? 1-Math.exp(-Math.max(0,time-lastTime)/88) : .17;
  if (reduceMotion.matches || actual > stops[stops.length-1]+height) {
    pointerX=pointerY=hoverX=hoverY=0;
  }
  hoverX += (pointerX-hoverX)*follow;
  hoverY += (pointerY-hoverY)*follow;
  const atRest = Math.abs(hoverX-pointerX)+Math.abs(hoverY-pointerY) < .001;
  if (atRest) { hoverX=pointerX; hoverY=pointerY; }
  const settled = atRest && Math.abs(current - target) < .08 && Math.abs(velocity) < .002;
  if (settled) {
    current = target;
    velocity = 0;
  }
  if(!renderModel && change && !change.swapped)return;
  if(kind.value==="phone")positionPhone(current,target);
  else positionGear(current,target);
  lastTime = settled ? 0 : time;
  if (!settled) schedulePhone();
}

function schedulePhone() {
  if (!frame) frame = requestAnimationFrame(animatePhone);
}
function refreshPhone() {
  needsMeasure = true;
  schedulePhone();
}
// Keyboard users can tab directly to any chapter's controls.
story.addEventListener("focusin", event => {
  const chapter = event.target.closest(".chapter");
  if (chapter && event.target.matches("a:focus-visible,button:focus-visible")) {
    chapter.scrollIntoView({behavior:"instant"});
  }
});
window.addEventListener("scroll", ()=>{
  if(change && window.scrollY>stage.clientHeight*.32)finishChange();
  schedulePhone();
}, {passive:true});
new ResizeObserver(refreshPhone).observe(story);


new ResizeObserver(schedulePhone).observe(previewStage);
systemMotion.addEventListener('change',()=>{playMotion=false;syncMotion();refreshPhone()});
// Keep one source of truth for the form, homepage and pricing request.
// Ease each newly selected model into the preview using its real camera pose.
let detailMotion=null;
function startDetailTurn(){
  if(reduceMotion.matches||!renderModel||inspector.open||byId('details').hidden)return;
  detailMotion=performance.now();
  schedulePhone();
}
function detailTurn(){
  if(detailMotion===null)return 0;
  const t=Math.min(1,(performance.now()-detailMotion)/525);
  if(t>=1||inspector.open||reduceMotion.matches){
    detailMotion=null;
    return 0;
  }
  schedulePhone();
  return Math.pow(1-t,3)*Math.cos(t*Math.PI*1.6);
}

const ageField=byId('age'),ageTrack=byId('ageTrack'),conditionField=byId('condition'),noteField=byId('notes');
function commitDetail(field,value){
  field.value=value;
  if(field!==kind)field.dispatchEvent(new Event('input',{bubbles:true}));
  field.dispatchEvent(new Event('change',{bubbles:true}));
}
function addOptions(group,field,options){
  for(const [value,name,shape] of options){
    const button=document.createElement('button');
    button.type='button';button.value=value;
    button.innerHTML='<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">'+shape+'</svg>'+name;
    if(field===kind)anticipate(button,value);
    button.onclick=()=>{
      if(field===kind)return chooseKind(value);
      if(field.value===value)return;
      commitDetail(field,value);
    };
    group.append(button);
  }
}
addOptions(byId('deviceTypes'),kind,Object.keys(categories).map(k=>[k,categories[k].name,icons[k]]));
addOptions(byId('conditionOptions'),conditionField,[
  ['Working','Working','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'],
  ['Damaged','Damaged','<path d="M11 3H5v18h14V3h-3l-5 7 4 2-4 5"/>'],
  ['Battery risk','Battery risk','<path d="M12 3 2 21h20ZM12 10v4m0 3v.2"/>']
]);
const quickFaults={
  phone:['Cracked screen','Scratches','Loose port'],
  keyboard:['Sticky keys','Missing keycap','Loose cable'],
  mouse:['Sticky button','Broken wheel','Missing receiver'],
  earbuds:['Muffled audio','Missing earbud','Case scratches'],
  power:['Scratches','Loose port','Won’t charge'],
  cable:['Loose connector','Broken cable'],adapter:['Broken pin','Scratches'],
  controller:['Sticky buttons','Stick drift'],hub:['Loose port','Missing cable'],
  other:['Scratches','Not working']
};
function faultList(){
  return noteField.value.split(',').map(x=>x.trim()).filter(Boolean);
}
function syncDetails(){
  const other=kind.value==='other';
  for(const [group,field] of [['deviceTypes',kind],['conditionOptions',conditionField]]){
    for(const btn of byId(group).children)btn.setAttribute('aria-pressed',btn.value===field.value);
  }
  const checks=other?[Boolean(techType.value && (techName.disabled||techName.value.trim()))]:
    [[brand,'customBrand'],[model,'customModel']].map(([select,id])=>Boolean(select.value && (select.value!=='Other'||byId(id).value.trim())));
  checks.push(Boolean(ageField.value&&ageField.validity.valid),Boolean(conditionField.value));
  const ready=checks.filter(Boolean).length;
  const status=byId('filledDetails');
  const message=ready===checks.length?'Details complete':ready+' of '+checks.length+' details';
  if(status.firstChild.textContent!==message)status.firstChild.textContent=message;
  status.lastChild.style.setProperty('--done',ready/checks.length*100+'%');
  ageTrack.value=ageField.value||'0';
  ageTrack.style.setProperty('--age',ageTrack.valueAsNumber/15*100+'%');
  ageTrack.setAttribute('aria-valuetext',ageTrack.value+' years');
  const risk=hazard(readDevice());
  byId('warning').hidden=!risk;
  byId('warning').textContent=risk?safety:'';
  const tips={phone:'Check the screen, cameras and charging port.',keyboard:'Try every key and check the connection.',mouse:'Check the buttons, scroll wheel and tracking.',earbuds:'Check both buds and the charging case.',power:'Check the case and label. Leave damaged packs unplugged.'};
  const fault=assessNotes(noteField.value);
  byId('conditionHint').textContent=risk?'':fault.label|| (conditionField.value==='Damaged'?'Select or describe the damage.':
    conditionField.value==='Working'?tips[kind.value]||'Include any known faults below.':'Swollen, hot or leaking? Select Battery risk.');
  const intent=byId('boardIntent');
  intent.hidden=risk;
  byId('faultDetails').querySelector('summary').textContent=noteField.value.trim()?'Damage notes · Added':'Damage notes';
  if(!byId('details').hidden)schedulePhone();
  const action=byId('submitDevice');
  if(!action.disabled)action.firstChild.textContent=risk?'View safety guidance':!intent.hidden&&intent.getAttribute('aria-pressed')==='true'?'Explore parts & metals':'Compare values';
  const group=byId('quickNotes');
  const key=other?techType.value||'other':kind.value;
  if(group.dataset.key!==key){
    group.dataset.key=key;
    group.replaceChildren();
    for(const fault of quickFaults[key]||quickFaults.other){
      const btn=document.createElement('button');
      btn.type='button';btn.textContent=fault;
      btn.onclick=()=>{
        const list=faultList();
        const matches=x=>x.toLowerCase()===fault.toLowerCase();
        const text=list.some(matches)?list.filter(x=>!matches(x)).join(', '):[...list,fault].join(', ');
        if(text.length<=noteField.maxLength)commitDetail(noteField,text);
      };
      group.append(btn);
    }
  }
  const list=faultList();
  for(const btn of group.children){
    const selected=list.some(x=>x.toLowerCase()===btn.textContent.toLowerCase());
    btn.setAttribute('aria-pressed',selected);
    btn.disabled=!selected&&noteField.value.length+btn.textContent.length+2>noteField.maxLength;
  }
}
ageTrack.oninput=()=>commitDetail(ageField,ageTrack.value);
ageTrack.onclick=()=>{if(!ageField.value)commitDetail(ageField,ageTrack.value)};
ageTrack.onkeydown=event=>{
  if(!ageField.value && ['Home','ArrowDown','ArrowLeft'].includes(event.key))commitDetail(ageField,'0');
};
conditionField.addEventListener('change',()=>{
  byId('faultDetails').open=conditionField.value==='Damaged'||Boolean(noteField.value.trim());
});
device.addEventListener('change',syncDetails);
device.addEventListener('input',syncDetails);

kind.value="phone";
selectKind();
navigate();
// Only the procedural phone is needed for the first frame. Prepare the
// other home meshes one at a time between interactions, never during a swap.
function idleFrame(){
  return new Promise(resolve=>{
    if(window.requestIdleCallback)requestIdleCallback(resolve);
    else setTimeout(resolve,80);
  });
}
function canWarm(){
  return !navigator.connection?.saveData&&location.protocol!=='file:'&&!document.hidden;
}
function warmVariants(key){
  if(!canWarm()||key==='phone')return;
  const variants=key==='other'?Object.keys(techTypes):Object.values(profiles[key]);
  for(const variant of variants){
    loadParts(key,variant,'low').then(()=>{
      if(kind.value===key&&!previewReady(key,variant))queueMesh(key,variant,false,!renderModel);
    }).catch(()=>{});
  }
}
async function warmHome(){
  if(!canWarm())return;
  const keys=Object.keys(gearScenes);
  let uploads=Promise.resolve();
  const prepare=async key=>{
    await loadParts(key,'','low');
    if(renderModel?.ready(key))return;
    if(!previewReady(key))await queueMesh(key,'',false,!renderModel);
    if(!renderModel)return; // The worker already cached the software preview.
    uploads=uploads.then(async()=>{
      await idleFrame();
      if(!canWarm()||change||pendingModel||stopArrival||byId('home').hidden)return;
      renderModel.prepare(key);
    }).catch(()=>{});
  };
  await Promise.allSettled(keys.map(prepare));
  if(!canWarm())return;
  // Warm even rarely chosen parts before a brand menu opens.
  for(const [key,variant] of [['earbuds','buds'],['mouse','master'],['other','controller']]){
    if(!canWarm())break;
    try{await loadParts(key,variant,'low')}catch{}
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&change)finishChange();
  if(!document.hidden){warmHome();warmVariants(kind.value)}
});
function revealSite(){
  refreshPhone();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const boot=byId('boot');
    if(boot){
      if(reduceMotion.matches){
        boot.remove();
        warmHome();
        return;
      }
      const knob=byId('bootSwitch').querySelector('svg');
      // Let Edge paint the off state before starting the CSS transition.
      knob.getBoundingClientRect();
      boot.classList.add('ready');
      boot.querySelector('small').textContent='Ready';
      const motion=knob.getAnimations().filter(a=>a.transitionProperty==='transform');
      const fade=()=>{
        if(!boot.isConnected)return;
        boot.addEventListener('transitionend',event=>{
          if(event.target===boot&&event.propertyName==='opacity')boot.remove();
        });
        boot.style.opacity=0;
        setTimeout(()=>boot.remove(),400);
      };
      // The compositor can finish during a long task. Hold the settled switch
      // across two paints before fading, even when the transition was cancelled.
      const settle=()=>{
        // If Edge missed a transition event, snap to the final CSS position.
        knob.style.transition='none';
        requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(fade,80)));
      };
      Promise.race([
        Promise.allSettled(motion.map(a=>a.finished)),
        new Promise(resolve=>setTimeout(resolve,900))
      ]).then(settle);
      warmHome();
    }
  }));
}
if(byId("theme").media==="all") revealSite();
else byId("theme").addEventListener("load",revealSite,{once:true});

function money(value){
  return "₹"+value.toLocaleString("en-IN",{maximumFractionDigits:4});
}
// Closed ads are context only. They never enter the market index or resale median.
const pastAds={
  'Logitech M185':[200,'21 Jun 2024','https://techenclave.com/t/wireless-mice-apple-logitech-and-tecmac/269257'],
  'Logitech K380':[1200,'10 Dec 2025','https://techenclave.com/t/logitech-k380-bluetooth-keyboard/407179']
};
function renderBuybackHistory(history){
  const panel=byId('pastBuybacks');
  panel.replaceChildren();
  panel.hidden=!history.length;
  if(panel.hidden)return;
  const heading=document.createElement('strong');
  heading.textContent='Past Cashify buybacks';
  const note=document.createElement('p');
  note.textContent='This model was a top seller in these price brackets. Storage and condition varied. These historical figures don’t affect your estimate.';
  panel.append(heading,note);
  for(const row of history){
    const link=document.createElement('a');
    link.href=row.source;
    link.target='_blank';
    link.rel='noopener noreferrer';
    const ranges=row.ranges.map(({from,to})=>from===null?'Under '+money(to):to===null?
      money(from)+'+':money(from)+'–'+money(to));
    link.textContent=(row.period==='H1 2025'?'Jan–Jun 2025':row.period)+' · '+ranges.join(' and ')+' ↗';
    panel.append(link);
  }
}
function showListingEvidence(data,blocked){
  const panel=byId('quoteEvidence');
  panel.open=false;
  panel.hidden=blocked||!data||data.count<3;
  if(panel.hidden)return;
  const {count,low,high,prediction,confidence,storage,updated}=data;
  const date=ms=>new Date(ms).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
  panel.querySelector('summary').textContent=count+' listings'+(storage?' · '+storage+' GB':'')+' · '+confidence+' confidence';
  panel.querySelector('p').textContent='Middle price range '+money(low)+'–'+money(high)+'. Last checked '+date(updated)+'. '+
    (prediction?'Model estimate '+money(prediction.inr)+' from '+prediction.count+' similar ads (training snapshot '+date(prediction.checked)+'). ':'')+
    'These are asking prices before any adjustment for your device. Final offers can differ.'+
    (confidence==='limited'?' The sample is small, older or spread across a wide range.':'');
}
function showBasis(input,prices,blocked,asks){
  const panel=byId('priceBasis'),key=input.brand+' '+input.model;
  const archive=pastAds[key];
  const related=(prices.sources||[]).filter(r=>r.type==='openbox');
  panel.open=false;
  panel.hidden=blocked||!!prices.benchmark||!!prices.matches||input.kind==='other'||(!asks.length&&!archive&&!related.length);
  if(panel.hidden)return;
  panel.querySelector('summary').textContent=asks.length===1?'One asking price · '+money(asks[0].low):asks.length?'Two asking prices':'Why a sample estimate?';
  panel.querySelector('p').textContent='We need three current used listings for a median. '+(related.length?'This open-box variant is shown separately.':archive?'Closed listings don’t count toward today’s estimate.':'The estimate uses a sample price adjusted for age.');
  const rows=[...asks,...related];
  if(archive)rows.push({type:'archive',source:'TechEnclave',date:archive[1],label:key,low:archive[0],high:archive[0],unit:'unit',url:archive[2]});
  renderRates(byId('contextPrices'),rows);
}
function renderRates(target,rows){
  target.replaceChildren();
  const labels={openbox:'Open box · comparison only',archive:'Closed ad',ceiling:"Buyback limit",ask:"Asking price",scrap:"Recycling",component:"Component",metal:"Metal"};
  for(const row of rows){
    const link=document.createElement("a");
    link.href=row.url;
    link.target="_blank";
    link.rel="noopener noreferrer";
    link.className="rate";
    const title=document.createElement("b");
    title.textContent=row.label;
    const number=document.createElement("strong");
    number.textContent=(row.type==="ceiling"?"Up to ":"")+money(row.low)+(row.high!==row.low?"–"+money(row.high):"")+(row.unit==="unit"?"":" / "+row.unit);
    const meta=document.createElement("small");
    const tag=document.createElement("span");
    tag.className="rateTag";
    tag.textContent=labels[row.type]||'Reference';
    const date=row.date||(row.published?'Rate on '+row.published:'Checked '+new Date(row.checked).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}));
    meta.textContent=row.source+' · '+date+' ↗';
    link.dataset.rate=row.type;
    link.append(tag,title,number,meta);
    target.append(link);
  }
}
const filter=byId("rateFilter");
for(const [id,item] of Object.entries(categories)) filter.add(new Option(item.name,id));
filter.add(new Option("Boards, chips and batteries","component"));
filter.add(new Option("Metals","metal"));
filter.add(new Option("All categories","all"));
const sourceFilter=byId('sourceFilter'),rateStatus=byId('rateStatus');
let marketRows=[],querySequence=0;
function listRates(){
  const rows=marketRows.filter(r=>filter.value==='all'||r.type===filter.value||r.kind.split(',').includes(filter.value));
  const sources=[...new Set(rows.map(r=>r.source))].sort();
  const prior=sourceFilter.value;
  sourceFilter.replaceChildren(new Option('All sources',''),...sources.map(s=>new Option(s,s)));
  if(sources.includes(prior))sourceFilter.value=prior;
  const visible=rows.filter(r=>!sourceFilter.value||sourceFilter.value===r.source);
  if(!byId('rateQuery').value.trim())visible.sort((a,b)=>Number(!a.brand)-Number(!b.brand)||a.label.localeCompare(b.label));
  rateStatus.textContent=visible.length?visible.length+(visible.length===1?' price':' prices')+' · '+(sourceFilter.value||sources.length+(sources.length===1?' source':' sources')):'No matches. Try another category or search term.';
  renderRates(byId('rateList'),visible);
  byId('rateList').scrollTop=0;
}
let allPrices=[];
const searchControls=byId('marketSearch').querySelectorAll('input,button');
function guideReady(ready){
  filter.disabled=sourceFilter.disabled=!ready;
  for(const control of searchControls)control.disabled=!ready;
}
function browse(){
  querySequence++;
  byId('rateQuery').value='';
  marketRows=allPrices;
  sourceFilter.disabled=false;
  sourceFilter.value='';
  listRates();
}
filter.onchange=browse;
sourceFilter.onchange=listRates;
byId('rateQuery').oninput=event=>{if(!event.target.value)browse()};
byId('marketSearch').onsubmit=async event=>{
  event.preventDefault();
  const query=byId('rateQuery').value.trim();
  if(!query)return browse();
  const sequence=++querySequence;
  filter.value='all';
  sourceFilter.value='';
  rateStatus.textContent='Searching across categories…';
  byId('rateList').replaceChildren();
  sourceFilter.disabled=true;
  try{
    const response=await fetch('/api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query})});
    if(!response.ok)throw Error();
    const rows=await response.json();
    if(sequence!==querySequence)return;
    marketRows=rows;
    sourceFilter.disabled=false;
    listRates();
    if(!rows.length)rateStatus.textContent='No current listing for this model. Compare values to see a sample estimate.';
    else if(rows.every(row=>row.type==='openbox'))rateStatus.textContent='Open-box comparison only · No current used listings';
  }catch{if(sequence===querySequence)rateStatus.textContent='Search unavailable. Browse by category instead.'}
};
byId('closeRates').onclick=()=>byId('rates').close();
byId('rates').onclose=()=>{querySequence++;byId('rateQuery').value=''};
byId('openRates').onclick=async()=>{
  filter.value=kind.value;
  sourceFilter.value='';
  byId('rateQuery').value='';
  if(!byId('rates').open)byId('rates').showModal();
  rateStatus.textContent='Checking prices…';
  byId('rateList').replaceChildren();
  const request=++querySequence;
  guideReady(false);
  try{
    const response=await fetch('/api/market',{signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error();
    const rows=await response.json();
    if(request!==querySequence||!byId('rates').open)return;
    allPrices=rows;
    browse();
    guideReady(true);
  }catch{
    if(request!==querySequence||!byId('rates').open)return;
    rateStatus.textContent='Prices unavailable. ';
    const retry=document.createElement('button');
    retry.textContent='Try again';
    retry.onclick=()=>byId('openRates').click();
    rateStatus.append(retry);
  }
};

// Each opening reads the latest unexpired prices in the local index.
let materialsRequest=0;
const boardIntent=byId('boardIntent');
for(const link of document.querySelectorAll('header a[href="#details"],#home a[href="#details"]')){
  link.addEventListener('click',()=>{
    boardIntent.setAttribute('aria-pressed',link.id==='heroMaterials'||link.id==='navMaterials'||link.closest('#circuit')!==null);
    syncDetails();
  });
}
boardIntent.onclick=()=>{
  boardIntent.setAttribute('aria-pressed',boardIntent.getAttribute('aria-pressed')!=='true');
  cancelQuote();
  syncDetails();
};
byId('closeMaterials').onclick=()=>byId('materialsPanel').close();
byId('materialsPanel').onclose=()=>materialsRequest++;
async function openMaterials(input,preferred){
  const id=++materialsRequest,dialog=byId('materialsPanel');
  const [title,description]=materialInfo(input);
  byId('insideName').textContent=title;
  byId('insideText').textContent=description;
  const tabs=[...byId('recoveryTabs').children],grade=byId('lotGrade'),size=byId('lotSize');
  const formula=byId('lotFormula'),total=byId('lotTotal'),source=byId('lotSource');
  let rows=[],loading=true,failed=false,mode='unit',options=[];
  function compute(){
    const rate=options[grade.value];
    const result=lotValue(rate,size.valueAsNumber);
    const unit=mode==='unit'?'item':'g';
    total.textContent='';
    source.hidden=!rate;
    if(!rate){
      source.removeAttribute('href');
      formula.textContent=loading?'Checking the market price index…':
        failed?'Couldn’t load the market price index. Reopen this panel to retry.':
        options.length?'Select the grade your recycler assigned.':
        mode==='unit'&&preferred?.proxy?'Only a bulk estimate is available. Ask about a single item.':mode==='unit'?'No matching per-item rate. Ask a buyer for a quote.':'No current rates for this category.';
      return;
    }
    source.href=rate.url;
    source.textContent=rate.source+' · '+(rate.published?'Published '+rate.published:'Checked '+new Date(rate.checked).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}))+' ↗';
    if(!result||!size.validity.valid){
      formula.textContent=mode==='unit'?'Enter 1 to 10,00,000 whole items.':'Enter a positive weight up to 10,00,000 g.';
      return;
    }
    const format=n=>n>0&&n<.01?'< ₹0.01':money(Number(n.toFixed(2)));
    const range=(a,b,show=format)=>show(a)===show(b)?show(a):show(a)+'–'+show(b);
    const qty=size.valueAsNumber;
    formula.textContent=range(rate.low,rate.high,money)+' / '+(rate.unit==='unit'?'item':rate.unit)+' × '+
      (rate.unit==='kg'?qty/1000+' kg':qty+' '+unit+(mode==='unit'&&qty!==1?'s':''));
    total.textContent=range(...result);
  }
  function selectBasis(next){
    mode=next;
    for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.basis===mode);
    options=recoveryRates(rows,input,mode);
    grade.replaceChildren();
    if(mode==='board')grade.add(new Option('Choose a board grade',''));
    for(const [i,rate] of options.entries()){
      const label=rate.label.replace('Circuit board · ','')+(mode==='unit'?' · '+rate.source:'');
      grade.add(new Option(label,String(i)));
    }
    if(mode==='unit'&&preferred){
      const index=options.findIndex(row=>row.source===preferred.source&&row.label===preferred.label);
      if(index>=0)grade.selectedIndex=index;
    }
    const unit=mode==='unit';
    byId('gradeLabel').textContent=unit?'Item and buyer':mode==='board'?'Board grade':'Metal grade';
    byId('lotLabel').textContent=unit?'Items':'Weight (g)';
    size.min=unit?'1':'0';
    size.step=unit?'1':'any';
    size.value=unit?'1':mode==='board'?'100':'1';
    byId('basisHelp').textContent=unit?'Compare published scrap prices for intact items.':mode==='board'?
      'These grades cover separate lots of loose boards. Use only the board weight and grade confirmed by a recycler.':
      'For material already sorted to the listed grade. The example uses 1 g. A device’s weight cannot tell you its gold content.';
    byId('lotLimit').textContent=unit?'Buyers set their own rates, fees and minimum quantities.':
      'This is a separate market reference. A recycler accounts for sorting, processing and losses before paying you.';
    grade.parentElement.parentElement.hidden=!options.length;
    compute();
  }
  size.oninput=grade.onchange=compute;
  for(const tab of tabs)tab.onclick=()=>selectBasis(tab.dataset.basis);
  dialog.querySelector('details').open=false;
  selectBasis(mode);
  dialog.showModal();dialog.scrollTop=0;
  try{
    const response=await fetch('/api/market');
    if(!response.ok)throw Error();
    rows=await response.json();
  }catch{rows=[];failed=true}
  if(id!==materialsRequest||!dialog.open)return;
  loading=false;
  selectBasis(mode);
}
