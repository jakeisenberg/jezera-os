/* Jezera OS: the screens. Repeat rules are in rules.js, syncing is in sync.js and store.js. */
import{toDate,fmt,add,dow,weekOf,daysBetween,later,isDaily,isWeekly,weeksSince,onList,openCopies,finish,unfinish,pushWeek,handTo}from'./rules.js';
import{canon,toRows,fromRows,apply,undo,newId}from'./sync.js';
import{makeStore,Offline,SignedOut}from'./store.js';
import{URL_BASE,KEY}from'./config.js';

const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const N={J:'Jacob',E:'Ezera',H:'Jacob’s health'},other=p=>p==='J'?'E':'J';
// Health is a third lane that always belongs to Jacob, kept apart from the shared chores.
const lane=(owner,health)=>health?'H':owner,lanes=()=>ui.show.flatMap(p=>p==='J'?['J','H']:p),fromLane=k=>({owner:k==='H'?'J':k,health:k==='H'});
const ICON={
grip:'M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1',
plus:'M12 5v14M5 12h14',
week:'M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4',
bag:'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1',
fork:'M5 3v5a3 3 0 0 0 6 0V3M8 3v18M19 21V3c-3 2-4 6-4 10h4',
ask:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8M12 16.8v.1',
sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19',
moon:'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
cat:'M5 4l4 3.5h6L19 4c1.4 6 1.4 9 .5 12-1 3-4 4.5-7.5 4.5S5.5 19 4.5 16C3.6 13 3.6 10 5 4zM9 13v.1M15 13v.1',
bin:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
leaf:'M12 21v-9M12 12c0-4-3-6-8-6 0 4 3 6 8 6zM12 15c0-4 3-6 8-6 0 4-3 6-8 6z',
drop:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
robot:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM4.5 8h15M12 12.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
wash:'M5 3h14v18H5zM12 9a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM8 6h.1M11 6h.1',
pill:'M5 13l8-8a4.2 4.2 0 0 1 6 6l-8 8a4.2 4.2 0 0 1-6-6zM9 9l6 6',
box:'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
clean:'M11 4l1.8 5.200L18 11l-5.200 1.8L11 18l-1.8-5.200L4 11l5.200-1.8zM19 16v4M17 18h4',
bolt:'M13 3L5 14h6l-1 7 8-11h-6z',
apple:'M12 8c-3-2-7 0-7 5s3 8 5 8c1 0 1-.6 2-.6s1 .6 2 .6c2 0 5-3 5-8s-4-7-7-5zM12 8c0-2 1-4 3-5',
fish:'M3 12c3-5 9-6 13-1l5-4v10l-5-4c-4 5-10 4-13-1zM8 11v.1',
jar:'M7 3h10v4H7zM7 7c-1 1-2 2-2 4v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8c0-2-1-3-2-4M5 13h14',
cheese:'M3 12L16 5c3 1 5 4 5 7v7H3zM3 12h18M8 15.5v.1M15 16v.1',
heart:'M12 20C5 15 3 12 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 12 19 15 12 20z',
gym:'M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10',
shot:'M18 3l3 3M19.500 4.500l-3 3M14 5l5 5-8 8H6v-5zM6 18l-3 3M10 9l2 2',
razor:'M5 4h14v5H5zM5 6.500h14M12 9v12',
sensor:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
pen:'M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4',
trip:'M4 8h16v12H4zM9 8V4h6v4M8 8v12M16 8v12',
plug:'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
car:'M3 13l2-6h14l2 6v5H3zM3 13h18M7 18v2M17 18v2M7 15.5v.1M17 15.5v.1',
key:'M8 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h9M18 12v4M15 12v3',
home:'M4 11l8-7 8 7v10H4zM10 21v-6h4v6',
dots:'M5 12h.1M12 12h.1M19 12h.1'};
const ic=n=>n?`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"${n==='dots'||n==='grip'?' style="stroke-width:4"':''}><path d="${ICON[n]}"/></svg>`:'';
const healthName=()=>`${ic('heart')}Health`;
// First match wins. A task that matches nothing just has no icon. The household's own words (S.icons) are in the shared list,
// not here, because anyone can read this file.
const TASK_ICONS=[[/^meal/,'fork'],[/unplug|shut ?off/,'plug'],[/\bcar\b|parking/,'car'],[/\bkeys?\b|lockbox/,'key'],[/roomba|vacuum/,'robot'],[/trash|garbage|recycl/,'bin'],[/plant|garden/,'leaf'],[/dish|clean|tidy|wipe|\btub\b|scrub/,'clean'],[/\bhair\b|shower/,'drop'],[/wash|towel|sheet|laundry/,'wash'],[/\bmeds?\b|medicine|vitamin/,'pill'],[/workout|\bgym\b|\blift/,'gym'],[/doctor|dentist|check-?up/,'heart'],[/water|humidifier/,'drop'],
  [/\bcats?\b|litter|dry food/,'cat'],[/grocer|shopping/,'bag'],[/\border\b|thistle|package|deliver/,'box'],[/\bplan\b|planning/,'week'],[/charge|batter/,'bolt'],[/cook|dinner|lunch/,'fork']];
const taskIcon=t=>{t=t.toLowerCase();return ic((S.icons.find(([w])=>t.includes(w))||TASK_ICONS.find(([re])=>re.test(t)))?.[1])};
const AISLE_ICON={Produce:'apple',Protein:'fish',Pantry:'jar',Dairy:'cheese',House:'home',Misc:'dots'};
const PRE=[['d1','Every day'],['w1','Every week'],['w2','Every 2 weeks'],['m1','Every month'],['x','Custom']];
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const today=()=>fmt(new Date());
const nice=s=>toDate(s).toLocaleDateString('en-US',{month:'short',day:'numeric'});
const R='https://app.notion.com/p/';
const PROTEINS=['Salmon','Tofu','Chicken','Turkey','Shrimp','Beef','Beans or lentils','Eggs'];
const COVERED=['Thistle','Eating out','Leftovers'];
const AISLES=['Produce','Protein','Pantry','Dairy','House','Misc'];
const OLD=['Wash dishes','General house tidy','House deep clean','Clean the tub'];

const store=makeStore({url:URL_BASE,key:KEY,storage:localStorage,lock:navigator.locks?(n,fn)=>navigator.locks.request(n,fn):undefined});
let S=fromRows(store.s.local),DISHES={},cal={events:[],status:{},at:0},ui={tab:'week',view:'week',show:['J','E'],date:today(),peek:[],trip:{who:'',keep:false}},hist=[],timer;
const me=()=>store.s.who;
// The screen always shows a fresh reading of the rows, so nothing here should hold on to a chore between taps: find it again.
function load(){S=fromRows(store.s.local);DISHES=Object.fromEntries([...PROTEINS.map(p=>[p,[]]),...S.dishes])}
const trip=id=>S.travel.find(i=>i.id===id);
const find=id=>S.tasks.find(t=>t.id===id);
function act(msg,fn,still){
  const before=toRows(S);fn();const change=apply(store.s.local,before,toRows(S));
  if(change.length){hist.push(change);if(hist.length>30)hist.shift()}
  store.save();load();if(!still)draw();toast(msg,change.length);send();
}
const gone=()=>toast('That one was just changed or removed.');
// The other person may have finished, moved on or deleted it while a sheet was open.
function live(o){const t=find(o.id);if(t&&(isDaily(t)?!S.log.some(l=>l.t===t.id&&l.date===o.date):t.orig<=o.orig))return{...o,t};gone()}
function toast(msg,undo){const t=$('#toast');t.firstElementChild.textContent=msg;t.lastElementChild.hidden=!undo;t.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('on'),7000)}
const view=()=>ui.view;
const weekName=w=>{const n=daysBetween(weekOf(today()),w)/7;return n===0?'This week':n===1?'Next week':n===-1?'Last week':'Week of '+nice(w)};

