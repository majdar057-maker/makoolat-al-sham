const ESC={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const e=x=>String(x??'').replace(/[&<>"']/g,k=>ESC[k]);
const key='sham-display-theme-v1';
const phones=Object.freeze({
 baghdad:'+963940840001',dweilaa:'+963964466655',tadamon:'+963116383333',sadat:'+963114464440',babila:'+963995204030',
 dummar:'+963113122228',sinaa:'+963965551888',rabwa:'+963113133877','ain-karsh':'+963112319069',mezzeh:'+963946648222',
 kashkoul:'+963114736444','ain-tarma':'+963943215219',airport:'+963998048803',douma:'+963956159996',hameh:'+963113404000',dahia:'+963984058406'
});
const icons={
 bell:'<path d="M6 17c0-3 1-3 1-7a5 5 0 0 1 10 0c0 4 1 4 1 7ZM10 20a2 2 0 0 0 4 0"/>',
 phone:'<path d="M5 4 8 3l3 6-2 2c1 2 2 3 4 4l2-2 6 3-1 3c-1 2-5 2-10-1s-8-7-8-10c0-2 1-3 3-4Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3m-17-7 2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
 moon:'<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',
 check:'<path d="m3 12 4 4 8-8m-4 8 3 3 8-8"/>',
 cook:'<path d="M4 13h16l-2 7H6zm-2 0h20M8 3c-2 2-2 3 0 5m4-5c-2 2-2 3 0 5m4-5c-2 2-2 3 0 5"/>',
 bag:'<path d="M5 8h14l2 13H3zm4 0V6a3 3 0 0 1 6 0v2"/>',
 rider:'<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 17 10 9h4l4 9m-8-9-3-3H5m9 3 2-4h3"/>',
 done:'<path d="m5 12 4 4L19 6"/>'
};
export const opIcon=(k)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[k]||'')+'</svg>';
export function phoneValue(v){const digits=s=>s.replace(/[٠-٩]/g,x=>String(x.charCodeAt(0)-1632)).replace(/[۰-۹]/g,x=>String(x.charCodeAt(0)-1776));
 const p=digits(String(v??'')).trim().replace(/[\s()\-]/g,'');return /^\+?[0-9]{7,15}$/.test(p)&&!/^0+$/.test(p)?p:null}
export const branchPhone=id=>phones[id]||null;
export function supportList(branches){return '<h2 id="modal-heading">اتصل بالفرع</h2><p class="dim">الأرقام المنشورة لدى المطعم. المحادثة الهاتفية خارج الموقع.</p><div class="support-list">'+branches.filter(x=>x.active&&phones[x.id]).map(b=>'<a class="sec" href="tel:'+phones[b.id]+'"><b>'+e(b.name)+'</b><bdi>'+phones[b.id]+'</bdi></a>').join('')+'</div><p><a href="https://makoolatsham.com/" target="_blank" rel="noopener">دليل الفروع الرسمي</a></p>'}
export function displayMode(){try{return localStorage.getItem(key)==='dark'?'dark':'light'}catch{return 'light'}}
export function setMode(v){const m=v==='dark'?'dark':'light';document.documentElement.dataset.shamTheme=m;try{localStorage.setItem(key,m)}catch{};return m}
export function makeChrome({role,base,pop}){
 let current=null, previous=new Map(),initial=true, items=[], unread=0, timer, registration;
 const titles={new:'استلم المطعم طلبك',accepted:'طلبك قيد التحضير',ready:'طلبك جاهز',assigned:'طلبك بالطريق',done:'تم تسليم طلبك',canceled:'أُلغي الطلب',cancelled:'أُلغي الطلب'};
 const msg={
  customer:o=>titles[o.status]||'تحديث على الطلب',
  sales:o=>o.rating?'وصل تقييم للفرع':o.status==='new'?'طلب جديد للكاشير':o.status==='assigned'?'أُسند الطلب للسائق':titles[o.status]||'تحديث طلب بالفرع',
  delivery:o=>o.status==='assigned'?'طلب توصيل جديد لك':titles[o.status]||'تحديث على التوصيل',
  admin:o=>o.rating?'وصل تقييم جديد':o.status==='new'?'طلب جديد بأحد الفروع':titles[o.status]||'تحديث طلب'
 };
 const states=[['new','استلام','check'],['accepted','تحضير','cook'],['ready','جاهز','bag'],['assigned','توصيل','rider'],['done','تسليم','done']];
 const navRole=()=>({customer:'طلباتي',sales:'طلبات الزبائن',delivery:'التوصيل',admin:'الطلبات'})[role];
 setMode(displayMode());
 function getReg(){if(!('serviceWorker' in navigator))return Promise.reject(Error('غير مدعوم'));return registration??(registration=navigator.serviceWorker.register(base+'notify-sw.js').catch(err=>{registration=null;throw err}));}
 function toolbar(branch){
  if(!current){current=document.createElement('div');current.id='ops-toolbar';document.querySelector('.mast .bar')?.append(current)}
  const mode=displayMode();current.innerHTML='<button data-act="ops-bell" type="button" class="ops-icon" aria-label="الإشعارات">'+opIcon('bell')+(unread?'<b>'+unread+'</b>':'')+'</button><button class="ops-icon" data-act="ops-theme" type="button" aria-label="تشغيل الوضع '+(mode==='dark'?'النهاري':'الليلي')+'">'+opIcon(mode==='dark'?'sun':'moon')+'</button>';
  let support=document.querySelector('#branch-support');if(role==='sales'){support?.remove();return;}if(!support){support=document.createElement('div');support.id='branch-support';document.body.append(support)}
  support.innerHTML=branchPhone(branch)?'<a href="tel:'+branchPhone(branch)+'" class="support-fab" aria-label="اتصل بالفرع">'+opIcon('phone')+'</a>':'<button data-act="ops-support" class="support-fab" type="button" aria-label="دعم الفروع">'+opIcon('phone')+'</button>';
 }
 function card(o,branchName){
  const chain=states.filter(x=>o.type==='delivery'||x[0]!=='assigned'),index=chain.findIndex(x=>o.status===x[0]);
  return '<article class="sham-live-card"><header><img src="'+base+'media/brand.jpg" alt=""><span>مأكولات الشام <small>'+e(branchName||'')+'</small></span><bdi>#'+e(o.id)+'</bdi></header><h2>'+e(msg[role](o))+'</h2><p>تابع مراحل الطلب من الاستلام لحدّ التسليم.</p>'+(index<0?'':'<ol class="sham-live-steps">'+chain.map(([s,l,ic],i)=>'<li '+(i===index?'aria-current="step"':'')+' data-completed="'+(i<index)+'"><span>'+opIcon(ic)+'</span><small>'+l+'</small></li>').join('')+'</ol>')+'<button type="button" data-act="ops-jump" class="sec">'+navRole()+' ←</button></article>'
 }
 function feed(orders,branches){
  const fresh=[];
  for(const order of orders){
   const sig=order.status+'|'+!!order.rating,old=previous.get(order.id);
   if(!initial&&old!==sig&&(old!==undefined||role==='customer'||role==='sales'&&order.status==='new'||role==='delivery'&&order.status==='assigned'||role==='admin'&&order.status==='new')) fresh.push(order);
   previous.set(order.id,sig);
  }
  initial=false;if(!fresh.length)return;
  for(const o of fresh){const branch=branches.find(b=>b.id===o.branch)?.name;items.unshift({o,branch});unread=Math.min(99,unread+1)}
  items=items.slice(0,20);
  let holder=document.querySelector('#sham-notify');if(!holder){holder=document.createElement('aside');holder.id='sham-notify';holder.setAttribute('role','status');holder.setAttribute('aria-live','polite');document.body.append(holder);}
  holder.innerHTML=card(items[0].o,items[0].branch);holder.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{holder.hidden=true},7200);
  if('Notification'in window&&Notification.permission==='granted'&&document.hidden) getReg().then(r=>r.showNotification('مأكولات الشام',{body:'في تحديث على أحد الطلبات. افتح الموقع لتشوف التفاصيل.',tag:'sham-'+role,icon:new URL(base+'media/brand.jpg',location.href).href,data:{url:location.href}})).catch(()=>{});
 }
 function inbox(){unread=0;pop('<h2 id="modal-heading">الإشعارات</h2><p class="dim">تنبيهات أثناء فتح الموقع. إشعارات القفل عند إغلاقه بالكامل غير مضمونة بهالمعاينة.</p><button class="sec" data-act="ops-enable" type="button">فعّل إشعارات المتصفح</button><p id="ops-permission" role="status"></p><div class="ops-history">'+(items.length?items.map(x=>card(x.o,x.branch)).join(''):'<p class="notice">ما في إشعارات جديدة.</p>')+'</div>')}
 async function allow(){const msg=document.querySelector('#ops-permission');if(!msg)return;try{if(!('Notification'in window))throw Error();const permitted=await Notification.requestPermission();if(permitted==='granted'){await getReg();msg.textContent='تم تفعيل تنبيهات المتصفح للأحداث أثناء فتح الموقع.'}else msg.textContent='إذن المتصفح غير متاح؛ التنبيهات داخل الموقع رح تضل شغّالة.'}catch{msg.textContent='متصفحك ما فعّل تنبيهات الجهاز؛ التنبيهات داخل الموقع شغّالة.'}}
 return {toolbar,feed,inbox,allow,clear:()=>{previous=new Map();initial=true}};
}
