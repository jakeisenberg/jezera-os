// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-purple; icon-glyph: calendar-alt;

/* Jezera OS widget. Made by widget/build.mjs from the app's own code: change that, not this. */
const URL_BASE='https://zlxwexdvanvwtdkcdyrq.supabase.co',KEY='sb_publishable_FSMcY_az5JJecl3roqMDVA_v4HGY6NE'; // The key is meant to be public: it opens nothing without one of your two sign-ins.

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

/* Keeps two phones in step. No network and no screen code here.
   Everything in the house is a row: a key like 'task/a00' and its contents as text.
   "local" is what this phone shows. "base" is what the server last confirmed.
   Whatever differs between them hasn't been sent yet. */
const LISTS={task:'tasks',log:'log',shop:'shop',dec:'dec',trip:'travel'},DAYS={meal:'meals',plan:'plans'},SETS=['dishes','icons'];

// Fields in a fixed order, because the database hands them back in its own.
const canon=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
// Starts with the time, so sorting by id keeps lists in the order things were added.
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7).padEnd(5,'0');

function toRows(S){
  const m=new Map();
  for(const k in LISTS)for(const{id,...x}of S[LISTS[k]])m.set(k+'/'+id,canon(x));
  for(const k in DAYS)for(const d in S[DAYS[k]])if(Object.keys(S[DAYS[k]][d]).length)m.set(k+'/'+d,canon(S[DAYS[k]][d]));
  for(const k of SETS)if(S[k]?.length)m.set('set/'+k,canon({list:S[k]}));
  return m;
}
function fromRows(m){
  const S={tasks:[],log:[],shop:[],dec:[],travel:[],meals:{},plans:{},dishes:[],icons:[]};
  for(const key of[...m.keys()].sort()){
    const i=key.indexOf('/'),k=key.slice(0,i),id=key.slice(i+1),x=JSON.parse(m.get(key));
    if(LISTS[k])S[LISTS[k]].push({id,...x});else if(DAYS[k])S[DAYS[k]][id]=x;else if(k==='set'&&SETS.includes(id))S[id]=x.list;
  }
  return S;
}

// What this phone still has to send.
function pending(local,base){
  const out=[];
  for(const[key,v]of local)if(base.get(key)!==v)out.push({key,data:JSON.parse(v),gone:false});
  for(const[key,v]of base)if(!local.has(key))out.push({key,data:JSON.parse(v),gone:true});
  return out;
}
const put=(m,key,v)=>v===undefined?m.delete(key):m.set(key,v);
// Two people changed the same row. Keep both: theirs, plus only the parts of it I changed. If we changed the same part, mine wins.
function both(theirs,old,mine){
  if(theirs===old||mine===undefined||theirs===undefined||old===undefined)return mine;
  const t=JSON.parse(theirs),o=JSON.parse(old),m=JSON.parse(mine);
  for(const k of new Set([...Object.keys(o),...Object.keys(m)]))if(canon(m[k])!==canon(o[k])){if(k in m)t[k]=m[k];else delete t[k]}
  return canon(t);
}
// Rows from the server. A change this phone hasn't sent yet is kept on top of them.
function merge(local,base,rows){
  let changed=false;
  for(const r of rows){
    const now=r.gone?undefined:canon(r.data),mine=local.get(r.key),old=base.get(r.key),next=mine===old?now:both(now,old,mine);
    if(next!==mine){put(local,r.key,next);changed=true}
    put(base,r.key,now);
  }
  return changed;
}
function diff(before,after){
  const out=[];
  for(const key of new Set([...before.keys(),...after.keys()]))if(before.get(key)!==after.get(key))out.push({key,was:before.get(key),now:after.get(key)});
  return out;
}
// One tap. "before" and "after" are what the screen showed, which can be a moment behind this phone's rows,
// so only what the tap itself changed goes in. Returns what undo needs.
function apply(local,before,after){
  return diff(before,after).map(({key,was,now})=>{const had=local.get(key),next=both(had,was,now);put(local,key,next);return{key,was:had,now:next}});
}
// Another tab saved its copy: take that, and keep this tab's own unsent changes on top.
function join(local,base,theirs){
  for(const key of new Set([...local.keys(),...base.keys()]))if(local.get(key)!==base.get(key))put(theirs,key,both(theirs.get(key),base.get(key),local.get(key)));
  return theirs;
}
// All or nothing. False when any of it has changed since.
function undo(local,change){
  if(change.some(c=>local.get(c.key)!==c.now))return false;
  for(const c of change)put(local,c.key,c.was);
  return true;
}
// Check-offs older than a date stay on the server but leave the phone.
function prune(local,base,before){
  for(const[key,v]of local)if(key.startsWith('log/')&&base.get(key)===v&&JSON.parse(v).date<before){local.delete(key);base.delete(key)}
}