const repText=r=>!r?'Just once':r.n===1?{d:'Every day',w:'Every week',m:'Every month'}[r.u]:`Every ${r.n} ${{d:'days',w:'weeks',m:'months'}[r.u]}`;
const open=(from,to)=>S.tasks.flatMap(t=>openCopies(t,from,to,today(),S.log)).sort((a,b)=>b.late-a.late||isDaily(b.t)-isDaily(a.t));
// Day and evening plans start from the calendars (evening = 5 PM on). Typing over them replaces the text for that slot only.
// Anything added to a calendar after that still shows up underneath.
const fromCal=(d,k)=>cal.events.filter(e=>e.d===d&&e.eve===(k==='eve')).map(e=>({key:[e.o,e.n,e.h].join('|'),text:(cal.status.J&&cal.status.E?N[e.o]+': ':'')+e.n+(e.h?', '+e.h:'')}));
// Which calendar events a box was showing when it was drawn. One that arrives while someone types isn't counted as seen.
const seen=(d,k)=>JSON.stringify(fromCal(d,k).map(e=>e.key));
const calText=(d,k)=>fromCal(d,k).map(e=>e.text).join('\n');
const plan=(d,k)=>{if(k==='din')return S.meals[d]?.dish||S.meals[d]?.p||'';const p=S.plans[d]?.[k];
  return p?[p.text,...fromCal(d,k).filter(e=>!p.cal.includes(e.key)).map(e=>e.text)].filter(Boolean).join('\n'):calText(d,k)};
// A typed dinner still counts toward a protein when the words give it away.
const HINTS={Salmon:/salmon/,Tofu:/tofu/,Chicken:/chicken/,Turkey:/turkey/,Shrimp:/shrimp|prawn/,Beef:/beef|steak|burger/,'Beans or lentils':/\bbeans?\b|lentil|chickpea/,Eggs:/\beggs?\b|omelet|frittata/};
function typedMeal(v){const x=v.toLowerCase(),c=COVERED.find(c=>c.toLowerCase()===x);if(c)return{p:c};
  for(const p in DISHES){const k=DISHES[p].find(y=>y[0].toLowerCase()===x);if(k)return{p,dish:k[0],id:k[1]};if(p.toLowerCase()===x)return{p}}
  const p=Object.keys(HINTS).find(p=>HINTS[p].test(x));return p?{p,dish:v}:{dish:v}}
const slots=d=>[['day','Day','sun'],['eve','Evening','moon']].map(([k,l,i])=>`<label class="slot"><i>${ic(i)}${l}</i><textarea rows="1" maxlength="600" data-slot="${k}" data-d="${d}" data-cal="${esc(seen(d,k))}" placeholder="Add plans" aria-label="${l} plans, ${DAYS[dow(d)]}">${esc(plan(d,k))}</textarea></label>`).join('')
  +`<div class="slot din"><i>${ic('fork')}Dinner</i><textarea rows="1" maxlength="600" data-slot="din" data-d="${d}" placeholder="Add dinner" aria-label="Dinner, ${DAYS[dow(d)]}">${esc(plan(d,'din'))}</textarea><button data-a="meals" data-d="${d}" aria-label="Open ${DAYS[dow(d)]} on the Meals page">Meals</button></div>`;
const fit=t=>{t.style.height='auto';t.style.height=t.scrollHeight+3+'px'};

function row(o){
  const {t}=o,bits=[];
  if(o.late)bits.push(`<em>${o.late===1?'From yesterday':o.late+' days late'}</em>`);
  if(o.owner!==t.owner)bits.push(`<u>Covering for ${N[t.owner]}</u>`);
  if(!bits.length)bits.push(`<span class="rep">${repText(t.rep)}</span>`);
  return `<li class="row" data-occ="${esc(t.id)}|${o.orig}|${o.date}|${o.owner}"><button class="tick" data-a="tick" ${o.ready?'':'disabled'} aria-label="${o.ready?'Mark done':'Not due yet'}: ${esc(t.title)}"></button><button class="body" data-a="open"><span>${taskIcon(t.title)}${esc(t.title)}</span><small>${bits.join('<br>')}</small></button>${t.health?'':`<button class="hand" data-a="hand" aria-label="Hand ${esc(t.title)} to ${N[other(o.owner)]}">To ${N[other(o.owner)]}</button>`}</li>`;
}
const doneRow=l=>`<li class="row done"><button class="tick" data-a="untick" data-id="${esc(l.id)}" ${l.date!==today()?'disabled':''} aria-label="Not done after all: ${esc(l.title)}"></button><div class="body"><span>${taskIcon(l.title)}${esc(l.title)}</span>${l.by!==l.owner?`<small><u>Done by ${N[l.by]}</u></small>`:''}</div></li>`;
const items=(d,p,all)=>all.filter(o=>o.date===d&&lane(o.owner,o.t.health)===p).map(row).join('')+S.log.filter(l=>l.date===d&&lane(l.owner,l.health)===p).map(doneRow).join('');

