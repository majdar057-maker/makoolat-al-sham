import {PUBLISHABLE} from './config.js';
const BASE='https://barbjcacuvqsjgckpzol.supabase.co';
const $=id=>document.getElementById(id);
const login=$('login'), branch=$('branch'), display=$('display'), finance=$('finance'), promo=$('promo'), assign=$('assign');
const field=(f,n)=>f.elements.namedItem(n);
let session=null,globalAdmin=false,managed=new Set(),branches=[],products=[],states=[],stock=[],costs=[];
const status=m=>{$('status').textContent=m};
const opt=(v,s)=>new Option(s,v);
function clearSession(){
 session=null;globalAdmin=false;managed=new Set();branches=[];products=[];states=[];stock=[];costs=[];
 $('workspace').hidden=true;assign.hidden=true;login.hidden=false;login.reset();promo.reset();
}
async function request(path, method='GET', body, token=session?.access_token){
 const r=await fetch(BASE+path,{method,headers:{apikey:PUBLISHABLE,Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{}),cache:'no-store'});
 const data=await r.json().catch(()=>null);
 if(!r.ok){if(r.status===401&&token){clearSession();throw Error('انتهت الجلسة. سجّل الدخول من جديد.')}throw Error('لم تكتمل العملية ('+r.status+'). تحقّق من المدخلات والصلاحية.')}
 return data;
}
const table=(name,q)=>request('/rest/v1/sham_show_'+name+'?'+q);
const rpc=(name,body)=>request('/rest/v1/rpc/sham_show_'+name,'POST',body);
function scopeBranch(){
 const id=branch.value;if(!id||(!globalAdmin&&!managed.has(id))||!branches.some(x=>x.id===id))throw Error('اختر فرعاً ضمن صلاحيتك.');
 return id;
}
function form(f,submit){
 f.onsubmit=async e=>{
  e.preventDefault();const button=f.querySelector('button');if(button.disabled)return;button.disabled=true;
  const data=new FormData(f);status('جارٍ التحقق…');
  try{await submit(data)}catch(error){status(error?.message||'تعذّر إتمام العملية.')}finally{button.disabled=false}
 };
}
function image(value){
 if(!value)return '';
 try{const u=new URL(value);return u.origin===BASE&&/^\/storage\/v1\/object\/public\/(sham-menu-images|sham-show-branch-photos)\//.test(u.pathname)&&!u.username&&!u.password&&!u.search&&!u.hash?u.href:''}catch{return ''}
}
function showPhoto(value){
 const img=$('preview'),url=image(value);img.hidden=!url;
 if(url)img.src=url;else img.removeAttribute('src');
}
function showFinance(){
 const b=branch.value,p=field(finance,'product').value;
 const s=stock.find(r=>r.branch===b&&r.product===p),c=costs.find(r=>r.branch===b&&r.product===p);
 field(finance,'cost').value=c?.unit_cost??'';field(finance,'price').value=s?.price??'';field(finance,'stock').value=s?.stock??'';
}
function showBranch(){
 const s=states.find(r=>r.branch===branch.value);
 field(display,'state').value=s?.state??'';
 field(display,'eta').value=s?.eta_minutes??'';
 field(display,'photo').value=s?.photo??'';
 showPhoto(s?.photo);showFinance();
}
function render(selected=branch.value,product=field(finance,'product').value){
 $('scope').textContent=globalAdmin?'الإدارة العامة • كل الفروع':'مدير فرع • الفروع المعيّنة لحسابك فقط';
 assign.hidden=!globalAdmin;
 branch.replaceChildren(...branches.map(r=>opt(r.id,r.name)));
 if(branches.some(r=>r.id===selected))branch.value=selected;
 field(finance,'product').replaceChildren(opt('','اختر الصنف'),...products.map(p=>opt(p.id,p.name)));
 if(products.some(p=>p.id===product))field(finance,'product').value=product;
 showBranch();
}
async function reload(){
 const current=branch.value,item=field(finance,'product').value;
 const [all,ps,ss,st,cs]=await Promise.all([
  table('branches','select=id,name&order=name'),table('products','select=id,name&order=name'),
  table('branch_display','select=branch,state,eta_minutes,photo'),table('branch_menu','select=branch,product,price,stock'),
  table('item_costs','select=branch,product,unit_cost')
 ]);
 branches=all.filter(b=>globalAdmin||managed.has(b.id));products=ps;states=ss;stock=st;costs=cs;
 render(current,item);
}
form(login,async data=>{
 const name=String(data.get('username')).trim().toLowerCase();
 if(name!=='admin-menu'&&!/^manager-show-[a-z0-9][a-z0-9-]{0,34}$/.test(name))throw Error('اكتب اسم مستخدم الإدارة المخصص للعرض.');
 try{
  session=await request('/auth/v1/token?grant_type=password','POST',{email:name+'@sham-accounts.example.invalid',password:data.get('password')},null);
  if(!session?.access_token||!session?.user?.id)throw Error('تعذر الدخول.');
  const id=encodeURIComponent(session.user.id), [staff,managers]=await Promise.all([
   table('staff','select=user_id,role,branch&user_id=eq.'+id),
   table('branch_managers','select=branch,user_id&user_id=eq.'+id)
  ]);
  globalAdmin=name==='admin-menu'&&staff.some(r=>r.role==='admin'&&r.branch===null);
  managed=new Set(managers.map(r=>r.branch));
  if(!globalAdmin&&!managed.size)throw Error('هذا الحساب ليس لديه صلاحية لإدارة الفروع.');
  await reload();login.reset();login.hidden=true;$('workspace').hidden=false;status('تم تسجيل الدخول.');
 }catch(e){clearSession();throw e}
});
branch.onchange=showBranch;field(finance,'product').onchange=showFinance;
field(display,'photo').oninput=e=>showPhoto(e.target.value.trim());
const number=(f,k,max)=>{const v=f.get(k),n=Number(v);if(v===''||v===null||!Number.isInteger(n)||n<0||n>max)throw Error('تحقق من الأرقام المدخلة.');return n};
form(display,async f=>{
 const id=scopeBranch(),state=f.get('state'),eta=number(f,'eta',240),raw=String(f.get('photo')||'').trim();
 let photo=image(raw);const file=f.get('photoFile'),clear=f.get('clearPhoto');
 if(!['available','busy','crowded','closed'].includes(state)||raw&&!photo||clear&&file?.size)throw Error('تحقّق من الحالة والصورة المرفوعة.');
 if(file?.size){
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
  if(!ext||file.size>4194304)throw Error('اختار JPG أو PNG أو WebP حتى 4 ميغا.');
  const path='sham-show-branch-photos/'+id+'/'+crypto.randomUUID()+'.'+ext;
  const response=await fetch(BASE+'/storage/v1/object/'+path,{method:'POST',headers:{apikey:PUBLISHABLE,Authorization:'Bearer '+session.access_token,'Content-Type':file.type},body:file});
  if(!response.ok)throw Error('تعذّر رفع الصورة أو ما عندك صلاحية لهالفرع.');
  photo=BASE+'/storage/v1/object/public/'+path;
 }
 await rpc('branch_display_set',{p_branch:id,p_state:state,p_eta_minutes:eta,p_photo:clear?'':photo||null});
 field(display,'photoFile').value='';field(display,'clearPhoto').checked=false;
 await reload();status('تم حفظ حالة الفرع.');
});
form(finance,async f=>{
 const id=scopeBranch(),p=f.get('product');
 if(!products.some(r=>r.id===p))throw Error('اختر الصنف.');
 await rpc('item_finance_set',{p_branch:id,p_product:p,p_price:number(f,'price',100000000),p_stock:number(f,'stock',1000000),p_unit_cost:number(f,'cost',100000000)});
 await reload();status('تم حفظ التكلفة والسعر والمخزون للفرع.');
});
form(promo,async f=>{
 const id=scopeBranch(),audience=f.get('audience'),title=String(f.get('title')).trim(),body=String(f.get('body')).trim();
 if(!['customers','cashiers','both'].includes(audience)||!title||!body||title.length>100||body.length>500)throw Error('تحقّق من عنوان العرض ومحتواه.');
 await rpc('promotion_add',{p_branch:id,p_audience:audience,p_title:title,p_body:body});
 promo.reset();status('تمت إضافة العرض داخل واجهة النسخة التجريبية.');
});
form(assign,async f=>{
 const id=scopeBranch(),username=String(f.get('username')).trim().toLowerCase();
 if(!globalAdmin||!/^manager-show-[a-z0-9][a-z0-9-]{0,34}$/.test(username))throw Error('تعيين المدير يحتاج حساب إدارة عامة واسم مدير صالح.');
 await rpc('manager_set',{p_branch:id,p_username:username});
 assign.reset();status('تم تعيين مدير الفرع.');
});
$('logout').onclick=async()=>{try{await request('/auth/v1/logout?scope=local','POST',{})}catch{}finally{clearSession();status('تم تسجيل الخروج.')}};
