const dateFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Damascus',year:'numeric',month:'2-digit',day:'2-digit'});
const timeFmt=new Intl.DateTimeFormat('ar-SY',{timeZone:'Asia/Damascus',dateStyle:'medium',timeStyle:'short'});
const numFmt=new Intl.NumberFormat('en',{maximumFractionDigits:2});
const isoDay=()=>dateFmt.format(new Date());
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
const value=x=>x==null||x===''||!Number.isFinite(Number(x))?null:Number(x);
const num=x=>value(x)===null?'—':numFmt.format(Number(x));
const cash=x=>value(x)===null?'—':num(x)+' ل.س';
const missing=r=>Number(r.missing_qty)>0||value(r.food_cost)===null||value(r.margin)===null;
const stamp=x=>{try{return timeFmt.format(new Date(x))}catch{return ''}};
const tag=(name,text,attr={})=>{
 const el=document.createElement(name);
 if(text!==undefined&&text!==null)el.textContent=String(text);
 for(const [k,v] of Object.entries(attr))el.setAttribute(k,String(v));
 return el;
};
const clear=el=>el?.replaceChildren();

export function normalizeCashierMargin(data){
 if(!Array.isArray(data))return [];
 return data.filter(r=>r&&typeof r==='object').map(r=>({
  name:String(r.name||r.product||'صنف'),qty:value(r.qty),revenue:value(r.revenue),food_cost:value(r.food_cost),margin:value(r.margin),missing_qty:value(r.missing_qty)
 }));
}
export function summarizeCashierMargin(rows){
 const sum=k=>rows.reduce((n,r)=>n+(value(r[k])??0),0);
 const costUnavailable=rows.some(missing);
 return {qty:sum('qty'),revenue:sum('revenue'),food_cost:costUnavailable?null:sum('food_cost'),margin:costUnavailable?null:sum('margin'),costUnavailable};
}