const repeats=id=>`<select id="${id}" aria-label="Repeat"><option value="">Just once</option>${PRE.slice(0,4).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select>`;
const quickDay=(p,d)=>`<form class="qa" data-f="quick" data-k="${p}" data-date="${d}"><input id="q${p}" ${p==='H'?'':'list="old"'} placeholder="${p==='H'?'Add a health task':'Add a task for '+N[p]}" aria-label="Add a task for ${N[p]}" maxlength="200" autocomplete="off" enterkeyhint="done">${repeats('r'+p)}<button class="btn go">Add</button></form>`;
function drawWeek(){
  const T=today(),w=weekOf(ui.date),days=[...Array(7)].map((_,i)=>add(w,i)),all=open(w,add(w,6)).filter(o=>ui.show.includes(o.owner)),v=view();
  const label=weekName(w);
  let h=`<div class="bar"><h2>${v==='day'?(ui.date===T?'Today, ':'')+DAYS[dow(ui.date)]+' '+nice(ui.date):label}</h2>
  <button class="btn sq" data-a="shift" data-n="-7" aria-label="Previous week">‹</button>${ui.date===T?'':'<button class="btn" data-a="now">Today</button>'}<button class="btn sq" data-a="shift" data-n="7" aria-label="Next week">›</button>
  <div class="seg lt"><button data-a="view" data-v="day" aria-pressed="${v==='day'}">Day</button><button data-a="view" data-v="week" aria-pressed="${v==='week'}">Week</button></div></div>`;
  if(v==='day'){
    const d=ui.date;
    h+=`<div class="strip">${days.map(x=>{const c=all.filter(o=>o.date===x).length;return`<button data-a="pick" data-d="${x}" data-drop data-date="${x}" class="${x===T?'now':''}" aria-pressed="${x===d}" aria-label="${DAYS[dow(x)]} ${nice(x)}, ${c} to do">${DAYS[dow(x)].slice(0,3)}<b>${toDate(x).getDate()}</b>${x<T?'·':c||'–'}</button>`}).join('')}</div>
    <div class="house">${slots(d)}</div>
    <div class="duo">${[me(),other(me())].filter(p=>ui.show.includes(p)).map(p=>{const li=items(d,p,all);
      return`<section class="who ${p}" data-drop data-date="${d}" data-owner="${p}"><h3>${N[p]}</h3><ul>${li||`<li class="none">${d<T?'Nothing logged.':'Nothing to do. Drag a task here to take it.'}</li>`}</ul>${d<T?'':quickDay(p,d)}${p==='J'?`<div class="hs"><h4><b>${healthName()}</b></h4><ul>${items(d,'H',all)}</ul>${d<T?'':quickDay('H',d)}</div>`:''}</section>`}).join('')}</div>`;
  }else{
    const mini=d=>w===weekOf(T)&&d<T&&!ui.peek.includes(d),did=(d,p)=>S.log.filter(l=>l.date===d&&p.includes(lane(l.owner,l.health))).length,name=d=>DAYS[dow(d)].slice(0,3)+' '+toDate(d).getDate();
    const col=d=>mini(d)?`<section class="day mini"><button class="h" data-a="peek" data-d="${d}" aria-expanded="false" aria-label="Show ${DAYS[dow(d)]}, ${did(d,lanes())} done">${name(d)}<small>${did(d,lanes())?'✓ '+did(d,lanes()):'–'}</small></button><div class="cells">${lanes().map(p=>`<div class="cell ${p}" data-a="peek" data-d="${d}">${did(d,[p])?'✓ '+did(d,[p]):''}</div>`).join('')}</div></section>`
      :`<section class="day ${d===T?'now':''}">${w===weekOf(T)&&d<T?`<button class="h" data-a="peek" data-d="${d}" aria-expanded="true">${name(d)}<small>Hide</small></button>`:`<div class="h">${name(d)}<small>${d===T?'Today':''}</small></div>`}
      ${slots(d)}
      <div class="cells">${lanes().map(p=>`<div class="cell ${p}" data-drop data-date="${d}" data-owner="${fromLane(p).owner}" aria-label="${N[p]}, ${DAYS[dow(d)]}">${p==='H'?`<div class="hh">${healthName()}</div>`:''}<ul>${items(d,p,all)}</ul>${d<T?'':`<button class="plus" data-a="new" data-d="${d}" data-p="${p}" aria-label="Add a task for ${N[p]}, ${DAYS[dow(d)]}">${ic('plus')}</button>`}</div>`).join('')}</div></section>`;
    const gone=w===weekOf(T)?days.filter(d=>d<T):[];
    h+=`<div class="week" style="--cols:${days.map(d=>mini(d)?'62px':'minmax(0,1fr)').join(' ')}"><div class="labels"><div></div><div class="l">${ic('sun')}Day</div><div class="l">${ic('moon')}Evening</div><div class="l">${ic('fork')}Dinner<button data-a="meals">See meals</button></div>${lanes().map(p=>`<div class="${p}">${p==='H'?healthName():N[p]}</div>`).join('')}</div>
    ${gone.length?`<div class="past">${gone.map(col).join('')}</div>`:''}${days.filter(d=>!gone.includes(d)).map(col).join('')}</div>`;
  }
  return h+`<datalist id="old">${OLD.filter(x=>!S.tasks.some(t=>t.title===x)).map(x=>`<option value="${x}">`).join('')}</datalist><div class="fine"><button data-a="cals">Calendars and account</button></div>`;
}
function drawShop(){
  const left=S.shop.filter(i=>!i.done).length,li=i=>`<li class="${i.done?'done':''}"><button class="tick" data-a="buy" data-id="${esc(i.id)}" aria-label="${i.done?'Put back':'Got it'}: ${esc(i.text)}"></button><div class="body"><span>${esc(i.text)}</span></div><button class="hand" data-a="unshop" data-id="${esc(i.id)}" aria-label="Remove ${esc(i.text)}">Remove</button></li>`;
  return `<div class="bar"><h2>${left} to buy</h2>${S.shop.some(i=>i.done)?'<button class="btn" data-a="clear">Clear bought</button>':''}</div>
  <div class="cols">${AISLES.map(a=>{const x=S.shop.filter(i=>i.aisle===a);return`<section><h3>${ic(AISLE_ICON[a])}${a}</h3><ul class="list">${x.map(li).join('')}</ul><form class="qa line" data-f="shop" data-k="${a}"><input id="add-${a}" placeholder="Add to ${a}" aria-label="Add to ${a}" maxlength="200" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button></form></section>`}).join('')}</div><p class="fine">Both of you see the same list.</p>`;
}
// One pair of buttons for who does it. Tapping the picked name again clears it.
const pick2=(id,a,on,label,opts)=>`<div class="pick" role="group" aria-label="${esc(label)}">${opts.map(([v,l])=>`<button type="button" id="${id}-${v}" class="${v}" data-a="${a}" data-id="${id}" data-v="${v}" aria-pressed="${on===v}">${l}</button>`).join('')}</div>`;
const WHO=[['J',N.J],['E',N.E]],KEEP=[['once','One time'],['keep','Every trip']];
function drawTravel(){
  const li=i=>`<li class="${i.done?'done':''}"><button class="tick" id="${i.id}-tick" data-a="t-tick" data-id="${i.id}" aria-label="${i.done?'Not done after all':'Mark done'}: ${esc(i.text)}"></button><button class="body" data-a="t-open" data-id="${i.id}"><span>${taskIcon(i.text)}${esc(i.text)}</span>${i.keep?'':'<small>One time</small>'}</button>${pick2(i.id,'t-who',i.who,'Who does it: '+i.text,WHO)}</li>`;
  return `<div class="trips"><div class="bar"><h2>Travel checklist</h2>${S.travel.some(i=>i.done||!i.keep)?'<button class="btn" data-a="t-new">Start a new trip</button>':''}</div>
  <ul class="list">${S.travel.filter(i=>!i.who||ui.show.includes(i.who)).map(li).join('')}</ul>
  <form class="tadd" data-f="trip"><input id="tx" placeholder="Add to the checklist" aria-label="Add to the checklist" maxlength="200" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button><div>${pick2('add','t-set',ui.trip.who,'Who does the new line',WHO)}${pick2('add','t-set',ui.trip.keep?'keep':'once','How long to keep the new line',KEEP)}</div></form>
  <p class="fine">Tap a line to rename it, keep it or remove it. Starting a new trip unchecks everything and clears the one-time lines.</p></div>`;
}
function tripSheet(i){
  if(!i)return gone();
  cur={trip:i.id};
  show(`<form data-f="tripedit"><h2 id="dt">Edit line</h2><label class="f"><b>What</b><input id="tn" value="${esc(i.text)}" required maxlength="200" autocomplete="off"></label>
  <div class="f"><b>How often</b><div class="chips">${KEEP.map(([v,l])=>`<label><input type="radio" name="keep" value="${v}" ${i.keep===(v==='keep')?'checked':''}>${l}</label>`).join('')}</div></div>
  <button class="btn go">Save</button><button type="button" class="btn bad" data-a="t-del">Remove line</button></form>`);
}
function drawMeals(){
  const w=weekOf(ui.date),days=[...Array(7)].map((_,i)=>add(w,i)),gaps=days.filter(d=>!S.meals[d]&&d>=today()).length;
  return `<div class="bar"><h2>Dinners: ${weekName(w).toLowerCase().replace(/ [a-z]{3} /,m=>m.replace(/[a-z]/,c=>c.toUpperCase()))}</h2><button class="btn sq" data-a="shift" data-n="-7" aria-label="Previous week">‹</button><button class="btn sq" data-a="shift" data-n="7" aria-label="Next week">›</button>${gaps?`<button class="btn go" data-a="fill">Propose ${gaps} open night${gaps>1?'s':''}</button>`:''}</div>
  <ul class="list nights">${days.map(d=>{const m=S.meals[d];
    return`<li data-drop data-date="${d}"><div class="d">${DAYS[dow(d)].slice(0,3)} ${toDate(d).getDate()}<small>${esc(plan(d,'eve'))}</small></div>
    ${m?`<div class="meal" data-meal="${d}"><span class="grip">${ic('grip')}</span><div>${m.p?`<span class="tag ${COVERED.includes(m.p)?'E':''}">${esc(m.p)}</span>`:''}${m.dish?`<div>${m.id?`<a href="${R}${m.id}" target="_blank" rel="noopener" draggable="false">${esc(m.dish)}</a>`:esc(m.dish)}</div>`:''}</div></div>`:'<span class="empty">Open night</span>'}
    <button class="btn" data-a="meal" data-d="${d}">${m?'Change':'Choose'}</button></li>`}).join('')}</ul>
  <p class="fine">Drag a dinner to another night to move it. If that night is taken, the two swap. Dishes are from your Notion recipes and link to them.</p>`;
}
function drawDec(){
  const T=today(),from=d=>{const n=d.done?0:weeksSince(d.added,T);return n>0?`<small>From ${n===1?'last week':n+' weeks ago'}</small>`:''};
  const li=d=>`<li class="${d.done?'done':''}"><button class="tick" data-a="decide" data-id="${esc(d.id)}" aria-label="${d.done?'Reopen':'Decided'}: ${esc(d.title)}"></button><button class="body" data-a="d-open" data-id="${esc(d.id)}"><span>${esc(d.title)}</span>${from(d)}</button><button class="hand" data-a="down" data-id="${esc(d.id)}" aria-label="Moving it forward: ${N[d.owner]}. Tap to switch."><span class="tag ${d.owner}">${N[d.owner]}</span></button><button class="edit" data-a="d-open" data-id="${esc(d.id)}" aria-label="Edit or delete: ${esc(d.title)}">${ic('pen')}</button></li>`;
  const o=S.dec.filter(d=>!d.done),x=S.dec.filter(d=>d.done&&onList(d,T)),old=S.dec.filter(d=>!onList(d,T));
  return `<div class="decs"><div class="bar"><h2>${o.length===1?'1 open decision or project':o.length+' open decisions and projects'}</h2></div>
  <form class="adder" data-f="dec"><input id="dx" aria-label="Decision or project" placeholder="What needs deciding?" maxlength="200" autocomplete="off" required><button class="btn go">Add</button></form>
  <ul class="list">${o.map(li).join('')||'<li class="none">Nothing open.</li>'}</ul>${x.length?`<h3>Decided this week</h3><ul class="list">${x.map(li).join('')}</ul>`:''}${old.length?`<details><summary>Decided earlier (${old.length})</summary><ul class="list">${old.map(li).join('')}</ul></details>`:''}
  <p class="fine">Anything still open carries into the next week. The name is whoever is moving it forward. Tap it to switch.</p></div>`;
}
function decSheet(d){
  if(!d)return gone();
  cur={dec:d.id};
  show(`<form data-f="decedit"><h2 id="dt">Edit decision</h2><label class="f"><b>What</b><input id="tn" value="${esc(d.title)}" required maxlength="200" autocomplete="off"></label>
  <div class="f"><b>Moving it forward</b><div class="chips">${WHO.map(([v,l])=>`<label><input type="radio" name="own" value="${v}" ${d.owner===v?'checked':''}>${l}</label>`).join('')}</div></div>
  <button class="btn go">Save</button><button type="button" class="btn bad" data-a="d-del">Delete</button></form>`);
}

