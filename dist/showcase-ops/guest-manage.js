import {ensureWeightItem,isWeight} from '../weight.js';
import {DEMO_PERMISSIONS,demoAllowed} from '../demo-permissions.js';
import {roomEnabled,startRoom,saveRoom} from '../presentation-room.js?v=connect9';
import {BRANCHES,seed} from '../data.js';
import {GUEST_STORE,GUEST_SETTINGS,guestConfig} from '../guest-showroom.js?v=nutrition10';
const $=id=>document.getElementById(id);
const branch=$('branch'), display=$('display'), finance=$('finance'), promo=$('promo');
const field=(f,n)=>f.elements.namedItem(n);
const data=()=>{try{return ensureWeightItem(JSON.parse(localStorage.getItem(GUEST_STORE))||seed(),BRANCHES);}catch{return ensureWeightItem(seed(),BRANCHES);}};
const status=m=>{$('status').textContent=m;};
const opt=(s,v)=>new Option(s,v);
const permissions=$('permissions'),permList=$('permission-list');
for(const [role,keys] of Object.entries(DEMO_PERMISSIONS)){
 const section=document.createElement('fieldset');section.className='permission-section';
 const legend=document.createElement('legend');legend.textContent=role==='sales'?'الكاشير':'التوصيل';section.append(legend);
 for(const [key,label] of Object.entries(keys)){
  const row=document.createElement('label');row.className='permission-row';
  const span=document.createElement('span');span.textContent=label;
  const input=document.createElement('input');input.type='checkbox';input.name=role+':'+key;input.setAttribute('role','switch');row.append(span,input);section.append(row);
 }
 permList.append(section);
}
function render(){
 const b=BRANCHES.find(x=>x.id===branch.value), db=data(), c=guestConfig(), x=c.display[b.id], y=field(finance,'product'), selected=y.value;
 y.replaceChildren(opt('اختر الصنف',''),...db.products.map(p=>opt(p.name,p.id)));
 if(db.products.some(p=>p.id===selected))y.value=selected;
 const product=db.products.find(p=>p.id===y.value);const weighted=isWeight(product);$('finance-price-label').textContent=weighted?'سعر البيع لكل 100 غرام (ل.س)':'سعر بيع الوحدة';$('finance-cost-label').textContent=weighted?'تكلفة الشراء لكل 100 غرام (ل.س)':'تكلفة شراء الوحدة';$('finance-stock-label').textContent=weighted?'المخزون بالغرام':'المخزون';field(finance,'price').step=weighted?'100':'1';
 field(display,'state').value=x?.state||(b.active?'available':'closed');
 field(display,'eta').value=x?.eta??35;
 const img=$('preview');img.hidden=!x?.photo;if(x?.photo)img.src=x.photo;else img.removeAttribute('src');
 field(finance,'price').value=db.prices[b.id]?.[y.value]??'';
 field(finance,'stock').value=db.stock[b.id]?.[product?.group]??'';
 field(finance,'cost').value=c.costs[b.id]?.[y.value]??'';
 for(const [role,keys] of Object.entries(DEMO_PERMISSIONS))for(const key of Object.keys(keys))field(permissions,role+':'+key).checked=demoAllowed(c,b.id,role,key);
}
function form(f,save){f.onsubmit=async e=>{e.preventDefault();const button=f.querySelector('button');if(button.disabled)return;button.disabled=true;try{await save(new FormData(f),branch.value);if(roomEnabled){const ok=await saveRoom({state:data(),settings:guestConfig()});status(ok?'تم الحفظ والمزامنة بين أجهزة العرض.':'لم يتأكد الحفظ. راجع البيانات وأعد المحاولة.');}render();}catch(error){status(error?.message||'تعذّر الحفظ على المتصفح.')}finally{button.disabled=false;}};}
const number=(f,k,max)=>{const val=f.get(k),n=Number(val);if(val===''||!Number.isInteger(n)||n<0||n>max)throw Error('تحقّق من الرقم.');return n;};
const readFile=file=>new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=()=>reject(Error('تعذّرت قراءة الصورة.'));fr.readAsDataURL(file);});
branch.replaceChildren(...BRANCHES.map(x=>opt(x.name,x.id)));branch.onchange=render;field(finance,'product').onchange=render;
$('scope').textContent='إدارة تجريبية • كل الفروع';
form(display,async(f,b)=>{const state=f.get('state');if(!['available','busy','crowded','closed'].includes(state))return;const file=f.get('photoFile');let photo;
 if(file?.size){if(file.size>1048576||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('اختار صورة JPG أو PNG أو WebP حتى 1 ميغا.');photo=await readFile(file);}
 const c=guestConfig();c.display[b]={state,eta:number(f,'eta',240),photo:f.has('clearPhoto')?null:photo??c.display[b]?.photo??null};localStorage.setItem(GUEST_SETTINGS,JSON.stringify(c));field(display,'photoFile').value='';field(display,'clearPhoto').checked=false;status('انحفظت حالة الفرع بهالمتصفح.');
});
form(finance,(f,b)=>{const db=data(),c=guestConfig(),p=db.products.find(x=>x.id===f.get('product'));if(!p)return;const price=number(f,'price',100000000),stock=number(f,'stock',1000000),cost=number(f,'cost',100000000);if(isWeight(p)&&price%100)throw Error('سعر 100 غرام لازم يكون مضاعفاً لـ100 ليرة.');(db.prices[b]??={})[p.id]=price;(db.stock[b]??={})[p.group]=stock;(c.costs[b]??={})[p.id]=cost;localStorage.setItem(GUEST_SETTINGS,JSON.stringify(c));localStorage.setItem(GUEST_STORE,JSON.stringify(db));status('انحفظ السعر والتكلفة والمخزون بهالمتصفح.');});
form(promo,(f,b)=>{const c=guestConfig(),audience=f.get('audience'),title=String(f.get('title')).trim(),body=String(f.get('body')).trim();if(!title||!body||!['customers','cashiers','both'].includes(audience))throw Error('كمّل عنوان العرض ومحتواه.');c.promos.unshift({id:crypto.randomUUID(),branch:b,audience,title,body,created_at:new Date().toISOString()});c.promos=c.promos.slice(0,50);localStorage.setItem(GUEST_SETTINGS,JSON.stringify(c));promo.reset();status('انضاف العرض للتبويبات المفتوحة بهالمتصفح فقط.');});
form(permissions,(f,b)=>{const c=guestConfig();const rights={};for(const [role,keys] of Object.entries(DEMO_PERMISSIONS)){rights[role]={};for(const key of Object.keys(keys))rights[role][key]=f.has(role+':'+key);}c.permissions[b]=rights;localStorage.setItem(GUEST_SETTINGS,JSON.stringify(c));status('تم حفظ صلاحيات الفرع.');});
render();

startRoom({onSnapshot:p=>{localStorage.setItem(GUEST_STORE,JSON.stringify(p.state));localStorage.setItem(GUEST_SETTINGS,JSON.stringify(p.settings));render();},shouldPull:()=>!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)});
