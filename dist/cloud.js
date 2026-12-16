// Set only the NEW project URL and publishable key after its isolated deployment.
// Never put secrets, passwords or service-role credentials in this public file.
export const showcaseCashierMode = document.body?.dataset.cloud === 'showcase-cashier' && document.body?.dataset.role === 'sales';
const page=document.body?.dataset;
const apkTag=typeof navigator!=='undefined'&&/ ShamOrderShowcase\/1\.[23](?:\s|$)/.test(navigator.userAgent);
const path=typeof location!=='undefined'?location.pathname:'';
const originalCustomer=apkTag&&/^\/makoolat-al-sham\/(?:index\.html)?$/.test(path);
const originalDelivery=apkTag&&/^\/makoolat-al-sham\/delivery\/(?:index\.html)?$/.test(path);
const showCustomer=(page?.cloud==='showcase-customer'||originalCustomer)&&page?.role==='customer';
const showDelivery=(page?.cloud==='showcase-delivery'||originalDelivery)&&page?.role==='delivery';
export const showcaseMode=showcaseCashierMode||showCustomer||showDelivery;
export const branchCashierMode = showcaseCashierMode || (document.body?.dataset.cloud === 'branch-cashier' && document.body?.dataset.role === 'sales');
export const usernameMode=branchCashierMode||showcaseMode;
const config=Object.freeze(usernameMode ? {url:'https://barbjcacuvqsjgckpzol.supabase.co',key:'sb_publishable_1nHwIIetf62I41cnJq6jMg_GeTk8aoi'} : {url:'',key:''});
const SESSION_KEY=showCustomer?'sham-showcase-customer-session-v1':showDelivery?'sham-showcase-delivery-session-v1':showcaseCashierMode?'sham-showcase-cashier-session-v1':branchCashierMode?'sham-branch-cashier-session-v1':'sham-separate-cloud-session-1';
const has=Boolean(config.url&&config.key);
let session=null, refreshWork=null;
try{ if(has) session=JSON.parse(localStorage.getItem(SESSION_KEY)||'null'); }catch{}
function persist(s){session=s;try{if(s)localStorage.setItem(SESSION_KEY,JSON.stringify(s));else localStorage.removeItem(SESSION_KEY);}catch{}}
export const cloudEnabled=()=>has;
export const who=()=>session?.user?.id||'';
function message(body){return String(body?.message||body?.msg||body?.error_description||'تعذر الاتصال بقاعدة البيانات.').slice(0,200)}
async function raw(path,{method='GET',body,token}={}){
 const res=await fetch(config.url.replace(/\/$/,'')+path,{method,headers:{apikey:config.key,Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const value=await res.json().catch(()=>null);
 if(!res.ok){const err=new Error(message(value));err.status=res.status;throw err}return value
}
async function auth(path,body,token){const result=await raw('/auth/v1/'+path,{method:'POST',body,token});if(result?.access_token)persist(result);return result;}
async function authorized(){
 if(!session?.refresh_token)throw new Error('يلزم تسجيل الدخول.');
 if((session.expires_at||0)>Date.now()/1000+60)return session.access_token;
 if(!refreshWork) refreshWork=auth('token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(s=>s.access_token).catch(e=>{if(e.status===400||e.status===401)persist(null);throw e}).finally(()=>{refreshWork=null});
 return refreshWork
}
export function signIn(identifier,password){
 let email=String(identifier||'').trim();
 if(usernameMode){
  const username=email.toLowerCase();
  if(!(showCustomer?username==='customer-show':showDelivery?/^drive-show-[a-z0-9][a-z0-9-]{0,34}$/.test(username):/^cash-[a-z0-9][a-z0-9-]{1,39}$/.test(username)))throw new Error(branchCashierMode?'اكتب اسم مستخدم الكاشير المخصص للفرع.':'اكتب اسم المستخدم للنسخة التجريبية.');
  email=username+'@sham-accounts.example.invalid';
 }
 return auth('token?grant_type=password',{email,password});
}
export async function signOut(){const local=session?.access_token;persist(null);if(local)await raw('/auth/v1/logout?scope=local',{method:'POST',token:local}).catch(()=>{})}
const endpoint = name => showcaseMode ? name.replace(/^sham_/, 'sham_show_') : name;
export async function query(path,priv=false){if(!has)return null;return raw('/rest/v1/'+endpoint(path),{token:priv?await authorized():undefined})}
export async function rpc(name,body){if(!has)throw new Error('المشروع السحابي غير مربوط بعد.');return raw('/rest/v1/rpc/'+endpoint(name),{method:'POST',body,token:await authorized()})}
export async function loadBranches(){return query('sham_branches?select=id,name,address,active,lat,lon,delivery_fee&order=name')}
export async function getOperations(isStaff){
 const requests=[query('sham_orders?select=*&order=at.asc',true),query('sham_reviews?select=order_id,food,speed,at',true),query('sham_order_events?select=order_id,kind,reason,at&order=at.asc',true)];
 if(isStaff)requests.push(query('sham_staff?select=user_id,branch,role,display_name,available',true));
 const [orders,reviews,events,staff]=await Promise.all(requests),byId=new Map(),eventGroups=new Map();
 for(const r of reviews||[])byId.set(String(r.order_id),r);
 for(const e of events||[]){const id=String(e.order_id);if(!eventGroups.has(id))eventGroups.set(id,[]);eventGroups.get(id).push(e)}
 return {staff:staff||[],orders:(orders||[]).map(o=>({...o,id:String(o.id),profile:o.customer,assignedDriver:o.driver,assignedAt:o.assigned_at,deliveredAt:o.done_at,method:'كاش',rating:byId.get(String(o.id)),audit:eventGroups.get(String(o.id))||[]}))};
}
export function getCatalog(){return Promise.all([query('sham_products?select=*'),query('sham_branch_menu?select=*')])}
