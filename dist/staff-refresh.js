const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lk='sham-demo-driver-selection-v1';
const fmt=new Intl.NumberFormat('en');
const currency=x=>fmt.format(Number(x)||0)+' ل.س';
const ds=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Damascus'});
const tm=new Intl.DateTimeFormat('ar-SY-u-nu-latn',{timeZone:'Asia/Damascus',hour:'2-digit',minute:'2-digit'});
const now=()=>new Date().toISOString();
const day=x=>{try{return ds.format(new Date(x))}catch{return ''}};
const hour=x=>{try{return tm.format(new Date(x))}catch{return '—'}};
const active=b=>b&&b.active!==false;
const scope=c=>c.membership?.branch_id||c.membership?.branchId||c.account?.branch_id||c.account?.branchId;
const fixedDriver=c=>c.membership?.driver_id||c.membership?.driverId||c.account?.driver_id||c.account?.driverId;
const canceled=s=>['canceled','cancelled'].includes(s);
const allowedStatus=new Set(['new','accepted']);
const canReprice=o=>!!o.pricing&&['discountRate','baseDeliveryFee','freeAtOrder'].every(k=>Number.isFinite(o.pricing[k]))&&o.pricing.discountRate>=0&&o.pricing.discountRate<=1;
const reasonLabel={edit:'تعديل الطلب',cancel:'إلغاء الطلب',assign:'إسناد التوصيل'};
export function staffBranch(c){
 const valid=x=>c.branches?.some(b=>b.id===x&&active(b));
 if(c.role==='admin')return valid(c.branch)?c.branch:'';
 return scope(c)|| (valid(c.branch)?c.branch:c.branches?.find(active)?.id||'');
}
const demoDrivers=branch=>branch?[['a','مندوب 01'],['b','مندوب 02'],['c','مندوب 03']].map(([id,name])=>({id:branch+'-'+id,branch,name,available:true})):[];

export function staffDrivers(db,branch){
 if(Array.isArray(db.drivers))return db.drivers.filter(d=>(d.branch||d.branchId||d.branch_id)===branch).map(d=>({...d,branch}));
 const changes=db.driverAvailability||{};
 return demoDrivers(branch).map(d=>({...d,available:changes[d.id]!==false}));
}
const assignedTo=o=>o.assignedDriver||o.driver_id||o.driverId;
const belongs=(o,d,branch)=>o.branch===branch&&(assignedTo(o)===d||(!assignedTo(o)&&d===branch+'-a'&&o.type==='delivery'&&['assigned','done'].includes(o.status)));
function driverChoice(c){
 const branch=staffBranch(c),drivers=staffDrivers(c.db,branch);
 if(fixedDriver(c))return fixedDriver(c);
 let saved;try{saved=globalThis.localStorage?.getItem(lk+':'+branch)}catch{}
 return drivers.some(d=>d.id===saved)?saved:drivers[0]?.id;
}

export function staffOrders(c){
 const branch=staffBranch(c), orders=c.db.orders||[];
 if(c.role==='admin')return branch?orders.filter(o=>o.branch===branch):orders;
 if(!branch)return [];
 if(c.role==='delivery'){const id=driverChoice(c);return id?orders.filter(o=>belongs(o,id,branch)):[];}
 return orders.filter(o=>o.branch===branch);
}

export function driverWorkload(db,branch){
 const orders=(db.orders||[]).filter(o=>o.branch===branch&&o.type==='delivery'),today=day(Date.now());
 return staffDrivers(db,branch).map(d=>{
  const mine=orders.filter(o=>belongs(o,d.id,branch));
  const jobs=mine.filter(o=>!canceled(o.status)&&day(o.assignedAt||o.at)===today);
  const done=mine.filter(o=>o.status==='done'&&day(o.deliveredAt||o.at)===today);
  const busy=mine.some(o=>o.status==='assigned');
  const present=d.available!==false&&d.online!==false;
  return {...d,jobs:jobs.length,done:done.length,busy,available:present,pay:done.reduce((sum,o)=>sum+(Number(o.driverPay)||0),0)};
 });
}

