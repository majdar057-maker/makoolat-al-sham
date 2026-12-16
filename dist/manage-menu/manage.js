import { PUBLISHABLE } from './config.js';
const URL_BASE='https://barbjcacuvqsjgckpzol.supabase.co';
const MEDIA_BASE='https://majdar057-maker.github.io/makoolat-al-sham/media/';
const $=id=>document.getElementById(id);
const settings=$('branchSettings');
const login=$('login'), product=$('product'), prices=$('prices'), choose=$('choose'), preview=$('preview');
const el=(form,name)=>form.elements.namedItem(name);
let session=null, products=[], branches=[], menu=[], tempPreview;
function announce(txt){$('status').textContent=txt}
function option(value,text){return new Option(text,value)}
function imageUrl(value){
 if(!value)return '';
 if(/^[a-zA-Z0-9_.-]+\.(?:png|webp|jpe?g)$/i.test(value))return MEDIA_BASE+encodeURIComponent(value);
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function showImage(value){preview.hidden=!value;if(value)preview.src=value;else preview.removeAttribute('src')}
function clearTemp(){if(tempPreview){URL.revokeObjectURL(tempPreview);tempPreview=null}}
async function api(path,{method='GET',body,token=true}={}){
 const headers={apikey:PUBLISHABLE,Accept:'application/json'};
 if(token&&session?.access_token)headers.Authorization='Bearer '+session.access_token;
 if(body!==undefined)headers['Content-Type']=body instanceof File?body.type:'application/json';
 const response=await fetch(URL_BASE+path,{method,headers,body:body===undefined?undefined:body instanceof File?body:JSON.stringify(body),cache:'no-store'});
 if(!response.ok){if(token&&response.status===401){signedOut();throw Error('انتهت الجلسة. سجّل الدخول مرة ثانية.')}throw Error('الخادم رفض العملية ('+response.status+'). راجع البيانات والصلاحية.')}
 return response.status===204?null:response.json().catch(()=>null);
}
function signedOut(){session=null;login.reset();login.hidden=false;$('workspace').hidden=true;clearTemp()}
function protect(){if(!session)throw Error('سجّل الدخول أولاً.')}
async function load(){
 protect();
 [branches,products,menu]=await Promise.all([
 api('/rest/v1/sham_branches?select=id,name,address,active,delivery_fee&order=name'),
 api('/rest/v1/sham_products?select=id,name,category,description,image,badge&order=name'),
 api('/rest/v1/sham_branch_menu?select=branch,product,price,stock')
 ]);
}
function render(selected=choose.value,branch=el(prices,'branch').value,item=el(prices,'product').value){
 choose.replaceChildren(option('','+ إضافة صنف'),...products.map(p=>option(p.id,p.name)));
 if(products.some(p=>p.id===selected))choose.value=selected;
 $('categories').replaceChildren(...Array.from(new Set(products.map(p=>p.category).filter(Boolean))).map(s=>option(s,s)));
 const bs=el(prices,'branch'),ps=el(prices,'product');
 bs.replaceChildren(option('','اختر الفرع'),...branches.map(b=>option(b.id,b.name)));
 ps.replaceChildren(option('','اختر الصنف'),...products.map(p=>option(p.id,p.name)));
 if(branches.some(b=>b.id===branch))bs.value=branch;
 if(products.some(p=>p.id===item))ps.value=item;
 const bs2=el(settings,'branch'), selected2=bs2.value;
 bs2.replaceChildren(option('','اختر الفرع'),...branches.map(b=>option(b.id,b.name)));
 if(branches.some(b=>b.id===selected2))bs2.value=selected2;
 showProduct();showPrice();showBranch();
}
function showProduct(){
 clearTemp();const p=products.find(x=>x.id===choose.value);
 for(const key of ['name','category','description','badge'])el(product,key).value=p?.[key]||'';
 el(product,'imageMode').value='keep';el(product,'image').value='';$('fileLabel').hidden=true;showImage(imageUrl(p?.image));
}
function showPrice(){
 const b=branches.find(x=>x.id===el(prices,'branch').value);
 const x=b&&menu.find(row=>row.branch===b.id&&row.product===el(prices,'product').value);
 el(prices,'price').value=x?.price??'';el(prices,'stock').value=x?.stock??(b?'0':'');
 $('branchStatus').textContent=b?(b.active?'الفرع مفتوح للطلبات':'استقبال الطلبات مغلق لهذا الفرع'):'';
}
function formAction(form,run){
 form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('button');if(button.disabled)return;button.disabled=true;announce('جارٍ الحفظ أو التحقق…');try{await run(new FormData(form));}catch(err){announce(err instanceof Error?err.message:'تعذّر إتمام العملية.')}finally{button.disabled=false}});
}
formAction(login,async f=>{
 const username=String(f.get('username')).trim().toLowerCase();
 if(!/^admin-[a-z0-9-]{2,40}$/.test(username))throw Error('اكتب اسم مستخدم المشرف.');
 try{
 session=await api('/auth/v1/token?grant_type=password',{method:'POST',token:false,body:{email:username+'@sham-accounts.example.invalid',password:f.get('password')}});
 if(!session?.access_token||!session?.user?.id)throw Error('تعذر الدخول.');
 const roles=await api('/rest/v1/sham_staff?select=user_id,role,branch&user_id=eq.'+encodeURIComponent(session.user.id));
 if(!roles.some(r=>r.role==='admin'&&r.branch===null))throw Error('الحساب ليس مشرفاً عاماً.');
 await load();render();login.reset();login.hidden=true;$('workspace').hidden=false;announce('تم تسجيل الدخول.');
 }catch(err){signedOut();throw err}
});
$('logout').onclick=async()=>{try{await api('/auth/v1/logout?scope=local',{method:'POST',body:{}})}catch{}finally{signedOut();announce('تم تسجيل الخروج.')}};
choose.onchange=showProduct;el(prices,'branch').onchange=showPrice;el(prices,'product').onchange=showPrice;
const extensions={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
function validFile(file){return file instanceof File&&Boolean(extensions[file.type])&&file.size>0&&file.size<=4*1024*1024}
el(product,'imageMode').onchange=()=>{
 clearTemp();const mode=el(product,'imageMode').value;$('fileLabel').hidden=mode!=='upload';
 if(mode!=='upload')el(product,'image').value='';
 showImage(mode==='keep'?imageUrl(products.find(p=>p.id===choose.value)?.image):'');
};
el(product,'image').onchange=()=>{
 clearTemp();const file=el(product,'image').files[0];
 if(!validFile(file)){showImage('');announce('اختر JPG أو PNG أو WebP بحجم لا يتجاوز 4 ميغا.');return}
 tempPreview=URL.createObjectURL(file);showImage(tempPreview);
};
formAction(product,async f=>{
 protect();const old=products.find(p=>p.id===choose.value),id=old?.id??'dish-'+crypto.randomUUID();
 const name=String(f.get('name')).trim(),category=String(f.get('category')).trim();
 if(!name||!category)throw Error('الاسم والتصنيف مطلوبان.');
 let image=imageUrl(old?.image)||null;
 if(f.get('imageMode')==='remove')image=null;
 if(f.get('imageMode')==='upload'){
  const file=f.get('image');if(!validFile(file))throw Error('اختر JPG أو PNG أو WebP بحجم لا يتجاوز 4 ميغا.');
  const name=crypto.randomUUID()+'.'+extensions[file.type];
  await api('/storage/v1/object/sham-menu-images/'+name,{method:'POST',body:file});
  image=URL_BASE+'/storage/v1/object/public/sham-menu-images/'+name;
 }
 await api('/rest/v1/rpc/sham_product_save',{method:'POST',body:{p_id:id,p_name:name,p_category:category,p_description:String(f.get('description')).trim(),p_image:image,p_badge:String(f.get('badge')).trim()}});
 await load();render(id);announce('تم حفظ الصنف.');
});
formAction(prices,async f=>{
 protect();const branch=f.get('branch'),id=f.get('product'),price=Number(f.get('price')),stock=Number(f.get('stock'));
 if(!branches.some(b=>b.id===branch)||!products.some(p=>p.id===id)||f.get('price')===''||f.get('stock')===''||!Number.isInteger(price)||!Number.isInteger(stock)||price<0||price>100000000||stock<0||stock>1000000)throw Error('تحقق من الفرع والصنف والسعر والمخزون.');
 await api('/rest/v1/rpc/sham_menu_set',{method:'POST',body:{p_branch:branch,p_product:id,p_price:price,p_stock:stock}});
 await load();render(choose.value,branch,id);announce('تم حفظ السعر والمخزون لهذا الفرع فقط.');
});

function showBranch(){
 const b=branches.find(x=>x.id===el(settings,'branch').value);
 el(settings,'address').value=b?.address||'';el(settings,'fee').value=b?.delivery_fee??'';
 el(settings,'active').value='';
 $('openState').textContent=b?(b.active?'الحالة: مفتوح للطلبات':'الحالة: مغلق للطلبات'):'';
}
el(settings,'branch').onchange=showBranch;
formAction(settings,async f=>{
 protect(); const b=branches.find(x=>x.id===f.get('branch'));
 const address=String(f.get('address')).trim(), rawFee=f.get('fee'), fee=Number(rawFee);
 if(!b||!address||address.length>240||rawFee===''||!Number.isInteger(fee)||fee<0||fee>100000000)throw Error('تحقق من عنوان الفرع وأجرة التوصيل.');
 const active=f.get('active')==='yes'?true:f.get('active')==='no'?false:b.active;
 if(active&&!b.active&&!confirm('فتح هذا الفرع يتيح استقبال طلبات حقيقية. هل تريد فتحه الآن؟')){announce('لم تتغير حالة الفرع.');return}
 if(!active&&b.active&&!confirm('هل تريد إغلاق استقبال الطلبات لهذا الفرع؟')){announce('لم تتغير حالة الفرع.');return}
 await api('/rest/v1/rpc/sham_branch_save',{method:'POST',body:{p_branch:b.id,p_address:address,p_delivery_fee:fee,p_active:active}});
 await load();render();announce('تم حفظ إعدادات الفرع.');
});