function cats(fed,by){
  const cat=(x,f)=>`<g transform="translate(${x} 0)"><path fill="${f}" d="M6 74C4 44 8 34 14 8q1-4 5 0l15 14q11-3 22 0L71 8q4-4 5 0c6 26 10 36 8 66Z"/><path fill="#0002" d="M60 74c8-16 9-34 4-51L71 8q4-4 5 0c6 26 10 36 8 66Z"/><g fill="none" stroke="#321a44" stroke-width="3" stroke-linecap="round">${fed?'<path d="M22 44q7 7 14 0M54 44q7 7 14 0"/>':'<circle cx="29" cy="44" r="5.5" fill="#321a44"/><circle cx="61" cy="44" r="5.5" fill="#321a44"/>'}<path d="M40 57q5 5 5 0q0 5 5 0"/><path d="M8 55l-7-2M8 61l-7 2M82 55l7-2M82 61l7 2" stroke-width="2"/></g><path fill="#321a44" d="M41 52h8l-4 5z"/></g>`;
  return `<span>${fed?`Cats fed by ${N[by]}`:'Cats not fed yet'}</span><svg viewBox="0 0 196 74" role="img" aria-label="Two cats, ${fed?'fed and content':'waiting for food'}">${cat(2,'#ffc48a')}${cat(102,'#b9c6ff')}</svg>`;
}
function draw(){
  if(!me()||!store.s.session)return gate();
  // Leaving a box saves it. Do that before the box is replaced, or its text goes with it.
  if(document.activeElement?.dataset.slot)document.activeElement.blur();
  document.body.classList.remove('out');stale=false;
  const T=today(),w=weekOf(ui.tab==='week'||ui.tab==='meals'?ui.date:T),end=add(w,6);
  $('#head').textContent=`${nice(w)} – ${w.slice(0,7)===end.slice(0,7)?toDate(end).getDate():nice(end)}`;
  const f=S.tasks.find(t=>/feed.*cat|^cat food/i.test(t.title)),fl=f&&S.log.find(l=>l.t===f.id&&l.date===T);
  $('#cats').innerHTML=f?cats(!!fl,fl?.by):'';
  $('#nav').innerHTML=[['week','Week','week'],['shop','Shopping','bag'],['meals','Meals','fork'],['dec','Decisions','ask'],['travel','Travel','trip']].map(([k,l,i])=>`<button data-a="tab" data-t="${k}" ${ui.tab===k?'aria-current="page"':''}>${ic(i)}${l}</button>`).join('');
  $('#as').innerHTML=['J','E'].map(p=>`<button class="${p}" data-a="who" data-p="${p}" aria-pressed="${ui.show.includes(p)}">${N[p]}</button>`).join('');
  $('#as').style.visibility=ui.tab==='week'||ui.tab==='travel'?'':'hidden';
  const main=$('#main'),kept=[...main.querySelectorAll('input,select')].map(e=>[e.id,e.value]),on=main.contains(document.activeElement)&&document.activeElement.id,older=main.querySelector('details')?.open;
  main.innerHTML={week:drawWeek,shop:drawShop,meals:drawMeals,dec:drawDec,travel:drawTravel}[ui.tab]();
  main.querySelectorAll('textarea').forEach(fit);if(older&&main.querySelector('details'))main.querySelector('details').open=true;
  for(const[id,v]of kept){const e=document.getElementById(id);if(e&&(!e.options||[...e.options].some(o=>o.value===v)))e.value=v}
  if(on)document.getElementById(on)?.focus({preventScroll:true});
}