export function initCashierFinance({net,base}={}){
 const id='sham-cashier-finance';
 let key='',branch='',date=isoDay(),lastDay=date,scope=0,report=Object.create(null),promos=null,seenPromos=new Set(),promoError=false,reportError=false,reportFlight=null,promoFlight=null,reportTime=0,promoTime=0,lastSig='';
 let pane,reportBody,promoBody,dateInput;
 const target=()=>document.querySelector('#app [data-act="cloud-logout"], #app [data-guest-finance-anchor]');
 const valid=()=>Boolean(key&&pane?.isConnected&&net?.who?.()&&key===net.who()+'\n'+branch);
 const status=(txt)=>tag('p',txt,{class:'sham-fin-status',role:'status'});
 function mount(logout){
  pane=tag('section',null,{id,class:'sham-finance', 'aria-labelledby':'sham-fin-heading'});
  const header=tag('header',null,{class:'sham-fin-header'});
  const title=tag('div');
  title.append(tag('small','تقارير الفرع'),tag('h2','المحاسبة',{id:'sham-fin-heading'}),tag('p','حساب مبيعات الطعام وهامشها بعد تكلفة شرائه، بدون أجرة التوصيل.'));
  const controls=tag('div',null,{class:'sham-fin-controls'});
  const label=tag('label','تاريخ المبيعات · دمشق');
  dateInput=tag('input',null,{class:'ctrl',type:'date',max:isoDay()});
  dateInput.value=date;
  dateInput.addEventListener('change',()=>{
   if(!valid())return;
   const candidate=dateInput.value;
   if(!validDate(candidate)||candidate>isoDay()){dateInput.value=date;return}
   date=candidate;reportError=false;drawReport();loadReport();
  });
  label.append(dateInput);
  const refresh=tag('button','تحديث التقرير والإشعارات',{type:'button',class:'sec'});
  refresh.addEventListener('click',()=>{if(valid()){loadReport(true);loadPromos(true)}});
  controls.append(label,refresh);header.append(title,controls);
  reportBody=tag('div',null,{class:'sham-fin-report'});
  promoBody=tag('div',null,{class:'sham-fin-promos'});
  pane.append(header,reportBody,promoBody);logout.before(pane);
 }
 function drawReport(){
  if(!valid())return;
  clear(reportBody);
  const rows=report[date];
  if(reportError){reportBody.append(status('تعذّر تحميل التقرير. اضغط «تحديث التقرير والإشعارات» للمحاولة مجدداً.'));if(!rows)return}
  if(!rows){reportBody.append(status('جارٍ تحميل مبيعات الفرع…'));return}
  if(!rows.length){reportBody.append(status('لا توجد أصناف من طلبات مُسلّمة في هذا التاريخ.'));return}
  const sw=summarizeCashierMargin(rows);
  const totals=tag('div',null,{class:'sham-fin-kpis'});
  for(const [label,text] of [['عدد القطع',num(sw.qty)],['إيراد الأصناف',cash(sw.revenue)],['تكلفة شراء الطعام',sw.costUnavailable?'ناقص تكلفة':cash(sw.food_cost)],['الهامش بعد تكلفة الطعام',sw.costUnavailable?'ناقص تكلفة':cash(sw.margin)]]){
   const cell=tag('div');cell.append(tag('span',label),tag('strong',text));totals.append(cell)
  }
  reportBody.append(totals);
  const wrap=tag('div',null,{class:'sham-fin-scroll',tabindex:'0','aria-label':'جدول المحاسبة'});
  const table=tag('table',null,{class:'sham-fin-table'});
  const head=tag('thead'), hRow=tag('tr');
  for(const t of ['الصنف','الكمية','إيراد الصنف','تكلفة شراء الطعام','الهامش بعد تكلفة الطعام'])hRow.append(tag('th',t,{scope:'col'}));
  head.append(hRow);table.append(head);
  const tbody=tag('tbody');
  for(const r of rows){
   const unavailable=missing(r),row=tag('tr');row.append(tag('th',r.name,{scope:'row'}),tag('td',num(r.qty)),tag('td',cash(r.revenue)),tag('td',unavailable?'ناقص تكلفة':cash(r.food_cost)),tag('td',unavailable?'ناقص تكلفة':cash(r.margin)));
   tbody.append(row)
  }
  table.append(tbody);wrap.append(table);reportBody.append(wrap);
  if(sw.costUnavailable)reportBody.append(status('الأصناف التي لم تُسجّل تكلفة شرائها لا تُعامل كأن تكلفتها صفر.'));
 }
 function drawPromos(){
  if(!valid())return;
  clear(promoBody);
  promoBody.append(tag('h3','إشعارات عروض الفرع'));
  if(promoError)promoBody.append(status('تعذّر تحميل إشعارات العروض.'));
  if(!promos){if(!promoError)promoBody.append(status('جارٍ تحميل الإشعارات…'));return;}
  if(!promos.length){promoBody.append(status('ما في عروض جديدة ضمن نطاق فرعك.'));return;}
  const list=tag('ul',null,{class:'sham-fin-promo-list'});
  const fresh=promos.filter(p=>!seenPromos.has(String(p.id))).length;
  if(fresh)promoBody.append(status(fresh===1?'عرض جديد للفرع':num(fresh)+' عروض جديدة للفرع'));
  for(const p of promos){
   const item=tag('li');
   item.append(tag('strong',p.title||'عرض للفرع'),tag('p',p.body||''));
   if(p.created_at)item.append(tag('time',stamp(p.created_at),{datetime:p.created_at}));
   list.append(item);
  }
  promoBody.append(list);
 }
 function loadReport(force=false){
  if(!valid()||!validDate(date)||typeof net.rpc!=='function')return;
  if(reportFlight?.date===date&&!force)return;
  if(!force&&report[date]&&Date.now()-reportTime<20000)return;
  const state={date,scope,key};reportFlight=state;reportError=false;
  Promise.resolve().then(()=>scope===state.scope&&key===state.key?net.rpc('sham_sales_margin',{p_branch:branchFor(state.key),p_date:state.date}):null).then(data=>{
   if(reportFlight!==state||scope!==state.scope||key!==state.key)return;
   report[state.date]=normalizeCashierMargin(data);reportTime=Date.now();if(date===state.date)drawReport();
  }).catch(()=>{
   if(reportFlight!==state||scope!==state.scope||key!==state.key)return;
   if(date===state.date){reportError=true;drawReport()}
  }).finally(()=>{if(reportFlight===state)reportFlight=null});
 }
 const branchFor=k=>k.split('\n')[1]||'';
 function loadPromos(force=false){
  if(!valid()||typeof net.query!=='function'||(promoFlight&&!force))return;
  if(!force&&promos&&Date.now()-promoTime<60000)return;
  const state={scope,key};promoFlight=state;promoError=false;
  Promise.resolve().then(()=>scope===state.scope&&key===state.key?net.query('sham_promotions?select=id,branch,audience,title,body,created_at&order=created_at.desc&limit=70',true):null).then(data=>{
   if(promoFlight!==state||scope!==state.scope||key!==state.key)return;
   seenPromos=new Set((promos||[]).map(p=>String(p.id)));
   promos=Array.isArray(data)?data.filter(p=>p&&['cashier','cashiers','both'].includes(p.audience)&&(!p.branch||String(p.branch)===String(branch))):[];
   promoTime=Date.now();drawPromos();
  }).catch(()=>{
   if(promoFlight!==state||scope!==state.scope||key!==state.key)return;
   promoError=true;drawPromos();
  }).finally(()=>{if(promoFlight===state)promoFlight=null});
 }
 function reset(){
  scope+=1;report=Object.create(null);promos=null;seenPromos=new Set();promoError=false;reportError=false;
  reportTime=0;promoTime=0;reportFlight=null;promoFlight=null;lastSig='';date=lastDay=isoDay();
  pane?.remove();pane=null;
 }
 function update(orders,ownBranch){
  const cashId=net?.who?.(),logout=target(),safeBranch=String(ownBranch||'').trim();
  if(!cashId||!safeBranch||!logout){if(key||pane)reset();key='';branch='';return;}
  const newKey=cashId+'\n'+safeBranch;
  if(key!==newKey){reset();key=newKey;branch=safeBranch;}
  const currentDay=isoDay();
  if(currentDay!==lastDay){if(date===lastDay)date=currentDay;lastDay=currentDay;}
  const signature=JSON.stringify((Array.isArray(orders)?orders:[]).filter(o=>o?.branch===branch).map(o=>[String(o.id||''),o.status,o.done_at||o.deliveredAt,o.sub,o.price]));
  const changed=lastSig!==signature;lastSig=signature;
  if(!pane?.isConnected)mount(logout);else{dateInput.max=currentDay;dateInput.value=date;}
  drawReport();drawPromos();loadReport(changed);loadPromos();
 }
 return {update};
}
