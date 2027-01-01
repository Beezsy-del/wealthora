import report from './buyback-bands.json' with {type:'json'};

// Some phones appear in two brackets. Preserve both without claiming a
// continuous range, a particular variant, or an individual payment.
export function buybackHistory({kind,brand,model}){
  if(kind!=='phone' || !((brand==='Apple'&&model.startsWith('iPhone '))||
    (brand==='Samsung'&&model.startsWith('Galaxy '))||
    (brand==='Xiaomi'&&model.startsWith('Redmi '))||
    (brand==='OnePlus'&&model.startsWith('OnePlus '))))return [];
  return report.periods.flatMap(({period,page,bands})=>{
    const ranges=bands.flatMap((names,i)=>names.includes(model)?
      [{from:report.boundaries[i-1]??null,to:report.boundaries[i]??null}]:[]);
    return ranges.length?[{period,ranges,source:report.source+'#page='+page}]:[];
  }).reverse();
}