/* Sheets */
const dlg=$('#dlg');let cur;
const show=h=>{dlg.innerHTML=h+'<button class="x" type="button" data-a="close" aria-label="Close">×</button>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
function sheet(o){
  if(!o.t)return gone();
  cur=o;const t=find(o.id),T=today(),w=weekOf(o.date),back=o.owner!==t.owner,once=!t.rep,daily=isDaily(t),to=other(o.owner);
  const days=[...Array(7)].map((_,i)=>add(w,i)).filter(d=>d>=T);
  show(`<div><h2 id="dt">${esc(t.title)}</h2><p>${repText(t.rep)}. ${back?`${N[o.owner]} is covering for ${N[t.owner]} this week.`:t.health?'Jacob’s health.':`${N[t.owner]}’s.`}</p>
  <div class="acts">${o.ready?'<button class="btn go" data-a="s-done">Mark done</button>':''}${t.health?'':`<button class="btn" data-a="s-hand">${back?`Give back to ${N[t.owner]}`:`Hand to ${N[to]}${once?'':' this week'}`}</button>`}
  ${daily?'':`<div class="two"><button class="btn" data-a="s-move" data-d="${add(o.date,1)}">${o.date===T?'Tomorrow':'A day later'}</button><button class="btn" data-a="s-push" ${o.ready?'':'disabled'}>Next week</button></div>`}</div>
  ${daily?'':`<div class="f"><b>Move to</b><div class="chips">${days.map(d=>`<button data-a="s-move" data-d="${d}" aria-pressed="${d===o.date}">${DAYS[dow(d)].slice(0,3)} ${toDate(d).getDate()}</button>`).join('')}</div></div>`}
  <button class="btn" data-a="s-edit">Edit name, owner or repeat</button></div>`);
}
function form(t){
  const add=!t.id,r=t.rep,k=r?(PRE.some(p=>p[0]===r.u+r.n)?r.u+r.n:'x'):'w1',due=later(t.moves[t.orig]||t.orig,today());cur={edit:t.id,due};
  show(`<form data-f="task"><h2 id="dt">${add?'Add a task':'Edit task'}</h2>
  <label class="f"><b>What</b><input id="tn" value="${esc(t.title)}" ${add&&!t.health?'list="old"':''} required maxlength="200" autocomplete="off"></label>
  <div class="f"><b>${add?'Who':'Usually done by'}</b><div class="chips">${['J','E','H'].map(p=>`<label><input type="radio" name="own" value="${p}" ${lane(t.owner,t.health)===p?'checked':''}>${N[p]}</label>`).join('')}</div></div>
  <label class="f"><b>${add?'Day':'Next due'}</b><input type="date" id="td" value="${due}" min="${today()}" required></label>
  <label class="sw">Keep repeating<input type="checkbox" id="tr" ${r?'checked':''}></label>
  <div class="f" id="rp"><div class="chips">${PRE.map(([v,l])=>`<label><input type="radio" name="rep" value="${v}" ${k===v?'checked':''}>${l}</label>`).join('')}</div>
  <div class="two" id="cx"><input id="rn" type="number" min="1" max="52" value="${r?.n||3}" aria-label="How many"><select id="ru" aria-label="Unit"><option value="d" ${r?.u==='d'?'selected':''}>days</option><option value="w" ${!r||r.u==='w'?'selected':''}>weeks</option><option value="m" ${r?.u==='m'?'selected':''}>months</option></select></div></div>
  <p id="rh"></p><button class="btn go">${add?'Add':'Save'}</button>${add?'':'<button type="button" class="btn bad" data-a="del">Delete task</button>'}</form>`);
  hint();if(add)$('#tn').focus();
}
const readRep=()=>{if(!$('#tr').checked)return null;const v=$('[name=rep]:checked').value;return v==='x'?{n:Math.max(1,+$('#rn').value||1),u:$('#ru').value}:{u:v[0],n:+v.slice(1)}};
function hint(){
  if(!$('#tr'))return;const r=readRep(),d=$('#td').value;$('#rp').hidden=!r;$('#cx').hidden=!r||$('[name=rep]:checked').value!=='x';
  $('#rh').textContent=!r?'Goes away once it’s done.':isDaily({rep:r})?'Shows up every day. A missed day doesn’t carry over.':isWeekly({rep:r})?`Comes back every ${d?DAYS[dow(d)]:'week'}.`:`Comes back ${repText(r).slice(6)} after it’s done.`.replace('back month','back a month').replace('back week','back a week');
}
function meal(d,p){
  const m=S.meals[d],sel=p||m?.p;cur={d,p:sel};
  show(`<div><h2 id="dt">Dinner, ${DAYS[dow(d)]}</h2><div class="f"><b>Protein</b><div class="chips">${Object.keys(DISHES).map(x=>`<button data-a="prot" data-p="${x}" aria-pressed="${x===sel}">${x}</button>`).join('')}</div></div>
  ${DISHES[sel]?`<div class="f dishes"><b>From your recipes</b><div>${DISHES[sel].map((x,i)=>`<button data-a="dish" data-i="${i}" aria-pressed="${m?.dish===x[0]}">${esc(x[0])}</button>`).join('')}<button data-a="dish" data-i="-1">Just ${sel.toLowerCase()}, decide later</button></div></div>`:''}
  <div class="f"><b>Not cooking</b><div class="chips">${COVERED.map(x=>`<button data-a="cover" data-p="${x}" aria-pressed="${x===sel}">${x}</button>`).join('')}</div></div>
  ${m?`<div class="two">${!m.p||COVERED.includes(m.p)?'':`<button class="btn" data-a="mshop">Add ${esc(m.p.toLowerCase())} to shopping</button>`}<button class="btn bad" data-a="mclear">Clear this night</button></div>`:''}</div>`);
}
const HOW='On a computer, open Google Calendar, then Settings. Pick your calendar on the left, scroll to “Integrate calendar”, and copy “Secret address in iCal format”.';
function calSheet(){
  const line=p=>{const st=cal.status[p];return`<li style="grid-template-columns:1fr auto"><div class="body">${N[p]}’s Google Calendar<small>${st==='ok'?'Showing':st?'Can’t be read right now. If this lasts, remove it and add the link again.':'Not added yet'}</small></div>${st&&p===me()?'<button class="btn" data-a="uncal">Remove</button>':''}</li>`};
  show(`<div><h2 id="dt">Calendars and account</h2><p>Activities fill in each day and evening. You can reword them there, and that never changes your calendar.</p><ul class="list">${line('J')}${line('E')}</ul>
  ${cal.status[me()]?'':`<form class="f" data-f="cal"><b>Add your calendar</b><p>${HOW} Anyone with that link can read your calendar, so paste it only here.</p><input id="cl" type="url" aria-label="Secret address in iCal format" placeholder="Paste the secret address" autocomplete="off" required><button class="btn go">Add my calendar</button></form>`}
  <p>Signed in as ${N[me()]}${store.s.session?.email?`, ${esc(store.s.session.email)}`:''}.</p><div class="two"><button class="btn" data-a="copy">Save a copy</button><button class="btn" data-a="out">Sign out</button></div></div>`);
}

/* Actions */
const occ=el=>{const[id,orig,date,owner]=el.closest('[data-occ]').dataset.occ.split('|');const t=find(id);return{id,orig,date,owner,ready:!el.closest('[data-occ]').querySelector('.tick').disabled,t}};
const added=(title,k)=>`${title} added ${k==='H'?'to':'for'} ${N[k]}.`;
function doDone(o){o=live(o);if(o)act(`${o.t.title}: done.${o.date>today()?' Counted for today.':''}`,()=>finish(o.t,today(),me(),S.log))}
function doHand(o,to){o=live(o);if(o)act(!o.t.rep?`${o.t.title} is now ${N[to]}’s.`:to===o.t.owner?`${o.t.title} is back with ${N[to]}.`:`${o.t.title}: ${N[to]} has it this week only.`,()=>handTo(o.t,o.orig,o.date,to))}
function doMove(o,date,owner){
  o=live(o);if(!o)return;
  if(o.t.health&&owner==='E')return toast('Health tasks stay with Jacob.');
  const t=o.t,sameDay=!date||date===o.date,sameWho=!owner||owner===o.owner;
  if(sameDay&&sameWho)return;
  if(!sameDay&&isDaily(t)){if(sameWho)return toast('Daily tasks stay on every day.');return doHand(o,owner)}
  if(!sameDay&&date<today())return toast('That day has already passed.');
  if(sameDay)return doHand(o,owner);
  act(`${t.title} moved to ${DAYS[dow(date)]}${sameWho?'':', with '+N[owner]}.`,()=>{if(t.rep)t.moves[o.orig]=date;else t.orig=date;if(!sameWho)handTo(t,o.orig,date,owner)});
}
function moveMeal(from,to){
  if(from===to)return;if(to<today())return toast('That night has already passed.');
  const a=S.meals[from],b=S.meals[to];if(!a)return gone();
  act(b?`${DAYS[dow(from)]} and ${DAYS[dow(to)]} dinners swapped.`:`${a.dish||a.p} moved to ${DAYS[dow(to)]}.`,()=>{S.meals[to]=a;if(b)S.meals[from]=b;else delete S.meals[from]});
}
// Follows the device until someone taps the button. The choice is kept per device, apart from the household data.
const MODE=document.body;
$('#mode').innerHTML=ic('moon')+ic('sun');
const isDark=()=>{const c=getComputedStyle(MODE).colorScheme;return c==='dark'||c!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches};
const A={
mode:()=>{const m=isDark()?'light':'dark';MODE.dataset.look=m;try{localStorage.setItem('jezera-mode',m)}catch{}},
peek:e=>{const d=e.dataset.d;ui.peek=ui.peek.includes(d)?ui.peek.filter(x=>x!==d):[...ui.peek,d];draw();$(`button[data-a="peek"][data-d="${d}"]`).focus({preventScroll:true})},
tab:e=>{ui.tab=e.dataset.t;draw();scrollTo(0,0)},who:e=>{ui.show=ui.show.length>1?[other(e.dataset.p)]:['J','E'];draw()},view:e=>{ui.view=e.dataset.v;draw()},
shift:e=>{ui.date=add(ui.date,+e.dataset.n);draw()},now:()=>{ui.date=today();draw()},pick:e=>{ui.date=e.dataset.d;draw()},
tick:e=>doDone(occ(e)),untick:e=>{const l=S.log.find(x=>x.id===e.dataset.id);if(!l)return gone();act(`${l.title}: back on the list.`,()=>unfinish(find(l.t),l,S.log))},
open:e=>sheet(occ(e)),hand:e=>{const o=occ(e);doHand(o,other(o.owner))},close:()=>dlg.close(),
's-done':()=>{dlg.close();doDone(cur)},'s-hand':()=>{dlg.close();doHand(cur,other(cur.owner))},'s-move':e=>{dlg.close();doMove(cur,e.dataset.d)},
's-push':()=>{dlg.close();const o=live(cur);if(o)act(`${o.t.title} pushed to next week.`,()=>pushWeek(o.t,today()))},'s-edit':()=>{const o=live(cur);o?form(o.t):dlg.close()},new:e=>form({title:'',...fromLane(e.dataset.p),orig:e.dataset.d,moves:{},rep:null}),
del:()=>{const t=find(cur.edit);dlg.close();if(!t)return gone();act(`${t.title} deleted.`,()=>S.tasks.splice(S.tasks.indexOf(t),1))},
undo:()=>{const c=hist.pop();if(!c)return;if(!undo(store.s.local,c))return toast('That has changed since, so it can’t be undone.');store.save();load();draw();toast('Undone.');send()},
buy:e=>{const i=S.shop.find(x=>x.id===e.dataset.id);if(!i)return gone();act(i.done?`${i.text} is back on the list.`:`Got ${i.text.toLowerCase()}.`,()=>i.done=!i.done)},
unshop:e=>{const i=S.shop.find(x=>x.id===e.dataset.id);if(!i)return gone();act(`${i.text} removed.`,()=>S.shop.splice(S.shop.indexOf(i),1))},
clear:()=>act('Bought items cleared.',()=>S.shop=S.shop.filter(i=>!i.done)),
't-tick':e=>{const i=trip(e.dataset.id);if(!i)return gone();act(i.done?`${i.text}: back on the list.`:`${i.text}: done.`,()=>i.done=!i.done)},
't-who':e=>{const i=trip(e.dataset.id),v=e.dataset.v,off=i?.who===v;if(!i)return gone();act(off?`${i.text}: nobody picked.`:`${i.text} is ${N[v]}’s.`,()=>i.who=off?'':v)},
't-set':e=>{const v=e.dataset.v,t=ui.trip;if(N[v])t.who=t.who===v?'':v;else t.keep=v==='keep';draw()},
't-open':e=>tripSheet(trip(e.dataset.id)),
't-del':()=>{const i=trip(cur.trip);dlg.close();if(!i)return gone();act(`${i.text} removed.`,()=>S.travel.splice(S.travel.indexOf(i),1))},
't-new':()=>act('Ready for the next trip.',()=>S.travel=S.travel.filter(i=>i.keep).map(i=>({...i,done:false}))),
decide:e=>{const d=S.dec.find(x=>x.id===e.dataset.id);if(!d)return gone();act(d.done?'Reopened.':'Marked as decided.',()=>{d.done=!d.done;d.doneOn=d.done?today():null})},
'd-open':e=>decSheet(S.dec.find(x=>x.id===e.dataset.id)),
'd-del':()=>{const d=S.dec.find(x=>x.id===cur.dec);dlg.close();if(!d)return gone();act(`${d.title} deleted.`,()=>S.dec.splice(S.dec.indexOf(d),1))},
down:e=>{const d=S.dec.find(x=>x.id===e.dataset.id);if(!d)return gone();act(`${N[other(d.owner)]} is moving this forward.`,()=>d.owner=other(d.owner))},
meal:e=>meal(e.dataset.d),meals:e=>{const d=e.dataset.d;ui.tab='meals';if(d)ui.date=d;draw();const b=d&&$(`.nights [data-d="${d}"]`);if(b){b.scrollIntoView({block:'center'});b.focus({preventScroll:true})}else scrollTo(0,0)},prot:e=>meal(cur.d,e.dataset.p),
dish:e=>{const x=DISHES[cur.p][e.dataset.i],c=cur;dlg.close();act(`${DAYS[dow(c.d)]}: ${x?x[0]:c.p.toLowerCase()}.`,()=>S.meals[c.d]=x?{p:c.p,dish:x[0],id:x[1]}:{p:c.p})},
cover:e=>{const c=cur,p=e.dataset.p;dlg.close();act(`${DAYS[dow(c.d)]}: ${p.toLowerCase()}.`,()=>S.meals[c.d]={p})},
mclear:()=>{const c=cur;dlg.close();act('Night cleared.',()=>delete S.meals[c.d])},
mshop:()=>{const p=S.meals[cur.d]?.p;dlg.close();if(!p)return gone();act(`${p} added to shopping.`,()=>S.shop.push({id:newId(),text:p,aisle:p==='Eggs'?'Dairy':p.startsWith('Beans')?'Pantry':'Protein'}))},
fill:()=>act('Open nights proposed. Change any you like.',()=>{const w=weekOf(ui.date);for(let i=0;i<7;i++){const d=add(w,i);if(S.meals[d]||d<today())continue;
  const week=[...Array(7)].map((_,j)=>S.meals[add(w,j)]?.p),near=[S.meals[add(d,-1)]?.p,S.meals[add(d,1)]?.p],cnt=p=>week.filter(x=>x===p).length+(near.includes(p)?1:0);
  const best=Math.min(...Object.keys(DISHES).map(cnt)),ps=Object.keys(DISHES).filter(p=>cnt(p)===best),p=ps[Math.floor(Math.random()*ps.length)],x=DISHES[p][Math.floor(Math.random()*DISHES[p].length)];S.meals[d]=x?{p,dish:x[0],id:x[1]}:{p}}}),
cals:calSheet,
uncal:async()=>{dlg.close();try{await store.setCalendar('');await loadCal(1);toast('Your calendar was removed.')}catch{toast('No connection. Try again in a moment.')}},
copy:()=>{const f=new File([JSON.stringify(S,null,1)],`jezera-os-${today()}.json`,{type:'application/json'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f]}).catch(()=>{});
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)},
out:async()=>{dlg.close();await send();if(store.waiting())return toast('You’re offline with changes that haven’t been sent. Try again once you’re connected.');await store.signOut();hist=[];cal={events:[],status:{},at:0};calTry=0;load();gate()}};
let quiet=0;
document.addEventListener('click',e=>{if(Date.now()<quiet){e.preventDefault();e.stopPropagation();return}
  const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b);else if(e.target===dlg)dlg.close()});
