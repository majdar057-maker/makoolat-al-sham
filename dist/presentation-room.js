// Isolated, private, time-limited showroom. Never use for real orders.
const validRoom=value=>/^[A-Za-z0-9_-]{43}$/.test(String(value||''));
const sessionKey='sham-presentation-session-v1';
const deviceKey='sham-presentation-device-v1';
const release='device11';
// Explicit invite wins. Keep the full query in the address bar so a copied address
// or a link sent to another phone does not lose its room when fragments are stripped.
const initialUrl=new URL(location.href);
const queryInvite=initialUrl.searchParams.get('demo');
const fragmentInvite=new URLSearchParams(initialUrl.hash.slice(1)).get('room');
let incoming=[queryInvite,fragmentInvite].find(validRoom)||'';
const explicitInvite=queryInvite!==null||fragmentInvite!==null;
if(!incoming&&!explicitInvite&&(document.body?.dataset.guest==='sham'||document.documentElement.dataset.guest==='sham')){
 try{incoming=sessionStorage.getItem(sessionKey)||'';}catch{}
 if(!validRoom(incoming)){try{incoming=localStorage.getItem(deviceKey)||'';}catch{}}
}
const token=validRoom(incoming)?incoming:'';
export const roomEnabled=validRoom(token);
export const roomSuffix=roomEnabled?':presentation:'+token.slice(0,16):'';
function inviteUrl(href,invite=token){
 const u=new URL(href,location.href);u.searchParams.set('v',release);
 u.searchParams.set('demo',invite);u.hash='room='+invite;return u;
}
if(roomEnabled){
 try{sessionStorage.setItem(sessionKey,token);}catch{}
 try{history.replaceState(null,'',inviteUrl(location.href).href);}catch{}
}
const clone=value=>JSON.parse(JSON.stringify(value));
const roomIdentity=roomEnabled?(Array.from(token).reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,2166136261).toString(16).toUpperCase().padStart(8,'0').slice(-6)):'';
let connected=false;
export const roomConnected=()=>connected;
function extractRoom(value){
 const clean=String(value||'').trim().replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'');if(validRoom(clean))return clean;
 try{const u=new URL(clean);if(u.origin!==location.origin)return '';const key=[u.searchParams.get('demo'),new URLSearchParams(u.hash.slice(1)).get('room')].find(validRoom);return key||'';}catch{return '';}
}
export function showRoomDialog(){
 let dialog=document.getElementById('sham-room-join');if(dialog){dialog.showModal();return;}
 dialog=document.createElement('dialog');dialog.id='sham-room-join';dialog.setAttribute('aria-labelledby','sham-room-join-title');
 const title=document.createElement('h2');title.id='sham-room-join-title';title.textContent=roomEnabled?'روابط أجهزة العرض':'ربط أجهزة العرض';
 const intro=document.createElement('p');intro.textContent=roomEnabled?'افتح رابطاً مختلفاً على كل جهاز. الكل لازم يشوف نفس رقم غرفة العرض.':'الصق الرابط الكامل الخاص بغرفة العرض. بدون هذا الرابط لن تنتقل الطلبات بين الأجهزة.';
 dialog.append(title,intro);
 if(roomEnabled){
  const paths=[['showcase-customer','الزبون'],['showcase-cashier','الكاشير'],['showcase-delivery','التوصيل'],['showcase-ops','الإدارة']];
  const base=new URL(import.meta.url);
  const links=document.createElement('div');links.className='sham-room-links';
  for(const [path,label] of paths){
   const u=inviteUrl(new URL('./'+path+'/',base));
   const a=document.createElement('a');a.textContent='افتح '+label;a.href=u.href;links.append(a);
   const copy=document.createElement('button');copy.type='button';copy.className='sec';copy.textContent='نسخ رابط '+label;
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(u.href);copy.textContent='تم النسخ ✓';}catch{const box=document.createElement('textarea');box.value=u.href;box.dir='ltr';box.readOnly=true;links.append(box);box.select();}};links.append(copy);
  }
  dialog.append(links);
 }
 const form=document.createElement('form');
 const label=document.createElement('label');label.textContent='رابط غرفة العرض أو رمز الربط';
 const input=document.createElement('input');input.type='text';input.dir='ltr';input.autocomplete='off';input.autocapitalize='none';input.spellcheck=false;input.placeholder='الصق الرابط الكامل هنا';input.required=true;
 label.append(input);
 const message=document.createElement('p');message.setAttribute('role','status');
 const button=document.createElement('button');button.type='submit';button.textContent='اتصل بغرفة العرض';
 form.append(label,message,button);
 form.onsubmit=e=>{e.preventDefault();const next=extractRoom(input.value);if(!next){message.textContent='الرابط ناقص أو غير صحيح. انسخ الرابط الكامل.';return;}try{sessionStorage.setItem(sessionKey,next)}catch{}const u=inviteUrl(location.href,next);if(u.href===location.href)location.reload();else location.href=u.href;};
 const close=document.createElement('button');close.type='button';close.className='sec';close.textContent='إغلاق';close.onclick=()=>dialog.close();
 dialog.append(form,close);document.body.append(dialog);dialog.showModal();
}
const endpoint='https://barbjcacuvqsjgckpzol.supabase.co/rest/v1/rpc/sham_presentation_exchange_v1';
const publicKey='sb_publishable_1nHwIIetf62I41cnJq6jMg_GeTk8aoi';
let rev=-1,ready=false,writing=false,pulling=false,apply,canPull=()=>true,pending=null,lastConfirmed=null;
const status=(msg,ok=false)=>{
 connected=ok;
 let el=document.querySelector('#sham-room-status');
 if(!el){
  el=document.createElement('div');el.id='sham-room-status';
  const label=document.createElement('span');label.className='room-state-text';label.setAttribute('role','status');
  const button=document.createElement('button');button.type='button';button.className='room-link-btn';button.onclick=showRoomDialog;
  el.append(label,button);document.body.prepend(el);
 }
 el.querySelector('.room-state-text').textContent=msg+(roomEnabled?' • '+roomIdentity:'');
 el.querySelector('.room-link-btn').textContent=roomEnabled?'روابط الأجهزة':'ربط الأجهزة';
 el.dataset.ok=String(ok);el.dataset.local=String(!roomEnabled);
};
const overlay=(show,msg='')=>{
 let el=document.querySelector('#sham-room-block');
 if(!el){el=document.createElement('div');el.id='sham-room-block';el.innerHTML='<div><strong>مأكولات الشام</strong><p></p><button type="button">إعادة المحاولة</button><button type="button" class="room-rejoin">إدخال رابط جديد</button></div>';el.querySelector('button').onclick=()=>void pull(true);el.querySelector('.room-rejoin').onclick=showRoomDialog;document.body.append(el);}
 el.hidden=!show;el.querySelector('p').textContent=msg;
};
async function exchange(payload=null){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  let res;
  try{res=await fetch(endpoint,{method:'POST',headers:{apikey:publicKey,'Content-Type':'application/json'},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal,body:JSON.stringify({p_token:token,p_expected:payload===null?null:rev,p_payload:payload})});}
  catch{throw Error(navigator.onLine===false?'الجهاز غير متصل بالإنترنت.':'لم يصل الاتصال إلى Supabase. جرّب شبكة أو VPN مختلفاً ثم أعد المحاولة.');}
  if(!res.ok)throw Error('تعذّر الاتصال بقاعدة العرض (HTTP '+res.status+').');
  return await res.json();
 }finally{clearTimeout(timer);}
}
function accept(data){
 if(!data?.ok||!data.payload||!Number.isInteger(data.rev))throw Error('رابط غرفة العرض غير صالح أو انتهت صلاحيته.');
 if(data.rev<rev&&ready)return;
 const updated=data.rev!==rev||!ready;
 rev=data.rev;ready=true;lastConfirmed=clone(data.payload);try{localStorage.setItem(deviceKey,token);}catch{}
 if(updated)apply(data.payload);
 overlay(false);status('متصل • غرفة العرض',true);
}
async function pull(force=false){
 if(!roomEnabled||writing||pulling||(!force&&!canPull()))return;
 pulling=true;
 try{const data=await exchange();if(!writing)accept(data);}
 catch(e){status(e.message);if(!ready)overlay(true,e.message);}
 finally{pulling=false;}
}
export function startRoom({onSnapshot,shouldPull}){
 if(!roomEnabled){status('غير متصل • تجربة على جهاز واحد');return;}
 apply=onSnapshot;canPull=shouldPull||(()=>true);
 overlay(true,'جارٍ الاتصال بغرفة العرض المشتركة…');status('جارٍ الاتصال…');
 // Retain room in navigation links so all four pages use the same test.
 document.querySelectorAll('a[href*="showcase-"],a.brand,a.suite-admin-brand').forEach(a=>{const url=new URL(a.href,location.href);if(url.origin===location.origin){a.href=inviteUrl(url).href;}});
 void pull(true);setInterval(()=>void pull(),2000);
 window.addEventListener('focus',()=>void pull(true));
 window.addEventListener('online',()=>void pull(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void pull(true)});
}
export function saveRoom(payload){
 if(!roomEnabled)return Promise.resolve(true);
 if(!ready){status('انتظر اتصال غرفة العرض قبل الحفظ.');return Promise.resolve(false);}
 if(writing){status('جارٍ حفظ تعديل آخر؛ لحظة واحدة.');return Promise.resolve(false);}
 writing=true;status('جارٍ مزامنة التعديل…');
 pending=(async()=>{
  try{
   const data=await exchange(payload);
   if(!data?.ok)throw Error('تعذّر حفظ التعديل.');
   if(data.conflict){rev=-1;accept(data);status('تغيّرت البيانات بجهاز آخر. أعد العملية بعد التحديث.');return false;}
   // Always apply the acknowledged server snapshot, even after an equal value.
   rev=-1;accept(data);return true;
  }catch(e){status(e.message);try{rev=-1;accept(await exchange());status('لم يتأكد الحفظ. راجع الحالة قبل المحاولة مرة ثانية.');}catch{if(lastConfirmed)apply(clone(lastConfirmed));ready=false;overlay(true,'انقطع الاتصال قبل تأكيد الحفظ. تحقق من حالة الطلب بعد إعادة الاتصال.');}return false;}
  finally{writing=false;pending=null;}
 })();return pending;
}