/* Signing in, and sending and fetching rows. No screen code here. */

const PAGE=500,KEEP_DAYS=90,ago=days=>new Date(Date.now()-days*864e5).toISOString();
class Offline extends Error{}
class SignedOut extends Error{}

function makeStore({url,key,storage,fetch=globalThis.fetch.bind(globalThis),lock=(_,fn)=>fn()}){
  const read=(k,or)=>{try{return JSON.parse(storage.getItem(k))??or}catch{return or}};
  // A full device can't save, but the app keeps working and sending.
  const write=(k,v)=>{try{storage.setItem(k,v)}catch{}};
  const saved=read('jezera-data',{});
  const s={who:saved.who||null,local:new Map(saved.local),base:new Map(saved.base),cursor:saved.cursor||null,session:saved.who?read('jezera-session',null):null,
    fresh:false}; // fresh: something arrived that the screen hasn't shown yet
  let last='';
  // Nothing is written once this device is signed out, even by another tab that was mid-update.
  const save=()=>{if(!storage.getItem('jezera-session'))return;const x=JSON.stringify({who:s.who,local:[...s.local],base:[...s.base],cursor:s.cursor});if(x!==last)write('jezera-data',last=x)};
  const keep=x=>{s.session=x&&{access:x.access_token,refresh:x.refresh_token,exp:Date.now()+x.expires_in*1000,uid:x.user.id,email:x.user.email};
    x?write('jezera-session',JSON.stringify(s.session)):storage.removeItem('jezera-session')};

  async function send(path,opt={}){
    try{return await fetch(url+path,{...opt,headers:{apikey:key,'Content-Type':'application/json',...opt.headers},signal:AbortSignal.timeout(15000)})}catch{throw new Offline}
  }
  const token=(type,body)=>send('/auth/v1/token?grant_type='+type,{method:'POST',body:JSON.stringify(body)});
  // A renewal can be used only once, so another open tab may have done it already: look at what's saved first.
  const renew=old=>lock('jezera-session',async()=>{
    const x=read('jezera-session',null);if(x&&x.access!==old){s.session=x;return}
    if(!x)throw new SignedOut;
    const r=await token('refresh_token',{refresh_token:x.refresh});
    if(r.ok)return keep(await r.json());
    if(r.status===429||r.status>=500)throw new Offline;
    keep(null);throw new SignedOut;
  });
  async function call(path,opt={}){
    if(!s.session)throw new SignedOut;
    if(s.session.exp-Date.now()<60000)await renew(s.session.access);
    const go=()=>{if(!s.session)throw new SignedOut;return send(path,{...opt,headers:{...opt.headers,Authorization:'Bearer '+s.session.access}})};
    let r=await go();if(r.status===401&&s.session){await renew(s.session.access);r=await go()}
    if(r.status===401)throw new SignedOut;
    if(r.status===429||r.status>=500)throw new Offline;
    return r;
  }

  const post=rows=>call('/rest/v1/items?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});
  const sent=rows=>{for(const r of rows)r.gone?s.base.delete(r.key):s.base.set(r.key,canon(r.data))};
  // Returns how many changes the server refused. Those go back to how they were, so one bad line can't block the rest.
  async function push(){
    const all=pending(s.local,s.base);let refused=0;
    for(let i=0;i<all.length;i+=PAGE){
      const rows=all.slice(i,i+PAGE);if((await post(rows)).ok){sent(rows);continue}
      for(const r of rows){if((await post([r])).ok){sent([r]);continue}refused++;s.fresh=true;const was=s.base.get(r.key);was===undefined?s.local.delete(r.key):s.local.set(r.key,was)}
    }
    return refused;
  }
  async function pull(){
    let from=s.cursor?new Date(Date.parse(s.cursor)-10000).toISOString():null;const first=!from&&!s.base.size;
    for(;;){
      const r=await call('/rest/v1/items?select=key,data,gone,changed&order=changed.asc&limit='+PAGE+(from?'&changed=gte.'+encodeURIComponent(from):'')+(first?'&gone=is.false':''));
      if(!r.ok)throw new Offline;
      const rows=await r.json();if(merge(s.local,s.base,rows))s.fresh=true;
      if(rows.length)s.cursor=rows.at(-1).changed;
      if(rows.length<PAGE||rows.at(-1).changed===from)return;
      from=rows.at(-1).changed;
    }
  }
  let busy=null,again=false;
  // Fetch first, then send, so a phone that's behind adds to the newest copy instead of replacing it.
  // One at a time. Asking while one is running runs it once more afterwards, so the latest change goes out too.
  async function sync(){
    if(busy){again=true;return busy}
    return busy=(async()=>{let refused=0;try{
      do{again=false;await pull();refused+=await push()}while(again);
      prune(s.local,s.base,ago(KEEP_DAYS).slice(0,10));return{refused};
    }finally{busy=null;save()}})();
  }

  return{s,save,sync,
    waiting:()=>pending(s.local,s.base).length,
    // Another tab on this device saved the list.
    adopt(){
      const x=read('jezera-data',null);if(!x?.who)return;
      s.local=join(s.local,s.base,new Map(x.local));s.base=new Map(x.base);s.cursor=x.cursor;s.who=x.who;s.fresh=true;last=storage.getItem('jezera-data');
    },
    async signIn(email,password){
      const r=await token('password',{email,password});
      if(r.status===429||r.status>=500)throw new Offline;
      if(!r.ok)throw new Error('wrong');
      keep(await r.json());
      const m=await(await call('/rest/v1/members?select=who&user_id=eq.'+s.session.uid)).json();
      if(!m[0]){keep(null);throw new Error('stranger')}
      s.who=m[0].who;save();
    },
    async signOut(){
      while(busy)await busy.catch(()=>{});
      const t=s.session?.access;keep(null);
      s.who=s.cursor=null;s.local=new Map;s.base=new Map;last='';storage.removeItem('jezera-data');storage.removeItem('jezera-events');
      if(t)await send('/auth/v1/logout?scope=local',{method:'POST',headers:{Authorization:'Bearer '+t}}).catch(()=>{});
    },
    async events(from,to,tz){
      const r=await call('/functions/v1/calendar?'+new URLSearchParams({from,to,tz}));if(!r.ok)throw new Offline;return r.json();
    },
    // An empty link takes the calendar away.
    async setCalendar(link){
      const r=link?await call('/rest/v1/calendars?on_conflict=who',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{who:s.who,url:link}])})
        :await call('/rest/v1/calendars?who=eq.'+s.who,{method:'DELETE'});
      if(!r.ok)throw new Error('refused');
    }};
}