document.addEventListener('input',e=>{if(dlg.contains(e.target))hint();if(e.target.dataset.slot)fit(e.target)});
document.addEventListener('change',e=>{const{slot:k,d}=e.target.dataset;if(!k)return;const v=e.target.value.trim();
  if(k==='din')return act(v?`${DAYS[dow(d)]} dinner: ${v}.`:`${DAYS[dow(d)]} dinner cleared.`,()=>{if(v)S.meals[d]=typedMeal(v);else delete S.meals[d]},1);
  act(`${DAYS[dow(d)]} ${k==='eve'?'evening':'daytime'} ${v?'updated':'cleared'}.`,()=>{const p={...S.plans[d]};if(v===calText(d,k))delete p[k];else p[k]={text:v,cal:JSON.parse(e.target.dataset.cal)};S.plans[d]=p},1)});
document.addEventListener('keydown',e=>{const t=e.target;if(!t.dataset?.slot)return;
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();t.blur()}if(e.key==='Escape'){t.value=plan(t.dataset.d,t.dataset.slot);t.dataset.cal=seen(t.dataset.d,t.dataset.slot);fit(t);t.blur()}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.dataset.f;
  if(f==='shop'){const aisle=e.target.dataset.k,q=$('#add-'+aisle),text=q.value.trim();if(!text)return q.focus();q.value='';act(`${text} added.`,()=>S.shop.push({id:newId(),text,aisle}))}
  if(f==='trip'){const q=$('#tx'),text=q.value.trim(),{who,keep}=ui.trip;if(!text)return q.focus();q.value='';act(`${text} added ${keep?'for every trip':'for this trip'}.`,()=>S.travel.push({id:newId(),text,who,keep}))}
  if(f==='tripedit'){const text=$('#tn').value.trim(),keep=$('[name=keep]:checked').value==='keep',i=trip(cur.trip);if(!text)return;dlg.close();if(!i)return gone();act(`${text} saved.`,()=>Object.assign(i,{text,keep}))}
  if(f==='decedit'){const title=$('#tn').value.trim(),owner=$('[name=own]:checked').value,d=S.dec.find(x=>x.id===cur.dec);if(!title)return;dlg.close();if(!d)return gone();act(`${title} saved.`,()=>Object.assign(d,{title,owner}))}
  if(f==='in')return signIn(e.target);
  if(f==='cal')return addCal($("#cl").value.trim());
  if(f==='dec'){const title=$('#dx').value.trim();if(!title)return;$('#dx').value='';act('Added.',()=>S.dec.push({id:newId(),title,owner:me(),added:today()}));$('#dx').focus()}
  if(f==='task'){const title=$('#tn').value.trim(),rep=readRep(),orig=$('#td').value,k=$('[name=own]:checked').value,id=cur.edit,due=cur.due,t=id&&find(id);if(!title)return;dlg.close();if(id&&!t)return gone();
    // A new name alone leaves this week's move or handover in place.
    const v={title};if(!t||orig!==due||canon(rep)!==canon(t.rep))Object.assign(v,{rep,orig,dow:dow(orig),moves:{},hand:{}});if(!t||k!==lane(t.owner,t.health))Object.assign(v,fromLane(k),{hand:{}});
    act(id?`${title} saved.`:added(title,k),()=>t?Object.assign(t,v):S.tasks.push({id:newId(),...v}))}
  if(f==='quick'){const k=e.target.dataset.k,q=$('#q'+k),title=q.value.trim(),v=$('#r'+k).value,orig=e.target.dataset.date;if(!title)return q.focus();
    q.value='';$('#r'+k).value='';act(added(title,k),()=>S.tasks.push({id:newId(),title,rep:v?{u:v[0],n:+v.slice(1)}:null,orig,dow:dow(orig),...fromLane(k),moves:{},hand:{}}))}});
