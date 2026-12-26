// Isolated, private, time-limited showroom. Never use for real orders.
const token=new URLSearchParams(location.hash.slice(1)).get('room')||'';
export const roomEnabled=/^[A-Za-z0-9_-]{43}$/.test(token);
export const roomSuffix=roomEnabled?':presentation:'+token.slice(0,16):'';
const endpoint='https://barbjcacuvqsjgckpzol.supabase.co/rest/v1/rpc/sham_presentation_exchange_v1';
const publicKey='sb_publishable_1nHwIIetf62I41cnJq6jMg_GeTk8aoi';
let rev=-1,ready=false,writing=false,pulling=false,apply,canPull=()=>true,pending=null,lastConfirmed=null;
const status=(msg,ok=false)=>{
 let el=document.querySelector('#sham-room-status');
 if(!el){el=document.createElement('div');el.id='sham-room-status';el.setAttribute('role','status');document.body.prepend(el);}
 el.textContent=msg;el.dataset.ok=String(ok);
};
const overlay=(show,msg='')=>{
 let el=document.querySelector('#sham-room-block');
 if(!el){el=document.createElement('div');el.id='sham-room-block';el.innerHTML='<div><strong>مأكولات الشام</strong><p></p><button type="button">إعادة المحاولة</button></div>';el.querySelector('button').onclick=()=>void pull(true);document.body.append(el);}
 el.hidden=!show;el.querySelector('p').textContent=msg;
};
async function exchange(payload=null){
 const res=await fetch(endpoint,{method:'POST',headers:{apikey:publicKey,'Content-Type':'application/json'},body:JSON.stringify({p_token:token,p_expected:payload===null?null:rev,p_payload:payload})});
 if(!res.ok)throw Error('تعذّر الاتصال بغرفة العرض. تحقق من الإنترنت أو صلاحية الرابط.');
 return await res.json();
}
function accept(data){
 if(!data?.ok||!data.payload||!Number.isInteger(data.rev))throw Error('رابط غرفة العرض غير صالح أو انتهت صلاحيته.');
 if(data.rev<rev&&ready)return;
 const updated=data.rev!==rev||!ready;
 rev=data.rev;ready=true;lastConfirmed=structuredClone(data.payload);
 if(updated)apply(data.payload);
 overlay(false);status('متصل • غرفة عرض مشتركة • طلبات تدريبية فقط',true);
}
async function pull(force=false){
 if(!roomEnabled||writing||pulling||(!force&&!canPull()))return;
 pulling=true;
 try{const data=await exchange();if(!writing)accept(data);}
 catch(e){status(e.message);if(!ready)overlay(true,e.message);}
 finally{pulling=false;}
}
export function startRoom({onSnapshot,shouldPull}){
 if(!roomEnabled)return;
 apply=onSnapshot;canPull=shouldPull||(()=>true);
 overlay(true,'جارٍ الاتصال بغرفة العرض المشتركة…');status('جارٍ الاتصال…');
 // Retain room in navigation links so all four pages use the same test.
 document.querySelectorAll('a[href*="showcase-"]').forEach(a=>{const url=new URL(a.href,location.href);if(url.origin===location.origin){url.hash='room='+token;a.href=url.href;}});
 void pull(true);setInterval(()=>void pull(),3000);
 window.addEventListener('focus',()=>void pull(true));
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
  }catch(e){status(e.message);try{rev=-1;accept(await exchange());status('لم يتأكد الحفظ. راجع الحالة قبل المحاولة مرة ثانية.');}catch{if(lastConfirmed)apply(structuredClone(lastConfirmed));ready=false;overlay(true,'انقطع الاتصال قبل تأكيد الحفظ. تحقق من حالة الطلب بعد إعادة الاتصال.');}return false;}
  finally{writing=false;pending=null;}
 })();return pending;
}
