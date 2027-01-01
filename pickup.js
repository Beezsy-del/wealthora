// Local planning only. Postal recognition never implies pickup coverage.
// India Post, Karnataka circle directory, Bengaluru divisions (partial list).
// https://www.indiapost.gov.in/sites/PostalCircles/Karnataka/Lists/PostOffices/KA_Pincode_12Nov2020.pdf
const bengaluruPins=new Set('560001 560002 560003 560004 560005 560006 560007 560008 560009 560010 560011 560012 560013 560014 560015 560016 560017 560018 560019 560020 560021 560022 560023 560024 560025 560026 560027 560029 560030 560032 560033 560034 560035 560036 560037 560038 560039 560040 560041 560042 560043 560045 560046 560047 560048 560049 560050 560051 560053 560054 560055 560056 560057 560058 560059 560060 560061 560062 560063 560064 560065 560066 560067 560068 560069 560070 560071 560072 560073 560074 560075 560076 560077 560078 560079 560080 560081 560082 560083 560084 560085 560086 560087 560088 560089 560090 560091 560092 560093 560094 560095 560096 560097 560098 560099 560100 560102 560103 560104 560105 560107 560108 560109 560110 560300'.split(' '));
const pickupHours=['10 am – noon','1 – 3 pm','4 – 6 pm'];
const pickupStarts=[10,13,16];
const pickupDate=new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
function nextWeekdays(now=Date.now()){
  // Use the Indian calendar date even if the browser is in another time zone.
  const today=new Date(now+330*60000);
  today.setUTCHours(0,0,0,0);
  const days=[];
  while(days.length<5){
    today.setUTCDate(today.getUTCDate()+1);
    if(today.getUTCDay()%6)days.push(new Date(today));
  }
  return days;
}
function calendarReminder(day,hour){
  const stamp=date=>date.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const start=day.getTime()+(pickupStarts[hour]*60-330)*60000;
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Wealthora//Planner//EN',
    'BEGIN:VEVENT','UID:'+(crypto.randomUUID?.()??crypto.getRandomValues(new Uint32Array(4)).join('-'))+'@wealthora','DTSTAMP:'+stamp(new Date()),
    'DTSTART:'+stamp(new Date(start)),'DTEND:'+stamp(new Date(start+7200000)),
    'SUMMARY:Arrange device collection (not booked)','TRANSP:TRANSPARENT',
    'DESCRIPTION:Personal reminder only. No pickup has been booked.',
    'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:Arrange device collection',
    'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
function pickupSummary(){
  return byId('doorSaved').hidden?'No preferred time saved.':byId('doorWhen').textContent;
}
function resetPickup(){
  const pin=byId('doorPin'),result=byId('pinResult'),times=byId('doorTimes'),saved=byId('doorSaved');
  const save=byId('saveWindow'),form=byId('pinForm');
  let day,hour;
  function clear(){
    day=hour=undefined;
    times.hidden=saved.hidden=save.disabled=true;
    form.hidden=false;
    result.textContent=byId('doorWhen').textContent='';
    pin.removeAttribute('aria-invalid');
  }
  pin.value='';
  clear();
  pin.oninput=clear;
  pin.oninvalid=()=>{
    result.textContent='Enter a six-digit Indian PIN code.';
    pin.setAttribute('aria-invalid','true');
  };
  function choices(id,items,select){
    const group=byId(id);
    group.replaceChildren(...items.map((label,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        for(const item of group.children)item.setAttribute('aria-pressed',String(item===button));
        select(i);
        save.disabled=!day||hour===undefined;
      };
      return button;
    }));
  }
  form.onsubmit=e=>{
    e.preventDefault();
    clear();
    if(!bengaluruPins.has(pin.value)){
      pin.setAttribute('aria-invalid','true');
      result.textContent='This PIN isn’t in our Bengaluru list. Try another PIN or check nearby options.';
      return;
    }
    result.textContent='✓ Bengaluru PIN recognised · Planning only';
    const days=nextWeekdays();
    choices('doorDays',days.map(d=>pickupDate.format(d).replace(', ','\n')),i=>day=days[i]);
    choices('doorHours',pickupHours,i=>hour=i);
    times.hidden=false;
  };
  save.onclick=()=>{
    if(!day||hour===undefined||times.hidden)return;
    if(day<nextWeekdays()[0]){
      form.requestSubmit();
      result.textContent='That date has passed. Choose another weekday.';
      return;
    }
    byId('doorWhen').textContent=pickupDate.format(day)+' · '+pickupHours[hour]+' IST';
    form.hidden=times.hidden=true;
    saved.hidden=false;
    byId('doorWhen').focus();
  };
  byId('editWindow').onclick=()=>{
    saved.hidden=true;
    form.hidden=times.hidden=false;
    byId('doorDays').querySelector('[aria-pressed=true]').focus();
  };
  byId('calendarFile').onclick=()=>{
    if(saved.hidden)return;
    const link=document.createElement('a');
    link.download='Wealthora-reminder.ics';
    link.href=URL.createObjectURL(new Blob([calendarReminder(day,hour)],{type:'text/calendar;charset=utf-8'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
}
