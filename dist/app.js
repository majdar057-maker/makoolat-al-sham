import {ensureWeightItem,isWeight,weightQty,qtyLabel,WEIGHT_MAX} from './weight.js';
import {nutritionTotal,NUTRITION_NOTE} from './nutrition.js';
import {BRANCHES,PRODUCTS,seed,nearest,distance,breakdown} from './data.js';
import {makeCustomer,addChime} from './customer-refresh.js?v=nutrition10';
import {adminView,staffBranch,staffOrders,staffClick,staffChange,staffSubmit,enhanceStaff,staffOrderExtras,assignReady,assignWaiting,driverManagement} from './staff-refresh.js?v=nutrition10';
import * as net from './cloud.js';
import { roomEnabled,startRoom,saveRoom,roomSuffix,roomConnected,showRoomDialog } from './presentation-room.js?v=connect9';
import { guest, guestConfig, guestMargins, GUEST_STORE, GUEST_SETTINGS, GUEST_TRACK } from './guest-showroom.js?v=nutrition10';
import {demoAllowed} from './demo-permissions.js';
import {receiptMarkup,printReceipt as invoicePrint} from './receipt.js?v=nutrition10';
import {displayMode,setMode,makeChrome,supportList,phoneValue} from './ops-tools.js?v=feedback5';
import {makeOrderMap,mapMarkup,lookupMap} from './order-map.js';
import {downloadSalesXlsx} from './xlsx.js?v=nutrition10';
import {initCustomer} from './customer-features.js?v=dynamic3';
import {initTracking} from './tracking.js';
import {initCashierFinance} from './cashier-finance.js';
const $=s=>document.querySelector(s),role=document.body.dataset.role,base=document.body.dataset.base,app=$('#app'),modal=$('#modal');
const store=guest?GUEST_STORE:'sham-counter-preview-3', profiles=guest?'sham-guest-profile-v1'+roomSuffix:'sham-profiles-preview-1', params=new URLSearchParams(location.search);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('en').format(n)+' ل.س', safe=x=>/^[\w-]{1,60}$/.test(x);
const stages={new:'وصل الطلب',accepted:'قيد التحضير',ready:'جاهز للتسليم',assigned:'عند السائق',done:'تم التسليم',canceled:'تم إلغاء الطلب'};
let branches=BRANCHES,db=read(),branch='',cart=[],suggest=null,loc=null,testLoc=false,gpsMsg='',note='',nickname='زبون تجريبي',checkoutType=guest?'delivery':'pickup',schedule='',area='',refCode=(params.get('ref')||'').slice(0,20),latest=null,chatOut='',profile=readProfile();
function read(){try{
 const current=JSON.parse(localStorage.getItem(store));if(current)return guest&&!net.cloudEnabled()?ensureWeightItem(current,branches):current;
 if(guest)return ensureWeightItem(seed(branches),branches);
 const old=JSON.parse(localStorage.getItem('sham-counter-preview-2'));if(!old)return seed(branches);
 const expected=seed(branches);
 const pristine=old.orders?.length===0&&Object.keys(old.stock||{}).length===Object.keys(expected.stock).length&&Object.entries(expected.stock).every(([bid,stocks])=>Object.keys(old.stock?.[bid]||{}).length===Object.keys(stocks).length&&Object.entries(stocks).every(([id,n])=>old.stock[bid][id]===(n?8:0)));
 if(pristine)old.stock=expected.stock;
 else for(const b of branches){const stock=old.stock?.[b.id];if(b.active&&stock?.wrap===8&&!old.orders?.some(o=>o.branch===b.id&&o.lines?.some(l=>l.id==='wrap')))stock.wrap=40;}
 localStorage.setItem(store,JSON.stringify(old));return old;
 }catch{return guest&&!net.cloudEnabled()?ensureWeightItem(seed(branches),branches):seed(branches)}}