/* What the widget says about today. Follows the week page in app/app.js: same order, same plan and dinner wording. */

// One copy of a chore, named the way finish() names its check-off.
const copyId=o=>o.t.id+'@'+o.orig;

// ticked: ids of chores ticked on this widget a moment ago. They keep their place, checked, so a second tap puts one back instead of hitting the next.
function summary(S,cal,today,ticked=[]){
  const done=S.log.filter(l=>l.date===today&&ticked.includes(l.id)),log=S.log.filter(l=>!done.includes(l));
  const tasks=S.tasks.map(t=>{const l=done.find(l=>l.t===t.id);return l&&!isDaily(t)?{...t,...l.back}:t});
  const open=tasks.flatMap(t=>openCopies(t,today,today,today,log)).sort((a,b)=>b.late-a.late||isDaily(b.t)-isDaily(a.t));
  // Widgets can be seen without unlocking the phone, so health tasks are never named.
  const list=(p,health)=>open.filter(o=>o.owner===p&&!!o.t.health===health),person=p=>{
    const h=list(p,true),todo=list(p,false).map(o=>{const id=copyId(o);return{title:o.t.title,late:o.late>0,health:false,id,done:done.some(l=>l.id===id)}});
    if(h.length)todo.push({title:h.length>1?'Health tasks':'Health task',late:h.some(o=>o.late>0),health:true});
    return{todo,did:S.log.some(l=>l.date===today&&l.owner===p)};
  };
  const both=cal.status.J&&cal.status.E,typed=S.plans[today]?.eve,meal=S.meals[today];
  const events=cal.events.filter(e=>e.d===today&&e.eve&&!typed?.cal.includes([e.o,e.n,e.h].join('|'))).map(e=>(both?{J:'Jacob',E:'Ezera'}[e.o]+': ':'')+e.n+(e.h?', '+e.h:''));
  return{J:person('J'),E:person('E'),eve:[typed?.text.replace(/\s*\n\s*/g,', '),...events].filter(Boolean).join(', '),din:meal?.dish||meal?.p||''};
}