function audit(o,kind,reason,detail){
 o.audit=[...(Array.isArray(o.audit)?o.audit:[]),{kind,reason,detail,at:now()}];
}
export function assignReady(o,db,branch=o?.branch){
 if(!o||o.status!=='ready'||o.type!=='delivery'||o.branch!==branch)return null;
 const d=driverWorkload(db,branch).filter(d=>d.available&&!d.busy).sort((a,b)=>a.jobs-b.jobs||a.id.localeCompare(b.id))[0];
 if(!d)return null;
 o.status='assigned';o.assignedDriver=d.id;o.assignedAt=now();o.driverPay=Number(db.config?.driverRate)||0;
 audit(o,'assign','أقل عدد من الطلبات بين السائقين المتاحين',d.name);
 return d;
}
export function assignWaiting(branch,db){
 const waiting=(db.orders||[]).filter(o=>o.branch===branch&&o.type==='delivery'&&o.status==='ready').sort((a,b)=>String(a.readyAt||a.at||'').localeCompare(String(b.readyAt||b.at||'')));
 return waiting[0]?assignReady(waiting[0],db,branch):null;
}
const driverName=(o,db)=>(staffDrivers(db,o.branch).find(d=>d.id===assignedTo(o))?.name||'');
function badge(available,busy){
 return busy?'<span class="staff-badge busy">قيد التوصيل</span>':available?'<span class="staff-badge available">متاح</span>':'<span class="staff-badge off">غير متاح</span>';
}
export function staffOrderExtras(o,c){
 const name=driverName(o,c.db);
 const auditEntries=Array.isArray(o.audit)?o.audit:[];
 const scopeOK=staffOrders(c).some(x=>x.id===o.id);
 const viewAudit=scopeOK&&['sales','admin'].includes(c.role);
 const editable=scopeOK&&(c.role==='sales'||c.role==='admin')&&allowedStatus.has(o.status);
 const cancellable=scopeOK&&(c.role==='sales'||c.role==='admin')&&o.status!=='done'&&!canceled(o.status);
 return (name&&c.role!=='delivery'?'<small class="staff-order-driver">السائق: '+e(name)+'</small>':'')+
 (editable||cancellable?'<div class="staff-actions">'+(editable?'<button type="button" class="sec" data-act="staff-edit" data-id="'+e(o.id)+'">تعديل الطلب</button>':'')+(cancellable?'<button type="button" class="sec staff-danger" data-act="staff-cancel" data-id="'+e(o.id)+'">إلغاء الطلب</button>':'')+'</div>':'')+
 (viewAudit&&auditEntries.length?'<details class="staff-audit"><summary>سجل الطلب · '+auditEntries.length+'</summary><ol>'+auditEntries.slice().reverse().map(a=>'<li><time>'+e(hour(a.at))+'</time><div><b>'+e(reasonLabel[a.kind]||a.kind)+'</b> '+e(a.detail||'')+'<p>'+e(a.reason)+'</p></div></li>').join('')+'</ol></details>':'');
}

