/* Keeps two phones in step. No network and no screen code here.
   Everything in the house is a row: a key like 'task/a00' and its contents as text.
   "local" is what this phone shows. "base" is what the server last confirmed.
   Whatever differs between them hasn't been sent yet. */
const LISTS={task:'tasks',log:'log',shop:'shop',dec:'dec',trip:'travel'},DAYS={meal:'meals',plan:'plans'},SETS=['dishes','icons'];

// Fields in a fixed order, because the database hands them back in its own.
export const canon=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
// Starts with the time, so sorting by id keeps lists in the order things were added.
export const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7).padEnd(5,'0');

export function toRows(S){
  const m=new Map();
  for(const k in LISTS)for(const{id,...x}of S[LISTS[k]])m.set(k+'/'+id,canon(x));
  for(const k in DAYS)for(const d in S[DAYS[k]])if(Object.keys(S[DAYS[k]][d]).length)m.set(k+'/'+d,canon(S[DAYS[k]][d]));
  for(const k of SETS)if(S[k]?.length)m.set('set/'+k,canon({list:S[k]}));
  return m;
}
export function fromRows(m){
  const S={tasks:[],log:[],shop:[],dec:[],travel:[],meals:{},plans:{},dishes:[],icons:[]};
  for(const key of[...m.keys()].sort()){
    const i=key.indexOf('/'),k=key.slice(0,i),id=key.slice(i+1),x=JSON.parse(m.get(key));
    if(LISTS[k])S[LISTS[k]].push({id,...x});else if(DAYS[k])S[DAYS[k]][id]=x;else if(k==='set'&&SETS.includes(id))S[id]=x.list;
  }
  return S;
}

// What this phone still has to send.
export function pending(local,base){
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
export function merge(local,base,rows){
  let changed=false;
  for(const r of rows){
    const now=r.gone?undefined:canon(r.data),mine=local.get(r.key),old=base.get(r.key),next=mine===old?now:both(now,old,mine);
    if(next!==mine){put(local,r.key,next);changed=true}
    put(base,r.key,now);
  }
  return changed;
}
export function diff(before,after){
  const out=[];
  for(const key of new Set([...before.keys(),...after.keys()]))if(before.get(key)!==after.get(key))out.push({key,was:before.get(key),now:after.get(key)});
  return out;
}
// One tap. "before" and "after" are what the screen showed, which can be a moment behind this phone's rows,
// so only what the tap itself changed goes in. Returns what undo needs.
export function apply(local,before,after){
  return diff(before,after).map(({key,was,now})=>{const had=local.get(key),next=both(had,was,now);put(local,key,next);return{key,was:had,now:next}});
}
// Another tab saved its copy: take that, and keep this tab's own unsent changes on top.
export function join(local,base,theirs){
  for(const key of new Set([...local.keys(),...base.keys()]))if(local.get(key)!==base.get(key))put(theirs,key,both(theirs.get(key),base.get(key),local.get(key)));
  return theirs;
}
// All or nothing. False when any of it has changed since.
export function undo(local,change){
  if(change.some(c=>local.get(c.key)!==c.now))return false;
  for(const c of change)put(local,c.key,c.was);
  return true;
}
// Check-offs older than a date stay on the server but leave the phone.
export function prune(local,base,before){
  for(const[key,v]of local)if(key.startsWith('log/')&&base.get(key)===v&&JSON.parse(v).date<before){local.delete(key);base.delete(key)}
}