/* The Scriptable part: storage, sign-in and drawing. The only change it makes to the list is a tick, or taking one back. widget/build.mjs joins this with the app's own rules and
   syncing into app/widget.js. URL_BASE and KEY come from there too. */
const SITE='https://jakeisenberg.github.io/jezera-os/',NAMES={J:'Jacob',E:'Ezera'};

// What the app's code expects from a browser. The sign-in is kept in the iPhone's keychain, the last list in a file.
const AbortSignal={timeout:()=>null};
class URLSearchParams{constructor(o){this.o=o}toString(){return Object.entries(this.o).map(e=>e.map(encodeURIComponent).join('=')).join('&')}}
const fm=FileManager.local(),file=k=>fm.joinPath(fm.libraryDirectory(),k+'.json'),secret=k=>k==='jezera-session';
const storage={
  getItem:k=>secret(k)?(Keychain.contains(k)?Keychain.get(k):null):fm.fileExists(file(k))?fm.readString(file(k)):null,
  setItem:(k,v)=>secret(k)?Keychain.set(k,v):fm.writeString(file(k),v),
  removeItem:k=>{if(secret(k)){if(Keychain.contains(k))Keychain.remove(k)}else if(fm.fileExists(file(k)))fm.remove(file(k))}};
async function net(url,{method='GET',headers,body}={}){
  const r=new Request(url);r.method=method;r.headers=headers;r.timeoutInterval=15;if(body)r.body=body;
  const text=await r.loadString(),status=r.response.statusCode;return{ok:status>=200&&status<300,status,json:async()=>JSON.parse(text)};
}
const store=makeStore({url:URL_BASE,key:KEY,storage,fetch:net}),today=()=>fmt(new Date());
const last=()=>{try{return JSON.parse(storage.getItem('jezera-events'))||{}}catch{return{}}};

// 'ok', 'old' (no connection) or 'out' (needs signing in).
const sync=()=>store.sync().then(()=>'ok',e=>e instanceof SignedOut?'out':'old');
async function refresh(){
  const state=await sync();if(state!=='ok')return state;
  let cal=last();try{cal=await store.events(today(),add(today(),7),Intl.DateTimeFormat().resolvedOptions().timeZone)}catch{}
  storage.setItem('jezera-events',JSON.stringify({events:cal.events||[],status:cal.status||{},at:Date.now()}));return'ok';
}