addEventListener('resize',()=>{document.querySelectorAll('[data-slot]').forEach(fit);});

/* Drag: mouse moves it right away, touch holds first so scrolling still works */
let drag=null,swipe=null;
const at=(x,y)=>document.elementFromPoint(x,y)?.closest('[data-drop]');
function aim(){const o=at(drag.px,drag.py);if(o!==drag.over){drag.over?.classList.remove('over');o?.classList.add('over');drag.over=o}}
// Holding near the top or bottom keeps scrolling until you move away or let go.
function edge(){const n=drag.py<70?-7:drag.py>innerHeight-90?7:0;if(n){scrollBy(0,n);aim()}}
function lift(){const r=drag.el.getBoundingClientRect(),g=drag.el.cloneNode(true);g.classList.add('ghost');if(drag.el.closest('.week'))g.style.cssText+='grid-template-columns:32px 1fr;';
  g.style.width=r.width+'px';g.style.left=r.left+'px';g.style.top=r.top+'px';(drag.el.closest('.week')||document.body).append(g);
  drag.dx=drag.x-r.left;drag.dy=drag.y-r.top;drag.g=g;drag.on=1;drag.px=drag.x;drag.py=drag.y;drag.sc=setInterval(edge,16);drag.el.classList.add('lift');document.body.classList.add('dragging');navigator.vibrate?.(12)}
