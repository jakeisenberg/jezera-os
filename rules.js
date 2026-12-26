/* Repeat rules only: no screen code, so the real app and a later widget can share them.
   Dates are 'YYYY-MM-DD' local strings. A chore keeps one open copy (orig), so it can never pile up. */
const pad=n=>String(n).padStart(2,'0');
const toDate=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const fmt=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const add=(s,n)=>{const d=toDate(s);d.setDate(d.getDate()+n);return fmt(d)};
const addMonths=(s,n)=>{const d=toDate(s),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);
  d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return fmt(d)};
const dow=s=>(toDate(s).getDay()+6)%7;                       // Monday = 0
const spot=d=>(d+1)%7;                                       // place in a week that starts on Sunday
const weekOf=s=>add(s,-spot(dow(s)));
const daysBetween=(a,b)=>Math.round((toDate(b)-toDate(a))/864e5);
const later=(a,b)=>a>b?a:b;
const isDaily=t=>!!t.rep&&t.rep.u==='d'&&t.rep.n===1;
const isWeekly=t=>!!t.rep&&t.rep.u==='w'&&t.rep.n===1;

// An open decision carries into every new week. A decided one leaves the list when that week ends.
const weeksSince=(d,today)=>daysBetween(weekOf(d),weekOf(today))/7;
const onList=(d,today)=>!d.done||weeksSince(d.doneOn,today)<=0;

// Weekly chores return to their usual day. Longer ones count from the day they were done.
function nextDate(t,after){
  if(!t.rep)return null;
  if(isWeekly(t)){let d=add(after,1);while(dow(d)!==t.dow)d=add(d,1);return d}
  return t.rep.u==='m'?addMonths(after,t.rep.n):add(after,t.rep.n*(t.rep.u==='w'?7:1));
}
const handKey=(t,orig,date)=>isDaily(t)?weekOf(date):orig;
const ownerOf=(t,orig,date)=>t.hand[handKey(t,orig,date)]||t.owner;

// Everything still to do for one chore between two dates.
function openCopies(t,from,to,today,log){
  const out=[];
  if(isDaily(t)){
    for(let d=later(later(from,today),t.orig);d<=to;d=add(d,1))
      if(!log.some(l=>l.t===t.id&&l.date===d))out.push({t,orig:d,date:d,owner:ownerOf(t,d,d),late:0,ready:d===today});
    return out;
  }
  let orig=t.orig,first=true;
  for(let i=0;orig&&i<400;i++){
    const plan=t.moves[orig]||orig,date=first?later(plan,today):plan;
    if(date>to&&orig>to)break;
    if(date>=from&&date<=to)out.push({t,orig,date,owner:ownerOf(t,orig,date),late:first&&plan<today?daysBetween(plan,today):0,ready:first});
    orig=nextDate(t,isWeekly(t)?later(orig,date):date);first=false;
  }
  return out;
}
// The id names the copy that was done, so two people finishing the same one at once make one entry, not two.
function finish(t,today,by,log){
  const orig=isDaily(t)?today:t.orig,owner=ownerOf(t,orig,today);
  const entry={id:t.id+'@'+orig,t:t.id,title:t.title,date:today,owner,by,health:!!t.health,back:{orig:t.orig,moves:{...t.moves},hand:{...t.hand}}};
  if(!isDaily(t)){
    const plan=t.moves[orig]||orig;
    t.orig=nextDate(t,isWeekly(t)?later(later(orig,plan),today):today);
    delete t.moves[orig];delete t.hand[orig];
  }
  const i=log.findIndex(l=>l.id===entry.id);if(i<0)log.push(entry);else log[i]=entry;
  return entry;
}
function unfinish(t,entry,log){
  if(t&&!isDaily(t))Object.assign(t,entry.back);
  log.splice(log.indexOf(entry),1);
}
// Push to next week: same usual day for weekly chores, a week later for the rest. Any handover ends.
function pushWeek(t,today){
  const now=later(t.moves[t.orig]||t.orig,today);delete t.hand[t.orig];
  if(isWeekly(t)){delete t.moves[t.orig];t.orig=add(weekOf(now),7+spot(t.dow))}
  else t.moves[t.orig]=add(now,7);
}
function handTo(t,orig,date,who){
  if(!t.rep){t.owner=who;return}
  const k=handKey(t,orig,date);if(who===t.owner)delete t.hand[k];else t.hand[k]=who;
}

export{pad,toDate,fmt,add,addMonths,dow,spot,weekOf,daysBetween,later,isDaily,isWeekly,weeksSince,onList,nextDate,handKey,ownerOf,openCopies,finish,unfinish,pushWeek,handTo};
