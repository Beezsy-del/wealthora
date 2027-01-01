import {writeFileSync} from 'node:fs';
import {encoder,predict} from './encoder.mjs';
// Hand-authored examples, balanced by grade. No customer submissions.
const train={
  unknown:['like new','works just fine','perfect condition','used daily without any issues','no marks or faults','all keys work','both sound great','excellent battery life','looks good','no scratches','works as expected','fully functional'],
  minor:['tiny scratch','faded labels','scuffs on the case','light cosmetic wear','paint worn off','small dent in the corner','surface marks only','discoloured buttons','light scratches on screen','chipped paint','yellowing plastic','rubber peeling off'],
  major:['screen cracked','does not power on','left bud silent','keys sometimes fail','charging port is loose','one earbud is missing','double clicks every time','scroll wheel jammed','dead display','stops charging randomly','pairing fails','only lasts ten minutes'],
  unsafe:['swollen battery','cell is bulging','battery looks inflated','case popped open from inside','leaks fluid','smells like burning plastic','gets dangerously hot','smoke from the charger','battery is punctured','battery damaged','puffed up power bank','hissing sound and heat']
};
const validation=[
 ['pristine','plays music perfectly','everything is operational','never used','no issues at all','no visible damage'],
 ['worn lettering','faint lines on the outside','a little paint is missing','scrape on back cover','cosmetic blemishes','small nick on edge'],
 ['space bar unresponsive','right side has no audio','cannot connect to bluetooth','power button does nothing','gets stuck when scrolling','glass is shattered'],
 ['battery has expanded','the pack is ballooning','it smells burnt','too hot to hold','liquid seeping out of the cell','smoke coming out']
];
const test=[
 ['all functions fine after a year','no scuffs or marks','in mint condition','works without problems','never had a fault'],
 ['logo has faded a little','slight wear around edges','the finish is chipped','marks but works fine','cosmetic scratches only'],
 ['trackpad no longer responds','the mic cuts out on calls','no sound from one side','keys fail intermittently','it is missing the receiver'],
 ['pack is growing in size','plastic is melting','smells of smoke after charging','cell has split open','battery feels extremely hot']
];
const labels=Object.keys(train);
const results=[];
for(const name of ['all-MiniLM-L6-v2','bge-small-en-v1.5']){
  const embed=await encoder(name);
  const targets=labels.flatMap((label,i)=>train[label].map(()=>i));
  const rows=(await embed(Object.values(train).flat())).map(x=>[...x,1]);
  const weights=labels.map(()=>Array(rows[0].length).fill(0));
  // Fit a softmax classification head with batch gradient descent.
  for(let step=0;step<300;step++){
    const probs=rows.map(x=>predict(x,weights));
    for(const w of weights) for(let j=0;j<w.length-1;j++) w[j]*=.999;
    weights.forEach((w,c)=>rows.forEach((row,i)=>{
      const delta=((targets[i]===c?1:0)-probs[i][c])*4/rows.length;
      for(let j=0;j<w.length;j++) w[j]+=delta*row[j];
    }));
  }
  const correct=labels.map(()=>0);
  for(const [i,x] of (await embed(validation.flat())).entries()){
    const p=predict([...x,1],weights);
    const target=labels.flatMap((_,c)=>validation[c].map(()=>c))[i];
    if(p.indexOf(Math.max(...p))===target) correct[target]++;
  }
  console.log(name,correct);
  results.push({name,labels,weights,correct,score:correct.reduce((a,b)=>a+b)+correct[3]});
}
results.sort((a,b)=>b.score-a.score);
const winner=results[0];
const embed=await encoder(winner.name);
winner.test=labels.map(()=>0);
for(const [c,phrases] of test.entries()){
  for(const x of await embed(phrases)){
    const scores=predict([...x,1],winner.weights);
    if(scores.indexOf(Math.max(...scores))===c) winner.test[c]++;
  }
}
console.log('Held out',winner.name,winner.test);
writeFileSync('backend/damage.json',JSON.stringify(winner));
