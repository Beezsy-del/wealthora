// Load the theme without inline event handlers. Keep the unstyled page covered.
const themeSheet=document.getElementById('theme');
if(themeSheet.sheet)themeSheet.media='all';
else themeSheet.addEventListener('load',()=>{themeSheet.media='all'},{once:true});
setTimeout(()=>{
  const cover=document.getElementById('boot');
  if(!cover||cover.classList.contains('ready'))return;
  const retry=document.createElement('button');
  retry.textContent='Reload page';
  retry.onclick=()=>location.reload();
  cover.querySelector("small").textContent="Still loading…";
  cover.append(retry);
},20000);