function readProfile(){try{const p=localStorage.getItem(profiles);if(p&&safe(p))return p;const q='SHAM-'+crypto.randomUUID().slice(0,8).toUpperCase();localStorage.setItem(profiles,q);return q}catch{return 'SHAM-DEMO'}}
function save(){if(net.cloudEnabled())return Promise.resolve(true);if(guest&&roomEnabled)return saveRoom({state:db,settings:guestConfig()});try{localStorage.setItem(store,JSON.stringify(db))}catch{}return Promise.resolve(true)}
let checkoutPin=null,checkoutPhone='',cloudRequest=null;
const orderMap=makeOrderMap(base),chrome=makeChrome({role,base,pop});
const guestNet={
 who:()=>role==='delivery'?selectedGuestDriver():profile, cloudEnabled:()=>true, showcaseMode:true,
 query:async()=>guestConfig().promos.filter(p=>role==='sales'?p.audience!=='customers':p.audience!=='cashiers'),
 rpc:async(name,args)=>{
  if(name==='sham_referral_code')return profile;
  if(name==='sham_sales_margin')return guestMargins(db.orders,args.p_branch,args.p_date,dateKey);
  const o=db.orders.find(x=>Number(x.id)===args.p_order&&x.type==='delivery'&&x.status==='assigned');
  const log=GUEST_TRACK+String(args.p_order);
  if(name==='sham_driver_last')return o?.profile===profile?JSON.parse(localStorage.getItem(log)||'null'):null;
  if(!o||o.assignedDriver!==selectedGuestDriver()||role!=='delivery')return null;
  if(name==='sham_driver_stop'){localStorage.removeItem(log);return null;}
  if(name==='sham_driver_ping'){localStorage.setItem(log,JSON.stringify({lat:args.p_lat,lon:args.p_lon,updated_at:new Date().toISOString()}));return null;}
 }
};
function selectedGuestDriver(){const driver=staffOrders(staffContext()).find(o=>o.status==='assigned'&&o.assignedDriver);return driver?.assignedDriver||'';}
const cf=(guest||net.showcaseMode)&&role==='customer'?initCustomer({net:guest?guestNet:net,base,modal,pop}):null;
const tracking=(guest||net.showcaseMode)&&['customer','delivery'].includes(role)?initTracking({net:guest?guestNet:net,role,base}):null;
const cashierFinance=(guest||net.showcaseMode)&&role==='sales'?initCashierFinance({net:guest?guestNet:net,base}):null;
if(guest||net.showcaseMode){document.body.classList.add('sham-show-features');for(const style of ['showcase-features.css',...(cf?['customer-features.css']:[]),...(cashierFinance?['cashier-finance.css']:[])]){const link=document.createElement('link');link.rel='stylesheet';link.href=base+style;document.head.append(link);}}
let orderNote='';
document.addEventListener('input',e=>{if(e.target.id==='show-order-note')orderNote=e.target.value.slice(0,240);});
function branchBy(id){return branches.find(b=>b.id===id)}
const carts=Object.create(null);
function useCart(id){if(branch)carts[branch]=cart;branch=id;cart=carts[id]??(carts[id]=[]);}
function pick(id){if(!branchBy(id)?.active)return;useCart(id);setView('home');}
function shopItems(){return db.products.filter(p=>(db.stock[branch]?.[p.group]??0)>=p.units)}
function opts(){return '<option value="">اختار فرعاً</option>'+branches.map(b=>`<option value="${esc(b.id)}" ${b.id===branch?'selected':''} ${b.active?'':'disabled'}>${esc(b.name)}${b.active?'':net.showcaseMode?' (مغلق)':' (قريباً)'}</option>`).join('')}
function selects(){return `<div class="branches"><select class="ctrl" data-change="branch" aria-label="كل الفروع">${opts()}</select><button data-act="gps">استخدم موقعي</button></div>`}
function status(s){return stages[s]||s}
function pop(content){modal.innerHTML=content+'<div class="btns"><button type="button" class="sec" data-act="close">إغلاق</button></div>';if(!modal.open)modal.showModal()}
const iconPaths={
 home:'<path d="M3 11l9-8 9 8v9h-6v-5H9v5H3z"/>',orders:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6"/>',
 cart:'<path d="M3 4h3l2 11h10l3-7H7m2 12h.1m8 0h.1" />',branches:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1116 0z"/><circle cx="12" cy="10" r="2"/>',
 drivers:'<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 17 10 9h4l4 9m-8-9-3-3H5m9 3 2-4h3"/>',
 account:'<circle cx="12" cy="8" r="3.5"/><path d="M4 20a8 8 0 0116 0"/>',gift:'<path d="M4 10h16v11H4zM3 6h18v4H3zm9 0v15M12 6C5 6 6 0 9 2c1 1 3 4 3 4zm0 0c7 0 6-6 3-4-1 1-3 4-3 4z"/>'
};
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[k]||''}</svg>`;
let view='home',driverView='home',salesView='orders',staffAccount=null,remoteError='';
const refreshed=makeCustomer({render:()=>render(),setView:v=>setView(v)});
const staffContext=()=>({role,branch,branches,db,base,driverView,salesView,render,save,pop,modal,guest:guest&&!net.cloudEnabled(),settings:guestConfig(),membership:staffAccount?{branch_id:staffAccount.branch,driver_id:staffAccount.role==='delivery'?staffAccount.user_id:null}:null,mutate:net.cloudEnabled()?remoteStaff:null});
const staffCan=(key,b=staffBranch(staffContext()))=>!guest||net.cloudEnabled()||role==='admin'||demoAllowed(guestConfig(),b,role,key);
const permissionNotice='<p class="notice">هذا القسم غير متاح حسب صلاحيات الفرع. راجع الإدارة.</p>';
function clock24(){return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Damascus',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());}
const dateKey=stamp=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Damascus'}).format(new Date(stamp));
const clockText=stamp=>new Intl.DateTimeFormat('ar-SY-u-nu-latn',{timeZone:'Asia/Damascus',hour:'2-digit',minute:'2-digit'}).format(new Date(stamp));
const demoDest='ساحة العباسيين، دمشق (عنوان تجريبي)';
function setView(v){view=v;render();window.scrollTo({top:0,behavior:'instant'});}
function navRender(){
 const target=$('#app-nav');if(!target)return;
 const list=role==='customer'?[['home','الرئيسية'],['orders','طلباتي'],['cart','السلة'],['branches','الفروع'],['account','حسابي']]:role==='delivery'?[['home','الرئيسية'],['orders','الطلبات'],['account','حسابي']]:role==='sales'?[['orders','طلبات الزبائن'],['cart','المبيعات'],['branches','الأصناف'],...(guest&&!net.cloudEnabled()?[['drivers','السائقون']]:[])]:[];
 target.hidden=!list.length;const active=role==='customer'?view:role==='delivery'?driverView:salesView;
 target.innerHTML=list.map(([k,label])=>`<button data-act="nav" data-id="${k}" type="button" ${active===k?'aria-current="page"':''}>${ico(k)}${esc(label)}${role==='customer'&&k==='cart'&&cart.length?`<span class="count">${cart.length}</span>`:''}</button>`).join('');
}
function totals(){if(net.cloudEnabled()){const sub=cart.reduce((n,x)=>n+x.price*x.qty,0),del=checkoutType==='pickup'?0:Number(branchBy(branch)?.delivery_fee||0);return {sub,cut:0,del,used:0,total:sub+del}}const km=loc&&branchBy(branch)?.lat?distance(loc,branchBy(branch)):3;return breakdown(cart,db.config,km,checkoutType==='pickup',!db.customers[profile],!!db.customers[refCode]&&refCode!==profile&&!db.customers[profile],0)}
const showcaseAddress='عنوان تدريب داخل النسخة التجريبية';
let reopenCheckoutAfterLogin=false;
function basket(){
 const t=totals(),nutrition=nutritionTotal(cart);
 pop(`<h2 id="modal-heading">سلّتك · ${esc(branchBy(branch)?.name||'')}</h2><p class="dim">${net.showcaseMode?'طلب تدريبي فقط. لا تُدخل أي معلومات شخصية.':net.cloudEnabled()?'الدفع نقداً عند الاستلام. تحقق من التفاصيل قبل التأكيد.':'الطلب للتجربة فقط، لا تستخدم معلومات تواصل أو عنواناً حقيقياً.'}</p>
 ${cart.map((l,i)=>`<div class="orderline"><div><b>${esc(l.name)} × ${esc(qtyLabel(l))}</b><br><small>${esc(l.note)}</small></div><span class="price">${money(l.qty*l.price)}</span><button class="sec" data-act="remove" data-id="${i}">إزالة</button></div>`).join('')||'<p>السلة فاضية.</p>'}
 ${cart.length?`<div class="summary gap">${net.cloudEnabled()?'':`<p>باقي ${money(Math.max(0,db.config.free-t.sub))} على التوصيل المجاني.</p>`}
 <label class="field">طريقة الاستلام<select class="ctrl" id="delivery-type" data-change="delivery"><option value="pickup" ${checkoutType==='pickup'?'selected':''}>استلام من الفرع</option><option value="delivery" ${checkoutType==='delivery'?'selected':''}>توصيل ${net.cloudEnabled()?'':'تجريبي'}</option></select></label>
 ${checkoutType==='delivery'?(guest||net.showcaseMode?`<p class="dim">${showcaseAddress}</p>`:`<label class="field">عنوان التوصيل<input id="sham-dest" class="ctrl" maxlength="160" placeholder="${net.cloudEnabled()?'المنطقة والشارع ورقم البناء':'عنوان تجريبي، مثال: ساحة العباسيين'}" value="${esc(area)}"></label>
 <label class="field">هاتف للتواصل (اختياري)<input id="sham-phone" class="ctrl" dir="ltr" type="tel" maxlength="25" value="${esc(checkoutPhone)}"></label>${mapMarkup(checkoutPin)}`):''}
 <label class="field">وقت اليوم (فارغ = الآن)<input id="schedule" class="ctrl" type="time" value="${esc(schedule)}"></label>
 ${guest||net.showcaseMode?`<label class="field">ملاحظة على الطلب (اختياري)<textarea class="ctrl" id="show-order-note" maxlength="240" rows="2" placeholder="مثلاً: بدون مخلّل">${esc(orderNote)}</textarea></label>${checkoutType==='delivery'&&branchBy(branch)?.eta_minutes?`<p class="dim">الوقت المتوقع من بدء التحضير: ${esc(branchBy(branch).eta_minutes)} دقيقة</p>`:''}`:''}
 ${net.cloudEnabled()?'':`<label class="field">رمز الإحالة (اختياري)<input id="ref" class="ctrl" maxlength="20" value="${esc(refCode)}" dir="ltr"></label>`}
 ${guest&&!net.cloudEnabled()&&!roomEnabled?`<p class="notice">هذا الطلب محلي لهذا الجهاز فقط. <button type="button" class="sec" data-act="link-room">ربط أجهزة العرض</button></p>`:''}
 ${cart.length?`<p class="sc-cart-nutrition"><b>تغذية السلة بالتقدير: ${nutrition.kcal} سعرة · ${nutrition.protein} غ بروتين</b><br><small>${esc(NUTRITION_NOTE)}${nutrition.missing?' · لا تشمل الأصناف بلا تقدير':''}</small></p>`:''}
 <b>الوجبات: ${money(t.sub)} · التوصيل: ${money(t.del)} · الخصم: ${money(t.cut+t.used)}</b>
 <span class="price">كاش عند الاستلام: ${money(t.total)}</span><button data-act="place">تأكيد طلب ${net.cloudEnabled()&&!net.showcaseMode?'':'تجريبي'}</button></div>`:''}`);
 orderMap.bind(modal.querySelector('.checkout-map'),checkoutPin);
}
async function orderStart(){
 if(!cart.length)return;
 if(guest&&!net.cloudEnabled()){if(!roomEnabled&&!confirm('هذا الجهاز غير مربوط بغرفة العرض. الطلب لن يصل إلى الكاشير أو التوصيل على جهاز آخر. متابعة كتجربة محلية فقط؟')){showRoomDialog();return;}if(roomEnabled&&!roomConnected()){alert('انتظر حتى يظهر متصل بغرفة العرض ثم أعد التأكيد.');return;}}
 if(guest&&!branchBy(branch)?.active){alert('الفرع مغلق حالياً.');return;}
 const time=$('#schedule').value;
 const address=checkoutType==='delivery'?(guest||net.showcaseMode?showcaseAddress:($('#sham-dest')?.value||'').trim()):null;
 const number=!net.showcaseMode&&checkoutType==='delivery'?($('#sham-phone')?.value||'').trim():'';
 const phone=number?phoneValue(number):null;
 if(number&&!phone){alert('رقم التواصل غير صالح. اكتب الرقم بالأرقام أو اتركه فارغاً.');return}
 if(time&&time<=clock24()){alert('اختار وقت لاحق اليوم بتوقيت دمشق.');return}
 if(net.cloudEnabled()){
  if(!net.who()){if(net.showcaseMode){schedule=time;reopenCheckoutAfterLogin=true;}loginBox();return}
  area=address||'';
  if(checkoutType==='delivery'&&area.length<5&&!checkoutPin){alert('اكتب عنوان التوصيل.');return}
  const submit=modal.querySelector('[data-act=place]');if(submit.disabled)return;submit.disabled=true;
  const args={p_branch:branch,p_lines:cart.map(x=>({id:x.id,qty:x.qty,note:net.showcaseMode?'':x.note})),p_type:checkoutType,p_destination:checkoutType==='delivery'?(area||(checkoutPin?'دبوس موقع التوصيل':null)):null,p_time:time||'الآن',p_contact_phone:phone,p_pin:!net.showcaseMode&&checkoutType==='delivery'?checkoutPin:null};
  if(net.showcaseMode){args.p_expected_price=totals().total;args.p_note=orderNote.trim()||null;}
  const sig=JSON.stringify(args);if(cloudRequest?.sig!==sig)cloudRequest={sig,id:crypto.randomUUID()};args.p_request=cloudRequest.id;
  try{await net.rpc(net.showcaseMode?'sham_place_features':'sham_place',args);cloudRequest=null;orderNote='';cart.length=0;schedule='';area='';checkoutPhone='';checkoutPin=null;modal.close();await refreshCloud();setView('orders')}catch(err){alert(err.message);submit.disabled=false}
  return
 }
 db=read();const need={};for(const l of cart){const p=db.products.find(x=>x.id===l.id);if(!p||db.prices[branch]?.[l.id]!== (isWeight(l)?l.pricePer100:l.price)){alert('السعر تغيّر. راجع السلة بالفرع.');return}need[p.group]=(need[p.group]||0)+l.qty*p.units;}
 if(Object.entries(need).some(([k,n])=>(db.stock[branch]?.[k]||0)<n)){alert('كمية غير متاحة حالياً.');return}
 for(const [k,n] of Object.entries(need))db.stock[branch][k]-=n;
 refCode=($('#ref').value||'').trim().toUpperCase();const t=totals();const inviter=!!db.customers[refCode]&&refCode!==profile&&!db.customers[profile]?refCode:null;
 const o={destination:checkoutType==='delivery'?(address||(checkoutPin?'دبوس موقع التوصيل':demoDest)):null,contactPhone:phone,pin:checkoutType==='delivery'?checkoutPin:null,id:guest?String(Date.now()*1000+crypto.getRandomValues(new Uint16Array(1))[0]%1000):crypto.randomUUID().slice(0,8).toUpperCase(),lines:guest?cart.map(l=>({...l,unitCost:guestConfig().costs[branch]?.[l.id]==null?null:guestConfig().costs[branch][l.id]/(isWeight(l)?100:1)})):cart.slice(),order_note:guest?orderNote.trim():null,eta_minutes:guest?branchBy(branch)?.eta_minutes:null,branch,profile,type:checkoutType,time:time||'الآن',status:'new',price:t.total,sub:t.sub,deliveryFee:t.del,discount:t.cut,creditsUsed:t.used,pricing:{discountRate:t.sub?t.cut/t.sub:0,deliveryFee:t.del,used:t.used,freeAtOrder:db.config.free,baseDeliveryFee:checkoutType==='pickup'?0:Math.ceil(loc&&branchBy(branch)?.lat?distance(loc,branchBy(branch)):3)*db.config.perKm},method:'كاش',at:new Date().toISOString(),inviter};
 db.customers[profile]=true;db.orders.push(o);if(!await save())return;orderNote='';cart.length=0;schedule='';area='';checkoutPhone='';checkoutPin=null;latest=o.id;try{localStorage.setItem(guest?'sham-guest-last-order'+roomSuffix:'sham-last-order',latest)}catch{}modal.close();setView('orders');
}
function dash(){
 const captions={delivery:['لوحة التوصيل','الطلبات المسندة إلى السائق التجريبي.'],sales:['المبيعات والكاشير','تصفية الفرع، متابعة الطلبات وطباعة الفاتورة.'],admin:['الإدارة العامة','تعديل بيانات المنيو والعروض التجريبية لهذا المتصفح.']};
 const [title,subtitle]=captions[role];const selection=staffOrders(staffContext());
 if(role==='admin'){
  const panel=adminView();
  if(panel==='overview'||panel==='orders')return '';
  if(panel==='stock')return `<section class="section"><h1>الأسعار والمخزون</h1>${branchForm()}${branch?(net.cloudEnabled()?'<p class="notice">تعديل المخزون السحابي خارج المعاينة.</p>':stockForm()):'<p class="notice">اختار فرعاً.</p>'}</section>`;
  if(net.cloudEnabled())return '<p class="notice">تعديل الكتالوج والإعدادات السحابية غير مفعّل بهالمعاينة.</p>';
  if(panel==='catalogue')return `<section class="section"><h1>المنيو والأصناف</h1><form class="box" id="new-product"><h3>إضافة صنف أو تصنيف</h3><label class="field">الاسم<input class="ctrl" maxlength="70" required name="name"></label><label class="field">التصنيف (جديد أو موجود)<input class="ctrl" maxlength="50" required name="category"></label><label class="field">الوصف<input class="ctrl" maxlength="100" name="description"></label><label class="field">السعر التجريبي<input type="number" min="0" max="100000000" class="ctrl" required name="price"></label><button>إضافة الصنف</button></form></section>`;
  return `<section class="section"><h1>الإعدادات</h1><form class="box" id="settings"><h3>الإعدادات والعروض</h3>${[['first','خصم أول طلب %',100],['referral','خصم الإحالة %',100],['driverRate','أجرة السائق للطلب في المعاينة',1000000],['free','حد التوصيل المجاني',100000000],['perKm','أجرة الكيلومتر',1000000]].map(([k,l,max])=>`<label class="field">${l}<input required class="ctrl" type="number" min="0" max="${max}" name="${k}" value="${db.config[k]??0}"></label>`).join('')}
 <label class="field">رسالة عرض داخل الموقع<input class="ctrl" maxlength="80" name="promo" value="${esc(db.config.promo)}"></label><button>حفظ الإعدادات</button></form><p><a href="../">واجهة الزبون</a></p></section>`;
 }
 if(role==='sales')return salesDashboard(selection);
 return driverDashboard(selection);
}
const currentDay=()=>dateKey(Date.now());
let salesDate='';
function reportRows(list){
 const rows=new Map();
 for(const o of list)for(const l of o.lines){
  const k=l.id||l.name,n=rows.get(k)||{name:l.name,qty:0,total:0,weightBased:isWeight(l)};
  n.qty+=l.qty;n.total+=l.qty*l.price;rows.set(k,n);
 }
 return [...rows.values()].sort((a,b)=>b.qty-a.qty||a.name.localeCompare(b.name,'ar'));
}
function salesData(list){
 const date=salesDate||currentDay(),
 orders=list.filter(o=>o.status==='done'&&dateKey(o.deliveredAt||o.at)===date).map(o=>({...o,branchName:branchBy(o.branch)?.name,status:'تم التسليم'}));
 return {date,branch:branchBy(branch)?.name||'كل الفروع',orders,summary:reportRows(orders)};
}
function salesDashboard(selection){
 const hero=(label,help)=>`<header class="dash-hero"><h1>${label}</h1><p>${help}</p></header>`;
 if(salesView==='drivers')return `<section class="section">${hero('إدارة السائقين','أضف السائقين وعدّل أسماءهم وتوفّرهم حسب الفرع.')}${branchForm()}${driverManagement(staffContext())}</section>`;
 if(salesView==='branches'&&!staffCan('menu'))return `<section class="section">${branchForm()}${permissionNotice}</section>`;
 if(salesView==='cart'&&!staffCan('reports'))return `<section class="section">${branchForm()}${permissionNotice}</section>`;
 if(salesView==='branches')return `<section class="section">${hero('أصناف الفروع','شوف المنيو والسعر والمخزون التجريبي حسب الفرع.')}${branchForm()}
 ${branch?`<div class="grid">${db.products.map(p=>`<article class="box"><h3>${esc(p.name)}</h3><span class="tag">${esc(p.category)}</span><p class="gap">${money(db.prices[branch]?.[p.id]??p.price)}${isWeight(p)?' / 100 غ':''} · ${(db.stock[branch]?.[p.group]??0)>=p.units?'متاح':'غير متاح'}</p></article>`).join('')}</div>`:'<p class="notice">اختار فرعاً لإظهار الأصناف.</p>'}</section>`;
 if(salesView==='cart'){
  const r=salesData(selection),units=r.summary.filter(x=>!isWeight(x)).reduce((n,x)=>n+x.qty,0),grams=r.summary.filter(isWeight).reduce((n,x)=>n+x.qty,0);
  return `<section class="section">${hero('ملخّص المبيعات','عدد كل صنف من الطلبات المسلّمة، من دون تفصيل كل قطعة كسطر.')}${branchForm()}
  <label class="field">تاريخ التقرير<input class="ctrl" type="date" data-change="sales-date" value="${esc(r.date)}"></label>
  <div class="kpis"><div class="box">إجمالي الوحدات<strong>${units}</strong>${grams?`<small>الوزن المباع: ${grams} غ</small>`:''}</div><div class="box">الطلبات المسلّمة<strong>${r.orders.length}</strong></div><div class="box">الكاش المقبوض<strong>${money(r.orders.reduce((n,o)=>n+o.price,0))}</strong></div></div>
  <div class="row between gap"><h2>المبيعات حسب الصنف</h2><button data-act="xlsx" ${r.orders.length?'':'disabled'}>تصدير Excel</button></div>
  <div class="report-grid"><div class="report-row report-head"><span>الصنف</span><span>الكمية</span><span>القيمة قبل الخصم</span></div>${r.summary.map(x=>`<div class="report-row"><strong>${esc(x.name)}</strong><b>${esc(qtyLabel(x))}</b><span>${money(x.total)}</span></div>`).join('')||'<p class="notice">ما في مبيعات مسلّمة بهاليوم.</p>'}</div></section>`;
 }
 if(!staffCan('orders'))return `<section class="section">${branchForm()}${permissionNotice}</section>`;
 const queue=selection.filter(x=>!['done','canceled','cancelled'].includes(x.status));
 const other=guest&&roomEnabled?branches.filter(b=>b.active&&b.id!==branch&&staffCan('orders',b.id)).map(b=>({b,count:db.orders.filter(o=>o.branch===b.id&&!['done','canceled','cancelled'].includes(o.status)).length})).filter(x=>x.count):[];
 const branchHint=other.length?`<div class="room-branch-hint"><b>في طلبات بفرع مختلف ضمن العرض</b><div>${other.map(x=>`<button class="sec" type="button" data-act="demo-switch-branch" data-id="${esc(x.b.id)}">${esc(x.b.name)} · ${x.count}</button>`).join('')}</div></div>`:'';

 return `<section class="section">${hero('طلبات الزبائن','شوف الوجبات والكميات والملاحظات قبل ما تبدأ التحضير.')}${branchForm()}${branchHint}${kpis(selection)}<div class="panels gap">${queue.slice().reverse().map(orderCard).join('')||'<p class="notice">ما في طلبات قيد العمل. جرّب طلباً من واجهة الزبائن.</p>'}</div></section>`;
}
function driverDashboard(selection){
 const mine=selection.filter(x=>x.type==='delivery'&&['assigned','done'].includes(x.status)),done=mine.filter(x=>x.status==='done'&&dateKey(x.deliveredAt||x.at)===currentDay()),pending=mine.filter(x=>x.status==='assigned');
 const pay=done.reduce((a,x)=>a+(x.driverPay||0),0),cash=done.reduce((a,x)=>a+x.price,0);
 if(!staffCan(driverView==='account'?'earnings':'orders'))return `<section class="section">${branchForm()}${permissionNotice}</section>`;
 if(driverView==='account')return `<section class="section"><header class="dash-hero"><h1>حسابي</h1><p>أجرة السائق ومبالغ الطلبات منفصلين.</p></header><div class="kpis"><div class="box">أجرتي المسجلة اليوم<strong>${money(pay)}</strong></div><div class="box">كاش الطلبات المقبوض<strong>${money(cash)}</strong></div></div><p class="notice">تجريبي فقط. ما في صرف راتب أو دفع من الموقع.</p></section>`;
 if(driverView==='orders')return `<section class="section"><header class="dash-hero"><h1>طلبات التوصيل</h1><p>العنوان والمبلغ والأصناف على نفس البطاقة.</p></header>${branchForm()}<div class="panels gap">${pending.map(orderCard).join('')||'<p class="notice">ما في طلب مسند لهالسائق. الطلب بيظهر بعد ما الكاشير يجهّزه ويسنده لسائق من نفس الفرع.</p>'}</div></section>`;
 return `<section class="section"><header class="dash-hero"><h1>الرئيسية · التوصيل</h1><p>طلبات اليوم حسب الفرع والسائق المختار. الطلب يظهر بعد التجهيز والإسناد من الكاشير.</p></header>${branchForm()}<div class="kpis"><div class="box">طلبات جديدة<strong>${pending.length}</strong></div><div class="box">تم توصيله اليوم<strong>${done.length}</strong></div>${staffCan('earnings')?`<div class="box">أجرة اليوم<strong>${money(pay)}</strong></div>`:''}</div><h2 class="gap">ملخّص الفروع</h2><div class="report-grid"><div class="report-row report-head"><span>الفرع</span><span>المسلّم اليوم</span><span>أجرة السائق</span></div>${[...new Set(done.map(x=>x.branch))].map(id=>{const x=done.filter(q=>q.branch===id);return `<div class="report-row"><strong>${esc(branchBy(id)?.name)}</strong><b>${x.length}</b><span>${money(x.reduce((n,o)=>n+(o.driverPay||0),0))}</span></div>`}).join('')||'<p class="notice">لا توصيلات مسلّمة اليوم.</p>'}</div><div class="panels gap">${pending.map(orderCard).join('')}</div></section>`;
}

function branchForm(){return `<label class="field">الفرع<select class="ctrl" data-change="branch">${opts()}</select></label>`}
function kpis(list){const done=list.filter(x=>x.status==='done'),ratings=done.filter(x=>x.rating);return `<div class="kpis"><div class="box">الطلبات<strong>${list.length}</strong></div><div class="box">الكاش المسجل بالتسليم<strong>${money(done.reduce((a,x)=>a+x.price,0))}</strong></div><div class="box">متوسط تقييم الأكل<strong>${ratings.length?(ratings.reduce((a,x)=>a+x.rating.food,0)/ratings.length).toFixed(1):'غير متاح'}</strong></div></div>`}
function stockForm(){return `<form id="stock" class="panels">${db.products.map(p=>`<div class="box"><h3>${esc(p.name)}</h3><div class="row"><label class="field">سعر الفرع<input name="price:${esc(p.id)}" class="ctrl" type="number" min="0" max="100000000" required value="${db.prices[branch]?.[p.id]??p.price}"></label><label class="field">القطع المتاحة<input name="qty:${esc(p.group)}" class="ctrl" type="number" min="0" max="100000" required value="${db.stock[branch]?.[p.group]??0}"></label></div></div>`).join('')}<button>حفظ أسعار ومخزون الفرع</button></form>`}
function orderCard(o){
 const next=role==='delivery'?(o.status==='assigned'?'done':''):{new:'accepted',accepted:'ready',ready:o.type==='delivery'?'assigned':'done'}[o.status];
 const labels={accepted:'قبول وطباعة',ready:o.type==='delivery'?'جاهز للتوصيل':'جاهز للاستلام',assigned:'إسناد للسائق',done:'تم التسليم وقبض الكاش'};
 const address=o.destination===demoDest?'ساحة العباسيين، دمشق':o.destination;
 const map=lookupMap(true,o.pin,address),tel=phoneValue(o.contactPhone||o.contact_phone);
 return `<article class="box order"><div class="row between"><h3>طلب #${esc(o.id)}</h3><span class="tag">${status(o.status)}</span></div><small>${esc(branchBy(o.branch)?.name)} · ${esc(o.time==='الآن'?clockText(o.at):o.time)} · ${o.type==='pickup'?'استلام':'توصيل'}</small>${(guest||net.showcaseMode)&&o.order_note?`<p class="notice">ملاحظة الطلب: ${esc(o.order_note)}</p>`:''}<div class="suite-order-lines"><p class="suite-order-lines-label">تفاصيل الأصناف</p>${o.lines.map(l=>`<div class="suite-order-line"><span>${esc(l.name)}${l.note?`<small>${esc(l.note)}</small>`:''}</span><b>× ${esc(qtyLabel(l))}</b></div>`).join('')}</div><b class="price">المطلوب قبضه: ${money(o.price)}</b>${o.destination?`<p>عنوان التوصيل: ${esc(o.destination)}</p>`:''}${role==='delivery'&&staffCan('earnings',o.branch)?`<small>أجرتك للطلب: ${o.driverPay?money(o.driverPay):'غير محددة'}</small>`:''}<div class="row">${next&&staffCan(role==='delivery'?'complete':'process',o.branch)?`<button data-act="advance" data-id="${esc(o.id)}" data-next="${next}">${labels[next]}</button>`:''}
  ${role==='delivery'&&map&&staffCan('map',o.branch)?`<a class="btn sec" href="${esc(map.href)}" target="_blank" rel="noopener">${map.confirmed?'بدء التوجيه إلى الدبوس':'ابحث عن العنوان على Google Maps'}</a>`:''}
 ${['sales','delivery'].includes(role)&&staffCan('contact',o.branch)?(tel&&!(guest||net.showcaseMode)?`<a class="btn sec" href="tel:${esc(tel)}" aria-label="اتصل بالزبون لهذا الطلب">اتصل بالزبون</a>`:(guest||net.showcaseMode)?`<button class="sec" type="button" data-act="demo-contact" data-id="${esc(o.id)}">اتصل بالزبون</button>`:'<small class="dim">لا يوجد رقم للاتصال بالزبون.</small>'):''}
 ${(role==='sales'||role==='admin')&&staffCan('print',o.branch)?`<button class="sec" type="button" data-act="receipt" data-id="${esc(o.id)}">الفاتورة</button>`:''}</div>${staffOrderExtras(o,staffContext())}</article>`;
}
function invoiceOptions(o){return {branchName:branchBy(o.branch)?.name,role};}
function invoiceOrder(o){return {...o,deliveryFee:o.deliveryFee??o.delivery_fee??o.pricing?.deliveryFee??0,discount:o.discount??Math.round((o.sub||0)*(o.pricing?.discountRate||0)),creditsUsed:o.creditsUsed??o.pricing?.used??0};}
function printReceipt(o){invoicePrint(invoiceOrder(o),invoiceOptions(o));}
function invoicesForMe(){return role==='customer'?db.orders.filter(o=>o.profile===profile):staffCan('orders')?staffOrders(staffContext()):[];}
function showInvoice(id){const o=invoicesForMe().find(x=>x.id===id);if(!o||(role!=='customer'&&!staffCan('print',o.branch)))return;pop('<h2 id="modal-heading">'+(role==='customer'?'فاتورة طلبك':'عرض الفاتورة')+'</h2>'+receiptMarkup(invoiceOrder(o),invoiceOptions(o))+(role==='customer'?'':'<button type="button" data-act="receipt-print" data-id="'+esc(o.id)+'">اطبع الفاتورة</button>'));}
function addInline(id,el){
 const p=shopItems().find(x=>x.id===id);if(!p)return;
 const line=refreshed.inlineLine(el);if(!line)return;
 const count=cart.filter(x=>db.products.find(q=>q.id===x.id)?.group===p.group).reduce((a,x)=>a+x.qty*(db.products.find(q=>q.id===x.id)?.units??1),0);
 if(count+line.qty*p.units>db.stock[branch][p.group]){alert('الكمية المطلوبة مو متوفرة حالياً بهالفرع.');return;}
 const same=cart.find(x=>x.id===id&&x.note===line.note);
 const weighted=isWeight(p),price=db.prices[branch][id];if(weighted&&(!weightQty(line.qty)||!Number.isInteger(price)||price%100)){alert('سعر أو وزن الصنف غير مضبوط. راجع الإدارة.');return;}
 if(same&&same.qty+line.qty<=(weighted?WEIGHT_MAX:99))same.qty+=line.qty;else cart.push({id,name:p.name,qty:line.qty,price:weighted?price/100:price,note:line.note,...(weighted?{weightBased:true,pricePer100:price}: {})});
 refreshed.clearInline(id);addChime();render();
 const c=document.querySelector('#app-nav button[data-id=cart]');if(c){c.classList.remove('cart-pop');requestAnimationFrame(()=>c.classList.add('cart-pop'))}
}
async function advance(id,next){
 const o=staffOrders(staffContext()).find(x=>x.id===id), allowed=role==='sales'?{new:'accepted',accepted:'ready',ready:o?.type==='delivery'?'assigned':'done'}:role==='delivery'?{assigned:'done'}:{};
 if(!o||allowed[o.status]!==next||!staffCan('orders',o.branch)||!staffCan(role==='delivery'?'complete':'process',o.branch))return;
 if(net.cloudEnabled()){try{await net.rpc('sham_advance',{p_order:Number(id),p_next:next});await refreshCloud();render();if(next==='accepted'&&staffCan('print',o.branch))printReceipt(o)}catch(e){alert(e.message)}return;}
 if(next==='assigned'){if(!assignReady(o,db,o.branch)){alert('ما في سائق متاح حالياً؛ الطلب محفوظ بانتظار السائق.');return}}
 else {o.status=next; if(next==='ready'){o.readyAt=new Date().toISOString();if(o.type==='delivery')assignReady(o,db,o.branch);}
 if(next==='done'){o.deliveredAt=new Date().toISOString();if(role==='delivery')assignWaiting(o.branch,db);}}
 if(!await save())return;render();if(next==='accepted'&&staffCan('print',o.branch))printReceipt(o)
}
async function remoteStaff(kind,o,input){
 if(kind==='cancel')await net.rpc('sham_cancel',{p_order:Number(o.id),p_reason:input.reason});
 else {const lines=o.lines.map((l,i)=>({id:l.id,qty:Number(input['qty-'+i]??l.qty),note:input['note-'+i]??l.note}));await net.rpc('sham_change',{p_order:Number(o.id),p_lines:lines,p_reason:input.reason});}
 await refreshCloud();
}

function chat(){pop(`<h2 id="modal-heading">مساعد المنيو</h2><p class="dim">إجابات تجريبية مبنية على المنيو، مو Gemini مباشر.</p><div class="row"><button class="sec" data-act="ask" data-id="popular">شو الأكلات المشهورة؟</button><button class="sec" data-act="ask" data-id="new">شو الجديد؟</button><button class="sec" data-act="ask" data-id="nutrition">السعرات والبروتين</button></div><p class="notice" role="status">${esc(chatOut||'اختار سؤالك.')}</p>`)}
function invite(){const url=new URL(guest?'./':base,location.href);url.searchParams.set('ref',profile);pop(`<h2 id="modal-heading">ادعُ صديق</h2><p>رمزك التجريبي <b dir="ltr">${profile}</b>. بيفتح رابط صفحة الزبائن؛ المكافآت هنا محاكاة محلية.</p><label class="field">رابط الإحالة<input class="ctrl" value="${esc(url.href)}" readonly></label><button data-act="copy" data-id="${esc(url.href)}">انسخ رابط الدعوة</button>`)}
function locate(){suggest=null;gpsMsg='عم نطلب إذن الموقع…';render();if(!navigator.geolocation){gpsMsg='ما توفر الموقع. اختار من كل الفروع.';render();return}navigator.geolocation.getCurrentPosition(p=>{loc={lat:p.coords.latitude,lon:p.coords.longitude};suggest=nearest(branches,loc);gpsMsg=suggest?`الأقرب بين الفروع ذات الإحداثيات المعتمدة: ${suggest.b.name} (${suggest.km.toFixed(1)} كم بخط مباشر)`:'وصل موقعك، بس إحداثيات الفروع لسه مو معتمدة. القائمة كاملة من دون اقتراح.';render()},()=>{loc=null;suggest=null;gpsMsg='الموقع مطفّى أو الإذن مرفوض. اختار من قائمة الفروع.';render()},{timeout:6500,maximumAge:0,enableHighAccuracy:false})}
function render(){
 if(guest){const setup=guestConfig();branches=BRANCHES.map(b=>{const x=setup.display[b.id];return {...b,service_state:x?.state||(b.active?'available':'closed'),active:x?x.state!=='closed':b.active,eta_minutes:x?.eta??(b.active?35:null),image:x?.photo||null};});}
 if(guest&&!net.cloudEnabled())ensureWeightItem(db,branches);
 const context={view,db,branch,branches,cart,carts,profile,base,loc,suggest,gpsMsg,clockText,featureMode:guest||net.showcaseMode};
 app.innerHTML=net.cloudEnabled()&&role!=='customer'&&!staffAccount?'<section class="section"><h1>دخول موظفي مأكولات الشام</h1><p class="notice">الدخول بحساب الفرع عبر الإنترنت لحماية طلبات الزبائن.</p><button data-act="cloud-login">سجّل دخول</button></section>':role==='customer'?refreshed.render(context):enhanceStaff(dash(),staffContext());
 if(role==='customer')refreshed.afterRender();navRender();chrome.feed(invoicesForMe(),branches);chrome.toolbar(branch);
 if(net.cloudEnabled()&&role!=='admin'&&role!=='customer'&&!staffAccount)$('#app-nav').hidden=true;
 if(net.cloudEnabled()&&remoteError)app.insertAdjacentHTML('afterbegin','<p class="notice" role="status">'+esc(remoteError)+'</p>');
 if(net.cloudEnabled()&&role==='delivery'&&staffAccount)app.insertAdjacentHTML('beforeend','<button class="sec" data-act="cloud-available">'+(staffAccount.available?'وقف استقبال الطلبات':'أنا متاح للتوصيل')+'</button>');
 if(net.cloudEnabled()&&(role==='customer'||staffAccount))app.insertAdjacentHTML('beforeend',net.who()?'<button class="sec" data-act="cloud-logout">تسجيل الخروج</button>':'<button class="sec" data-act="cloud-login">تسجيل الدخول للطلب</button>');
 if(guest&&cashierFinance&&salesView==='cart'&&staffCan('reports'))app.insertAdjacentHTML('beforeend','<div data-guest-finance-anchor></div>');
 if(cf||tracking||cashierFinance){const relevant=invoicesForMe();cf?.update(relevant,branch);tracking?.update(relevant);cashierFinance?.update(relevant,branch);}$('#cart-count').textContent=String(cart.reduce((n,x)=>n+(isWeight(x)?1:x.qty),0));$('#open-cart').hidden=role!=='customer';if($('#cartbar')){$('#cartbar').hidden=!cart.length||view==='cart';$('#cart-label').textContent=cart.length?'بالسلة '+cart.length+' · '+money(totals().sub):'';}$('#storage-note').textContent=guest?(roomEnabled?'غرفة عرض مشتركة بين الأجهزة • بيانات تدريبية فقط.':'عرض بلا حساب • البيانات التدريبية مشتركة بين تبويبات نفس المتصفح فقط.'):net.showcaseMode?'عرض تدريبي مشترك بين الأجهزة • لا طلبات حقيقية':net.cloudEnabled()?'فرع البيانات: مشروع Supabase مستقل عن XO.':'معاينة مشتركة بين تبويبات نفس المتصفح فقط. لا تُرسل طلبات حقيقية.'}
document.addEventListener('click',async e=>{if(role!=='customer'&&(!net.cloudEnabled()||staffAccount)&&staffClick(e,staffContext()))return;const el=e.target.closest('[data-act]');if(!el)return;const id=el.dataset.id;switch(el.dataset.act){
 case 'nav':if(role==='customer')setView(id);else{if(role==='delivery')driverView=id;else if(role==='sales')salesView=id;render();window.scrollTo({top:0,behavior:'instant'})}break;
 case 'link-room':showRoomDialog();break;
 case 'demo-switch-branch':if(guest&&role==='sales'&&branchBy(id)?.active&&staffCan('orders',id)){branch=id;render();window.scrollTo(0,0);}break;
 case 'scroll-menu':document.querySelector('#menu')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});break;
 case 'go-menu':if(!branch)setView('branches');else document.querySelector('#menu')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});break;
 case 'ops-theme':setMode(displayMode()==='dark'?'light':'dark');chrome.toolbar(branch);document.querySelector('[data-act=ops-theme]')?.focus();break;
 case 'ops-support':pop(supportList(branches));break;
 case 'ops-bell':chrome.inbox();chrome.toolbar(branch);break;
 case 'ops-enable':await chrome.allow();break;
 case 'ops-jump':document.querySelector('#sham-notify')?.setAttribute('hidden','');if(modal.open)modal.close();if(role==='customer')setView('orders');else if(role==='admin')document.querySelector('[data-act=staff-admin-tab][data-id=orders]')?.click();else{if(role==='delivery')driverView='orders';if(role==='sales')salesView='orders';render();window.scrollTo(0,0)}break;
 case 'pin-gps':orderMap.gps();break;
 case 'pin-confirm':{const p=orderMap.confirm();if(p)checkoutPin=p;break;}
 case 'pin-clear':checkoutPin=null;orderMap.clear();break;
 case 'receipt':showInvoice(id);break;
 case 'receipt-print':{const o=invoicesForMe().find(x=>x.id===id);if(role!=='customer'&&o&&staffCan('print',o.branch))printReceipt(o);break;}
 case 'demo-contact':{const o=invoicesForMe().find(x=>x.id===id);if(['sales','delivery'].includes(role)&&(guest||net.showcaseMode)&&o&&staffCan('contact',o.branch))pop('<h2 id="modal-heading">اتصال بالزبون</h2><p>طلب #'+esc(o.id)+'</p><p class="notice">هذا طلب تدريبي بلا رقم حقيقي. عند التشغيل الفعلي زر الاتصال يفتح هاتف الزبون المسجّل مع الطلب.</p>');break;}
 case 'basket':basket();break;case 'basket-branch':if(carts[id]?.length){useCart(id);render();basket()}break;
 case 'cloud-available':if(role==='delivery'&&staffAccount){try{await net.rpc('sham_driver_available',{p_available:!staffAccount.available});await refreshCloud();render()}catch(e){alert(e.message)}}break;
 case 'cloud-login':loginBox();break;case 'cloud-logout':await tracking?.stop(); await net.signOut();staffAccount=null;db.orders=[];profile=readProfile();chrome.clear();render();break;
 case 'xlsx':if(role==='sales'&&staffCan('reports')){const r=salesData(staffOrders(staffContext()));if(r.orders.length)downloadSalesXlsx(r);}break;
 case 'close':if(net.showcaseMode)reopenCheckoutAfterLogin=false;modal.close();break;case 'branch':pick(id);break;case 'gps':locate();break;case 'gps-demo':{const points=[{...branchBy('baghdad'),lat:33.510,lon:36.300},{...branchBy('sadat'),lat:33.512,lon:36.302}];suggest=nearest(points,{lat:33.5119,lon:36.3021});gpsMsg='محاكاة فقط، ما استخدمنا موقعك: الأقرب بالإحداثيات الوهمية '+suggest.b.name;render();break;}case 'invite':if(cf&&!guest)void cf.invite();else invite();break;
 case 'copy':try{await navigator.clipboard.writeText(id);el.textContent='اننسخ الرابط'}catch{modal.querySelector('input').select()};break;
 case 'chat':chat();break;case 'ask':chatOut=id==='nutrition'?'القيم الغذائية التقديرية موجودة على بطاقات الأصناف، مع طريقة الحساب والمصدر. الوصفات والأوزان بحاجة لاعتماد المطعم.':shopItems().filter(x=>x.badge===(id==='new'?'جديد':'شائع')).map(x=>x.name).join('، ')||'ما في أصناف موسومة بهالخانة للفرع حالياً.';chat();break;
 case 'add-inline':if(role==='customer')addInline(id,el);break;
 case 'remove':cart.splice(Number(id),1);render();basket();break;case 'place':orderStart();break;case 'advance':advance(id,el.dataset.next);break;
 case 'review':{const o=db.orders.find(x=>x.id===id&&x.profile===profile);if(o&&!o.rating&&o.status==='done'){const rating=refreshed.review(id);if(!rating)break;if(net.cloudEnabled()){try{await net.rpc('sham_review',{p_order:Number(id),p_food:rating.food,p_speed:rating.speed});await refreshCloud()}catch(e){alert(e.message);break}}else{o.rating={...rating,at:new Date().toISOString()};save();}render()}break;}
}});
document.addEventListener('change',e=>{if(role!=='customer'&&staffChange(e,staffContext()))return;if(e.target.dataset.change==='sales-date'){salesDate=e.target.value;render();return}if(e.target.dataset.change==='branch'){if(role==='customer')pick(e.target.value);else{branch=staffAccount?.role!=='admin'&&staffAccount?.branch?staffAccount.branch:e.target.value;branch=staffBranch(staffContext());render()}}if(e.target.dataset.change==='delivery'){schedule=$('#schedule').value;refCode=$('#ref')?.value||refCode;area=$('#sham-dest')?.value||area;checkoutPhone=$('#sham-phone')?.value||checkoutPhone;checkoutType=e.target.value;basket()}});
document.addEventListener('submit',e=>{if(e.target.id==='cloud-login-form'){e.preventDefault();doLogin(e.target);return}if(role!=='customer'&&staffSubmit(e,staffContext()))return;if(net.cloudEnabled()||role!=='admin')return;e.preventDefault();const f=new FormData(e.target);
 if(e.target.id==='settings'){for(const k of ['first','referral','driverRate','free','perKm'])db.config[k]=Number(f.get(k));db.config.promo=f.get('promo');}
 if(e.target.id==='new-product'){const id=crypto.randomUUID().slice(0,12),p={id,group:id,price:Number(f.get('price')),units:1,name:f.get('name'),description:f.get('description'),category:f.get('category'),badge:'جديد'};db.products.push(p);for(const b of branches){(db.stock[b.id]??={})[id]=0;(db.prices[b.id]??={})[id]=p.price}}
 if(e.target.id==='stock'&&branch){for(const [k,v] of f){const [kind,id]=k.split(':');(kind==='price'?db.prices:db.stock)[branch][id]=Number(v)}}save();render()});
window.addEventListener('storage',e=>{if(!net.cloudEnabled()&&!(guest&&roomEnabled)&&(e.key===store||(guest&&e.key===GUEST_SETTINGS))){db=read();render()}});
$('#brand-img').src=base+'media/brand.jpg';$('#open-cart').onclick=basket;if($('#cartbar-open'))$('#cartbar-open').onclick=basket;
try{latest=localStorage.getItem(guest?'sham-guest-last-order'+roomSuffix:'sham-last-order')}catch{}
if(role!=='customer')branch=staffBranch(staffContext());
if(net.cloudEnabled()){db={...seed(branches),orders:[]};if(net.usernameMode){branches=[];branch='';Object.assign(db,{products:[],prices:{},stock:{},drivers:[]});}if(net.who())profile=net.who();}
render();
if(guest&&!net.cloudEnabled())startRoom({
 onSnapshot:payload=>{try{localStorage.setItem(store,JSON.stringify(payload.state));localStorage.setItem(GUEST_SETTINGS,JSON.stringify(payload.settings));}catch{}db=payload.state;render();},
 shouldPull:()=>!modal.open&&!(role==='customer'&&['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))
});
function loginBox(){if(!net.cloudEnabled())return;const user=net.usernameMode?'<label class="field">اسم المستخدم<input dir="ltr" class="ctrl" spellcheck="false" autocapitalize="none" inputmode="text" type="text" name="email" autocomplete="username" maxlength="45" required></label>':'<label class="field">البريد<input class="ctrl" type="email" name="email" autocomplete="username" required></label>';pop('<h2 id="modal-heading">دخول الحساب</h2><form id="cloud-login-form">'+user+'<label class="field">كلمة السر<input class="ctrl" type="password" name="password" autocomplete="current-password" required></label><button>دخول</button><p role="status"></p></form>')}
async function doLogin(form){const data=new FormData(form),msg=form.querySelector('p');try{await net.signIn(data.get('email'),data.get('password'));profile=net.who();await refreshCloud();if(role!=='customer'&&!staffAccount){await net.signOut();db.orders=[];profile=readProfile();msg.textContent='هذا الحساب مو مخوّل لهالواجهة.';return}modal.close();render();if(net.showcaseMode&&reopenCheckoutAfterLogin){reopenCheckoutAfterLogin=false;basket();}}catch(e){msg.textContent=e.message}}
async function refreshCloud(){
 if(!net.cloudEnabled())return;
 try{
  if(net.usernameMode&&!navigator.onLine){remoteError='انقطع الاتصال: الطلبات المعروضة غير محدّثة.';return;}
  const [remote,catalog,display]=await Promise.all([net.loadBranches(),net.getCatalog(),net.showcaseMode?net.query('sham_branch_display?select=branch,state,eta_minutes,photo'):Promise.resolve([])]);
  if(net.usernameMode||remote?.length){
   const b=new Map((display||[]).map(x=>[x.branch,x]));
   branches=(remote||[]).map(x=>{const f=b.get(x.id);return net.showcaseMode?{...x,service_state:f?.state||(x.active?'available':'closed'),active:x.active&&f?.state!=='closed',eta_minutes:f?.eta_minutes??null,image:f?.photo||null}:x;});
  }
  if(net.usernameMode||catalog[0]?.length){db.products=(catalog[0]||[]).map(p=>({...p,group:p.id,units:1}));db.prices={};db.stock={};for(const r of catalog[1]||[]){(db.prices[r.branch]??={})[r.product]=r.price;(db.stock[r.branch]??={})[r.product]=r.stock;}}
  if(net.who()){const data=await net.getOperations(role!=='customer');const expected=role;staffAccount=data.staff.find(x=>x.user_id===net.who()&&x.role===expected)||null;
  if(role!=='customer'&&staffAccount?.branch)branch=staffAccount.branch;
  db.orders=data.orders;db.drivers=data.staff.filter(x=>x.role==='delivery').map(x=>({id:x.user_id,branch:x.branch,name:x.display_name,available:x.available}));}
  remoteError='';
 }catch(e){remoteError='تعذّر تحديث بيانات المشروع السحابي. '+e.message;}
}
if(net.cloudEnabled()){
 if(net.usernameMode){window.addEventListener('offline',()=>{remoteError='انقطع الاتصال: الطلبات المعروضة غير محدّثة.';render()});window.addEventListener('online',()=>refreshCloud().then(render));}
 refreshCloud().then(render);
 setInterval(async()=>{if(net.who()&&!document.hidden&&!modal.open){await refreshCloud();if(!app.contains(document.activeElement)||document.activeElement?.tagName==='BUTTON')render()}},4500);
}