function head(label,h,description){
 return '<header class="staff-section-head"><div><small>'+e(label)+'</small><h2>'+e(h)+'</h2><p>'+e(description)+'</p></div></header>';
}
const ratingValue=x=>Number.isFinite(Number(x))&&Number(x)>=1&&Number(x)<=5?e(Number(x))+' / 5':'—';
function ratingsPanel(c){
 const branches=new Map(c.branches.map(b=>[b.id,b.name]));
 const orders=staffOrders(c).filter(o=>o.status==='done'&&o.rating).sort((a,b)=>String(b.rating.at||b.deliveredAt||b.at||'').localeCompare(String(a.rating.at||a.deliveredAt||a.at||'')));
 return '<section class="staff-panel">'+head('جودة التجربة','تقييمات الطلبات','التقييم مربوط بالطلب والفرع، وليس بالتقييمات العامة.')+
 (orders.length?'<div class="staff-ratings">'+orders.slice(0,40).map(o=>'<article class="staff-feedback"><header><b>طلب #'+e(o.id)+'</b><span>'+e(branches.get(o.branch)||'')+'</span></header><dl><div><dt>سرعة التوصيل</dt><dd>'+ratingValue(o.rating.speed)+'</dd></div><div><dt>جودة الأكل</dt><dd>'+ratingValue(o.rating.food)+'</dd></div><div><dt>حرارة الطعام</dt><dd>'+ratingValue(o.rating.heat??o.rating.temp??o.rating.temperature)+'</dd></div></dl>'+(o.rating.comment?'<blockquote>'+e(o.rating.comment)+'</blockquote>':'')+'</article>').join('')+'</div>':'<p class="staff-empty">ما في تقييمات محفوظة بعد. بتظهر هون بعد تقييم الطلب المُسلّم.</p>')+'</section>';
}
function cancellationPanel(c){
 const orders=staffOrders(c).filter(o=>canceled(o.status)).slice().reverse();
 return '<section class="staff-panel">'+head('سجل المبيعات','طلبات ملغاة','الطلب الملغى لا يُحسب كمبيعة، وسبب الإلغاء محفوظ.')+(orders.length?'<div class="staff-ratings">'+orders.slice(0,25).map(o=>{const a=(o.audit||[]).slice().reverse().find(x=>x.kind==='cancel');return '<article class="staff-feedback"><header><b>طلب #'+e(o.id)+'</b><span>'+e(hour(a?.at||o.at))+'</span></header><p>'+e(a?.reason||o.cancelReason||'لم يُسجّل سبب')+'</p></article>'}).join('')+'</div>':'<p class="staff-empty">لا توجد طلبات ملغاة ضمن النطاق المختار.</p>')+'</section>';
}
function roster(c){
 const branch=staffBranch(c),drivers=driverWorkload(c.db,branch);
 return '<section class="staff-panel">'+head('التشغيل اللحظي','سائقو الفرع','عند جهوزية الطلب، يُسند للمتاح اللي استلم أقل عدد من الطلبات اليوم.')+
 (drivers.length?'<div class="staff-roster">'+drivers.map(d=>'<article><div><strong>'+e(d.name)+'</strong>'+badge(d.available,d.busy)+'</div><dl><div><dt>المسند اليوم</dt><dd>'+d.jobs+'</dd></div><div><dt>المسلّم اليوم</dt><dd>'+d.done+'</dd></div></dl></article>').join('')+'</div>':'<p class="staff-empty">لا يوجد سائقون بهذا الفرع.</p>')+'</section>';
}
function adminOverview(c){
 const selected=staffBranch(c);
 return '<section class="staff-panel">'+head('الرقابة العامة','متابعة الفروع','الإدارة العامة وحدها بتشوف الطلبات والتقييمات عبر الفروع.')+
 '<label class="staff-select">نطاق العرض<select class="ctrl" data-change="branch" aria-label="تصفية الإدارة حسب الفرع"><option value="">كل الفروع</option>'+c.branches.filter(active).map(b=>'<option value="'+e(b.id)+'" '+(b.id===selected?'selected':'')+'>'+e(b.name)+'</option>').join('')+'</select></label>'+
 '<div class="staff-branch-grid">'+c.branches.filter(b=>active(b)&&(!selected||b.id===selected)).map(b=>{const orders=(c.db.orders||[]).filter(o=>o.branch===b.id);const drivers=driverWorkload(c.db,b.id);return '<article><strong>'+e(b.name)+'</strong><dl><div><dt>قيد العمل</dt><dd>'+orders.filter(o=>o.status!=='done'&&!canceled(o.status)).length+'</dd></div><div><dt>المسلّم</dt><dd>'+orders.filter(o=>o.status==='done').length+'</dd></div><div><dt>سائقون متاحون</dt><dd>'+drivers.filter(d=>d.available&&!d.busy).length+'</dd></div></dl></article>'}).join('')+'</div></section>';
}
function deliveryContext(c){
 const branch=staffBranch(c),drivers=driverWorkload(c.db,branch),id=driverChoice(c),d=drivers.find(x=>x.id===id);
 return '<section class="staff-driver-box"><div><small>حساب السائق</small><strong>'+e(d?.name||'غير محدد')+'</strong></div>'+
 (!fixedDriver(c)?'<label class="staff-select">عرض سائق تجريبي<select data-staff-change="driver" class="ctrl" aria-label="السائق التجريبي">'+drivers.map(x=>'<option value="'+e(x.id)+'" '+(x.id===id?'selected':'')+'>'+e(x.name)+'</option>').join('')+'</select></label>':'')+
 (d?'<div class="staff-driver-state">'+badge(d.available,d.busy)+(!c.membership?'<button type="button" class="sec" data-act="staff-availability" data-id="'+e(d.id)+'" '+(d.busy?'disabled':'')+'>'+(d.available?'إيقاف التوفّر':'إعلان التوفّر')+'</button>':'')+'</div>':'')+'</section>';
}