function drop(ok){if(!drag)return;clearTimeout(drag.tm);clearInterval(drag.sc);const d=drag;drag=null;if(!d.on)return;
  d.g.remove();d.el.classList.remove('lift');document.body.classList.remove('dragging');d.over?.classList.remove('over');quiet=Date.now()+350;settle();
  if(ok&&d.over)d.meal?moveMeal(d.meal,d.over.dataset.date):doMove(d.o,d.over.dataset.date,d.over.dataset.owner)}
document.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-occ],[data-meal]');if(!el||e.button||e.target.closest('.tick,.hand'))return;
  drag={el,meal:el.dataset.meal,o:el.dataset.occ&&occ(el),x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'&&!e.target.closest('.grip'),id:e.pointerId};if(drag.touch)drag.tm=setTimeout(()=>drag&&lift(),280)});
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const far=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
  if(!drag.on){if(drag.touch){if(far>9)drop();return}if(far<6)return;lift()}
  drag.g.style.left=e.clientX-drag.dx+'px';drag.g.style.top=e.clientY-drag.dy+'px';
  drag.px=e.clientX;drag.py=e.clientY;aim()});
document.addEventListener('pointerup',()=>drop(1));document.addEventListener('pointercancel',()=>drop());
document.addEventListener('keydown',e=>{if(e.key==='Escape')drop()});
document.addEventListener('touchmove',e=>{if(drag?.on)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(drag)e.preventDefault()});
$('#main').addEventListener('touchstart',e=>{swipe=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
$('#main').addEventListener('touchend',e=>{const s=swipe,t=e.changedTouches[0];swipe=null;if(!s||ui.tab!=='week'||view()!=='day'||Date.now()<quiet)return;
  const x=t.clientX-s.x;if(Math.abs(x)>70&&Math.abs(t.clientY-s.y)<45){ui.date=add(ui.date,x<0?1:-1);quiet=Date.now()+350;draw()}},{passive:true});

/* Signing in */
const WRONG={wrong:'That email and password don’t match.',stranger:'This account isn’t one of the two for this app.'};
function gate(note=''){
  document.body.classList.add('out');dlg.close();$('#net').textContent='';$('#head').textContent='Sign in';
  // No shared list to sign in to yet, so don't ask anyone for a password.
  if(!URL_BASE&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){$('#head').textContent='Almost ready';$('#main').innerHTML='<p>The shared list isn’t connected yet, so nobody can sign in.</p>';return}
  if(!$('.in'))$('#main').innerHTML=`<form class="in" data-f="in"><label class="f"><b>Email</b><input id="em" name="email" type="email" autocomplete="username" autocapitalize="none" required></label><label class="f"><b>Password</b><input id="pw" name="password" type="password" autocomplete="current-password" required></label><p role="alert"></p><button class="btn go">Sign in</button><p>You stay signed in on this device.</p></form>`;
  $('.in [role=alert]').textContent=note;
}
async function signIn(f){
  const b=f.querySelector('.btn');b.disabled=true;b.textContent='Signing in…';
  try{await store.signIn($('#em').value.trim(),$('#pw').value);await store.sync().catch(()=>{});load();ui.date=today();draw();loadCal(1)}
  catch(e){gate(WRONG[e.message]||'No connection. Try again in a moment.');b.disabled=false;b.textContent='Sign in'}
}

/* Calendars: read when the app opens and every 15 minutes while it's on screen. After a failure, wait a minute. */
let calTry=0;
try{cal=JSON.parse(localStorage.getItem('jezera-events'))||cal}catch{}
async function loadCal(now){
  if(!now&&(Date.now()-cal.at<9e5||Date.now()-calTry<6e4))return;const mine=calTry=Date.now(),was=canon([cal.events,cal.status]);
  try{const w=weekOf(today()),x=await store.events(add(w,-7),add(w,62),Intl.DateTimeFormat().resolvedOptions().timeZone);if(calTry!==mine)return;cal={...x,at:Date.now()};localStorage.setItem('jezera-events',JSON.stringify(cal))}catch{return}
  if(canon([cal.events,cal.status])!==was)refresh();
}
async function addCal(link){
  if(!link.startsWith('https://calendar.google.com/calendar/ical/'))return toast('That isn’t the secret address. It starts with https://calendar.google.com/calendar/ical/');
  try{await store.setCalendar(link)}catch{return toast('Couldn’t save that link. Try again in a moment.')}
  dlg.close();await loadCal(1);toast(cal.status[me()]==='ok'?'Your calendar is showing.':'Saved, but the calendar can’t be read yet. Check the link.');
}

/* Staying in step with the other phone */
let stale=false,down=false,active=Date.now(),last=0,day=today();
const busy=()=>down||drag||$('#main').contains(document.activeElement)&&document.activeElement.matches('input,textarea,select');
// New data shows right away, unless that would pull the page out from under a finger, a drag or someone typing.
function refresh(){load();if(busy())stale=true;else draw()}
const news=()=>{if(store.s.fresh){store.s.fresh=false;refresh()}};
const settle=()=>setTimeout(()=>{if(stale&&!busy())draw()},300);
async function send(){
  last=Date.now();
  try{const r=await store.sync();news();$('#net').textContent='';if(r.refused)toast('One change couldn’t be saved, so it was put back.')}
  catch(e){
    news();
    if(e instanceof SignedOut)return gate('Please sign in again. Nothing was lost.');
    if(!(e instanceof Offline))throw e;$('#net').textContent=store.waiting()?'Offline, saved':'Offline';
  }
}
function tick(){
  if(document.hidden||!store.s.session)return;
  if(today()!==day){if(ui.date===day)ui.date=today();day=today();ui.peek=[];refresh()}
  if(stale)settle();
  // Every 5 seconds while someone is using it, every 20 when it's just sitting open.
  if(Date.now()-last>(Date.now()-active<12e4?4900:19900))send();
  loadCal();
}
setInterval(tick,1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(document.activeElement?.dataset.slot)document.activeElement.blur()}else{active=Date.now();last=0;tick()}});
// Another tab on this device signed out, switched person, or saved the list.
addEventListener('storage',e=>{
  if(e.key==='jezera-session'&&!e.newValue)return location.reload();if(e.key!=='jezera-data'||!e.newValue)return;
  if(JSON.parse(localStorage.getItem('jezera-session'))?.uid!==store.s.session?.uid)return location.reload();
  store.adopt();store.save();news();
});
addEventListener('online',()=>{last=0;tick()});
document.addEventListener('pointerdown',()=>{down=true;active=Date.now()},true);
for(const n of['pointerup','pointercancel'])document.addEventListener(n,()=>setTimeout(()=>{down=false;settle()},50),true);
document.addEventListener('keydown',()=>active=Date.now(),true);
document.addEventListener('focusout',settle);

load();draw();document.fonts?.ready.then(()=>document.querySelectorAll('[data-slot]').forEach(fit));if(store.s.session){send();loadCal()}
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.search==='?offline'))navigator.serviceWorker.register('sw.js').catch(()=>{});