// Chores ticked here in the last two minutes. Kept in a file, because Scriptable may draw the result in a separate run.
const ticked=()=>{try{return JSON.parse(storage.getItem('jezera-ticked')).filter(x=>Date.now()-x.at<12e4)}catch{return[]}};
// A tap names the exact copy that was on screen, "done a@2026-12-26" or "back a@2026-12-26", so a widget that's behind can't finish a different one.
// Fetch first: if the other person already did it, their check-off stands.
async function tap(action){
  const[what,id]=action.split(' '),state=await sync();if(state==='out')return state;
  const S=fromRows(store.s.local),before=toRows(S),T=today(),entry=S.log.find(l=>l.id===id&&l.date===T);
  if(what==='back'){if(!entry)return state;unfinish(S.tasks.find(t=>t.id===entry.t),entry,S.log)}
  else{const o=S.tasks.flatMap(t=>openCopies(t,T,T,T,S.log)).find(o=>o.ready&&copyId(o)===id);if(!o)return state;finish(o.t,T,store.s.who,S.log)}
  apply(store.s.local,before,toRows(S));store.save();
  storage.setItem('jezera-ticked',JSON.stringify([...ticked().filter(x=>x.id!==id),...what==='done'?[{id,at:Date.now()}]:[]]));
  return state==='ok'?sync():state;
}

const two=(light,dark)=>Color.dynamic(new Color(light),new Color(dark));
const INK=two('#241531','#f4eef8'),MUTE=two('#66586f','#b5a8c0'),CARD=two('#ffffff','#211829'),LATE=two('#c01f3a','#ff8b9b'),OWN={J:two('#2a3da6','#b9c6ff'),E:two('#8f3e00','#ffc48a')};
const say=(box,t,font,color,lines=1)=>{const x=box.addText(t);x.font=font;x.textColor=color;x.lineLimit=lines};
const line=(box,symbol,tint,t,color,lines,size=10)=>{
  const r=box.addStack();r.spacing=6;r.centerAlignContent();
  const i=r.addImage(SFSymbol.named(symbol).image);i.imageSize=new Size(size,size);i.tintColor=tint;
  say(r,t,Font.systemFont(13),color,lines);r.addSpacer();return r;
};
// How tall each size is on this iPhone, less the edges, so a long list stops before it runs out of the bottom.
function room(large){
  const s=Device.screenSize(),h=Math.max(s.width,s.height);
  return(h>=1000?[141,305]:h>=890?[169,376]:h>=840?[158,354]:h>=700?[155,341]:h>=600?[148,324]:[141,311])[+large]-28;
}
function draw(family,state){
  const w=new ListWidget();w.backgroundColor=CARD;w.setPadding(14,16,14,16);w.url=state==='out'?URLScheme.forRunningScript():SITE;
  const now=new Date(),recent=ticked(),soon=new Date(now.getTime()+(recent.length?12e4:9e5)),midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,5);w.refreshAfterDate=soon<midnight?soon:midnight;
  const me=store.s.who;
  if(!me){
    say(w,'Jezera OS',Font.boldRoundedSystemFont(15),INK);w.addSpacer(6);say(w,'Tap to sign in. You only do this once.',Font.systemFont(13),MUTE,3);w.addSpacer();return w;
  }
  const T=today(),cal={events:[],status:{},...last()},s=summary(fromRows(store.s.local),cal,T,recent.map(x=>x.id)),large=/large/i.test(family),small=!large&&family!=='medium';
  const day=d=>d.toLocaleDateString('en-US',{weekday:'short'})+' '+d.getDate(),at=new Date(cal.at||0);
  const note=state==='out'?'Sign in again':state==='old'&&cal.at?'As of '+(fmt(at)===T?at.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):day(at)):day(now);
  const foot=[['moon.fill',s.eve,'No plans tonight'],['fork.knife',s.din,'No dinner yet']].filter(f=>!small||f[1]);
  // Rows share the space above tonight and dinner: up to 30 points each, which is easier to tap, and never under 19.
  const below=large?74:small?foot.length*18+4:22,free=room(large)-21-below,max=Math.max(2,Math.floor(free/19));

  const people=small?[me]:[me,me==='J'?'E':'J'],most=Math.min(max,Math.max(1,...people.map(p=>s[p].todo.length))),tall=Math.min(30,free/most),spare=free-most*tall;
  const cols=w.addStack();cols.spacing=14;
  for(const p of people){
    const c=cols.addStack();c.layoutVertically();
    const h=c.addStack();h.centerAlignContent();h.setPadding(0,0,4,0);say(h,NAMES[p],Font.boldRoundedSystemFont(14),OWN[p]);h.addSpacer();
    if(p===people.at(-1))say(h,note,Font.mediumSystemFont(11),state==='out'?LATE:MUTE);
    const{todo,did}=s[p],shown=todo.length>max?todo.slice(0,max-1):todo;
    for(const i of shown){
      const late=i.late&&!i.done,r=line(c,i.health?'heart.fill':i.done?'checkmark.circle.fill':late?'exclamationmark.circle':'circle',late?LATE:OWN[p],i.title,late?LATE:i.done?MUTE:INK,1,14),y=(tall-15.5)/2;
      r.setPadding(y,0,y,0);if(!i.id||state==='out')continue;
      r.backgroundColor=new Color('#ffffff',.01); // invisible, but it makes the empty part of the row take taps too
      r.setAction((i.done?'Not done after all: ':'Mark done: ')+i.title,{id:(i.done?'back ':'done ')+i.id});
    }
    if(!todo.length)say(c,did?'All done':'Nothing today',Font.systemFont(13),MUTE);
    else if(shown.length<todo.length)say(c,`and ${todo.length-shown.length} more`,Font.systemFont(13),MUTE);
  }
  w.addSpacer();
  const f=w.addStack();f.spacing=small||large?4:14;if(small||large)f.layoutVertically();
  // Tonight and dinner wrap to a second line when the lists above leave room. Stacked in the small size, each needs its own.
  foot.forEach(([symbol,t,none],i)=>line(f,symbol,MUTE,t||none,t?INK:MUTE,large||spare>=(small?i+1:1)*16?2:1));
  return w;
}

