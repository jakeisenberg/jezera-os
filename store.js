/* Signing in, and sending and fetching rows. No screen code here. */
import{canon,pending,merge,join,prune}from './sync.js';

const PAGE=500,KEEP_DAYS=90,ago=days=>new Date(Date.now()-days*864e5).toISOString();
export class Offline extends Error{}
export class SignedOut extends Error{}

export function makeStore({url,key,storage,fetch=globalThis.fetch.bind(globalThis),lock=(_,fn)=>fn()}){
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