export function enhanceStaff(html,c){
 if(c.role==='customer')return html;
 const branch=staffBranch(c),name=c.branches.find(b=>b.id===branch)?.name;
 const text=c.role==='admin'?'الإدارة العامة':c.role==='delivery'?'مركز التوصيل':'نقطة المبيعات';
 const scopeChip='<aside class="staff-scope"><span class="staff-suite">'+e(text)+'</span><span class="staff-scope-name">'+e(name||(c.role==='admin'?'كل الفروع':'لا يوجد فرع'))+'</span><span class="staff-scope-mode">'+(c.membership?'نطاق الحساب':'بيانات تجريبية')+'</span></aside>';
 const pre=c.role==='admin'?adminOverview(c):c.role==='delivery'?deliveryContext(c):'';
 const post=c.role==='admin'?ratingsPanel(c)+cancellationPanel(c):c.role==='sales'&&c.salesView==='orders'?roster(c)+ratingsPanel(c)+cancellationPanel(c):'';
 return '<div class="staff-shell'+(c.role==='sales'&&c.salesView==='orders'?' staff-has-sidebar':'')+'" data-staff-role="'+e(c.role)+'">'+scopeChip+pre+'<div class="staff-original">'+html+'</div>'+post+'</div>';
}

function orderDetails(o,kind){
 const canEdit=kind==='edit';
 return '<h2 id="modal-heading">'+(canEdit?'تعديل الطلب':'إلغاء الطلب')+' #'+e(o.id)+'</h2><form data-staff-form="'+kind+'" data-id="'+e(o.id)+'" class="staff-edit-form">'+
 (canEdit?o.lines.map((l,i)=>'<fieldset><legend>'+e(l.name)+' × '+e(l.qty)+'</legend>'+(canReprice(o)?'<label class="field">العدد<input class="ctrl" type="number" min="1" max="99" required name="qty-'+i+'" value="'+e(l.qty)+'"></label>':'')+'<label class="field">ملاحظة الصنف<input class="ctrl" maxlength="100" name="note-'+i+'" value="'+e(l.note)+'"></label></fieldset>').join('')+
 (o.type==='delivery'?'<label class="field">عنوان التوصيل التجريبي<input class="ctrl" name="destination" maxlength="140" value="'+e(o.destination)+'"></label>':'')+
 (canReprice(o)?'<p class="dim">تعديل العدد يعيد حساب المبلغ حسب تسعيرة الطلب الأصلية ويتحقق من المخزون.</p>':'<p class="dim">لهالطلب، التعديل للملاحظات والعنوان؛ الأسعار والكميات تبقى كما هي.</p>'):'<p>رح يتوقف الطلب بدون حذف سجلّه. سبب الإلغاء بينحفظ.</p>')+
 '<label class="field">السبب (إلزامي)<textarea class="ctrl" maxlength="250" minlength="3" name="reason" required placeholder="اكتب سبب '+(canEdit?'التعديل':'الإلغاء')+'"></textarea></label><p class="staff-form-status" aria-live="polite"></p><button>'+(canEdit?'حفظ التعديل':'تأكيد إلغاء الطلب')+'</button></form>';
}
function eligible(c,o,kind){return ['sales','admin'].includes(c.role)&&o&&(kind==='edit'?allowedStatus.has(o.status):o.status!=='done'&&!canceled(o.status));}
export function staffClick(event,c){
 const el=event.target.closest('[data-act^="staff-"]');if(!el)return false;
 const kind=el.dataset.act.slice(6);
 if(kind==='availability'&&c.role==='delivery'&&!c.membership){
  const branch=staffBranch(c),d=driverWorkload(c.db,branch).find(x=>x.id===el.dataset.id&&x.id===driverChoice(c));
  if(!d||d.busy)return true;
  (c.db.driverAvailability??={})[d.id]=!d.available;
  if(!d.available)assignWaiting(branch,c.db);
  c.save();c.render();return true;
 }
 const o=staffOrders(c).find(o=>o.id===el.dataset.id);
 if(['edit','cancel'].includes(kind)&&eligible(c,o,kind))c.pop(orderDetails(o,kind));
 return true;
}
export function staffChange(event,c){
 if(event.target.dataset.staffChange!=='driver'||c.role!=='delivery'||fixedDriver(c))return false;
 const branch=staffBranch(c);
 if(staffDrivers(c.db,branch).some(d=>d.id===event.target.value)){
  try{localStorage.setItem(lk+':'+branch,event.target.value)}catch{}
  c.render();
 }
 return true;
}
export function applyStaffChange(o,kind,input,db){
 const reason=String(input.reason||'').trim();
 if(reason.length<3||reason.length>250)throw new Error('اكتب سبب واضح من 3 إلى 250 حرف.');
 if(kind==='cancel'){
  if(o.status==='done'||canceled(o.status))throw new Error('الطلب غير قابل للإلغاء بهالمرحلة.');
  const stock=db.stock?.[o.branch],restore=['new','accepted'].includes(o.status);
  if(stock&&restore)for(const l of o.lines){const p=db.products?.find(x=>x.id===l.id);if(p)stock[p.group]=(Number(stock[p.group])||0)+l.qty*(Number(p.units)||1);}
  o.status='canceled';o.canceledAt=now();o.cancelReason=reason;audit(o,'cancel',reason,restore?'أُعيد المخزون قبل الجاهزية':'لم يُعد مخزون الطلب الجاهز');return;
 }
 if(kind!=='edit'||!allowedStatus.has(o.status))throw new Error('الطلب غير قابل للتعديل بهالمرحلة.');
 let qtyChanged=false;
 if(canReprice(o)){
  const revisions=new Map(),deltas=new Map(),stock=db.stock?.[o.branch];
  for(const [i,l] of o.lines.entries()){
   const value=input['qty-'+i];
   if(value===undefined||Number(value)===Number(l.qty))continue;
   const qty=Number(value),p=db.products?.find(x=>x.id===l.id);
   if(!Number.isInteger(qty)||qty<1||qty>99||!p||!stock||!Number.isFinite(Number(stock[p.group])))throw new Error('الكمية غير صالحة أو الصنف غير متاح للتعديل.');
   revisions.set(i,qty);deltas.set(p.group,(deltas.get(p.group)||0)+(qty-l.qty)*(Number(p.units)||1));
  }
  for(const [group,delta] of deltas)if(delta>Number(stock[group]))throw new Error('الكمية الإضافية غير متوفرة بمخزون الفرع.');
  if(revisions.size){
   for(const [group,delta] of deltas)stock[group]-=delta;
   for(const [i,qty] of revisions)o.lines[i].qty=qty;
   o.sub=o.lines.reduce((a,l)=>a+Number(l.price)*l.qty,0);
   const p=o.pricing,cut=Math.round(o.sub*p.discountRate),used=Math.min(Math.max(0,Number(p.used)||0),o.sub-cut);
   p.deliveryFee=o.type==='pickup'||o.sub>=p.freeAtOrder?0:p.baseDeliveryFee;
   o.price=o.sub-cut-used+p.deliveryFee;
   qtyChanged=true;
  }
 }
 for(const [i,l] of o.lines.entries())l.note=String(input['note-'+i]??l.note??'').slice(0,100).trim();
 if(o.type==='delivery'&&input.destination!==undefined)o.destination=String(input.destination??'').trim().slice(0,140);
 audit(o,'edit',reason,qtyChanged?'تحديث الكمية والمبلغ':'تحديث الملاحظات أو العنوان');
}
export function staffSubmit(event,c){
 const form=event.target,kind=form.dataset?.staffForm;
 if(!kind)return false;
 event.preventDefault();
 const o=staffOrders(c).find(o=>o.id===form.dataset.id);
 if(!eligible(c,o,kind)){if(form.querySelector('.staff-form-status'))form.querySelector('.staff-form-status').textContent='صار في تحديث للطلب. افتحه من جديد.';return true;}
 const input=Object.fromEntries(new FormData(form));
 const log=form.querySelector('.staff-form-status');
 if(kind==='edit'&&input.destination!==undefined&&o.type==='delivery'&&!String(input.destination).trim()){log.textContent='عنوان التوصيل مطلوب.';return true;}
 try{
  if(c.mutate){
   Promise.resolve(c.mutate(kind,o,input)).then(()=>{c.modal?.close();c.render()},x=>{log.textContent=x?.message||'تعذّر حفظ التعديل.'});
  }else{
   const wasAssigned=o.status==='assigned';
   applyStaffChange(o,kind,input,c.db);
   if(wasAssigned&&kind==='cancel')assignWaiting(o.branch,c.db);
   c.save();c.modal?.close();c.render();
  }
 }catch(x){log.textContent=x.message||'تعذّر حفظ التعديل.';}
 return true;
}