async function signIn(){
  let email='',why='Use the same email and password as the app. You only do this once on this phone.';
  while(!store.s.session){
    const a=new Alert();a.title='Sign in to Jezera OS';a.message=why;a.addTextField('Email',email).setEmailAddressKeyboard();a.addSecureTextField('Password','');a.addAction('Sign in');a.addCancelAction('Cancel');
    if(await a.presentAlert()<0)return;
    email=a.textFieldValue(0).trim();
    try{await store.signIn(email,a.textFieldValue(1))}
    catch(e){why=e.message==='wrong'?'That email and password don’t match. Try again.':e.message==='stranger'?'This account isn’t one of the two for this app.':'Can’t connect right now. Check your internet and try again.'}
  }
}
async function inApp(){
  if(store.s.session){
    const a=new Alert();a.title='Jezera OS';a.message=`Signed in as ${NAMES[store.s.who]} on this phone.`;a.addAction('See the widget');a.addDestructiveAction('Sign out');a.addCancelAction('Close');
    const n=await a.presentAlert();if(n===1){await store.signOut();storage.removeItem('jezera-ticked')}if(n!==0)return;
  }
  let state;do{if(!store.s.session)await signIn();if(!store.s.session)return;state=await refresh()}while(state==='out');
  await draw('medium',state).presentMedium();
}
if(config.runsInWidget){const a=args.widgetAction;Script.setWidget(draw(config.widgetFamily,!store.s.who?'out':a?await tap(a.id):await refresh()))}else await inApp();
Script.complete();
