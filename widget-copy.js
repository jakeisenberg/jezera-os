// Fetched ahead of time, because an iPhone only allows copying right at the tap.
let code='';const said=document.getElementById('said'),get=()=>fetch('widget.js',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>code=t);
get().catch(()=>{});
document.getElementById('copy').addEventListener('click',()=>{
  if(!code){said.textContent='Still loading. Try again in a moment.';get().catch(()=>{said.textContent='Can’t connect right now. Check your internet and try again.'});return}
  navigator.clipboard.writeText(code).then(()=>{said.textContent='Copied. Now open Scriptable.'},()=>{said.textContent='Your browser didn’t allow copying. Open this page in Safari and try again.'});
});
