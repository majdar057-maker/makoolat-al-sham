import {nutritionEstimate,nutritionTotal,NUTRITION_SOURCE,NUTRITION_NOTE} from './nutrition.js';
import {WEIGHT_ID,WEIGHT_MIN,WEIGHT_MAX,isWeight,weightQty,qtyLabel} from './weight.js';
const ESC = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const e = x => String(x ?? '').replace(/[&<>"']/g,k=>ESC[k]);
const nf=new Intl.NumberFormat('en');
const money=n=>Number.isFinite(Number(n))?nf.format(n)+' ل.س':'السعر غير متاح';
const through = (paths, klass='')=>`<svg class="${klass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const paths={
 pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1116 0z"/><circle cx="12" cy="10" r="2"/>',
 find:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>', tune:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="white"/><circle cx="15" cy="17" r="2" fill="white"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', arrow:'<path d="m15 6-6 6 6 6"/>',
 fire:'<path d="M12 21c-4.3 0-7-2.7-7-6.1 0-2.8 1.7-4.4 3.2-5.8.2 1.6 1 2.4 1.7 2.7-.5-3 1-5.9 3.8-8.8.1 3.5 2.1 4.7 3.5 6.2C18.6 10.7 19 12.7 19 15c0 3.5-2.7 6-7 6z"/><path d="M10 19c-1-2 .2-3.4 2-5 .3 1.8 2.7 3 2 5"/>',
 heart:'<path d="M20.8 9.2c0 4.4-8.8 9.1-8.8 9.1s-8.8-4.7-8.8-9.1A4.4 4.4 0 0 1 12 7.8a4.4 4.4 0 0 1 8.8 1.4z"/>',
 bag:'<path d="M5 8h14l2 13H3zm4 0V6a3 3 0 0 1 6 0v2"/>',
 hand:'<path d="M4 12h16v6H4zM7 12V6h10v6m-7-3h4m-5 9v2m6-2v2"/>',
 cook:'<path d="M4 13h16l-2 7H6zm-2 0h20M8 3c-2 2 2 3 0 5m4-5c-2 2 2 3 0 5m4-5c-2 2 2 3 0 5"/>',
 scooter:'<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 17 10 9h4l4 9m-8-9-3-3H5m9 3 2-4h3"/>',
 done:'<path d="m5 12 4 4L19 6"/>', user:'<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 phone:'<path d="M7 3H4l-1 4c1 6 8 13 14 14l4-1v-3l-5-3-2 3c-3-1-6-4-7-7l3-2z"/>',
 receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6"/>',
 gift:'<path d="M4 10h16v11H4zM3 6h18v4H3zm9 0v15M12 6C5 6 6 0 9 2c1 1 3 4 3 4zm0 0c7 0 6-6 3-4-1 1-3 4-3 4z"/>',
 shop:'<path d="M3 10V6l2-3h14l2 3v4m-17 1v10h16V11M9 21v-6h6v6M3 10c2 2 4 2 6 0 2 2 4 2 6 0 2 2 4 2 6 0"/>'};
const ic=(k,c)=>through(paths[k]||'',c);
const categories=['الأكثر طلباً','الشاورما','الفروج','السندويش','البطاطا','الوجبات','شاورما لحمة','السلطات','مقبلات','مشروبات','إضافات'];
const states=[
 ['new','استلم المطعم طلبك','المطعم عم يراجع تفاصيل الطلب.','hand'],
 ['accepted','عم يتحضّر طلبك','المطبخ بلّش تجهيز طلبك.','cook'],
 ['ready','الطلب جاهز','تم تجهيز طلبك وهو بانتظار الاستلام.','bag'],
 ['assigned','طلبك بالطريق','السائق استلم الطلب من الفرع.','scooter'],
 ['done','تم تسليم طلبك','صحتين وهنا! فيك تخبرنا كيف كانت التجربة.','done']
];
const overlays={crispy:['الفروج','الوجبات'],shawarma:['الشاورما','الوجبات'],wrap:['الشاورما','السندويش'],broasted:['الفروج','الوجبات'],maria:['الشاورما','السندويش'],burger:['السندويش']};
const groups={
 'الاكثر طلبا':['شايع','شائع','popular','best seller'],'الشاورما':['شاورما'],'الفروج':['فروج','دجاج','بروستد','كريسبي','مقرمش','chicken'],
 'السندويش':['سندويش','ساندويش','برغر','راب'],'البطاطا':['بطاطا','بطاطس'],'الوجبات':['وجبه','وجبات','بوكس','عربي'],
 'شاورما لحمه':['شاورما لحمه','شاورما لحم','شاورما عجل'],'السلطات':['سلطه','سلطات','فتوش','تبوله'],
 'مقبلات':['مقبلات','حمص','متبل','مخلل'], 'مشروبات':['مشروب','مشروبات','عصير','مياه','كولا','بيبسي','ماء'], 'اضافات':['اضافات','خبز','ثوم','صوص']};
const relations=[
 ['كريسبي','كرسبي','crispy','مقرمش','بروستد','دجاج','فروج'],['شاورما','شوارما','shawarma','عربي','ماريا'],['سندويش','ساندويش','سندويتش','راب','برغر','burger'],
 ['بطاطا','بطاطس','fries','بطاطا سمون'],['سلطه','سلطات','فتوش','تبوله'],['مشروب','مشروبات','عصير','بيبسي','كولا'],['ثوم','توم','ثوميه','صوص']
];
export function normalizeSearch(x){ return String(x??'').toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/[ىي]/g,'ي').replace(/ة/g,'ه').replace(/[ؤ]/g,'و').replace(/[ئ]/g,'ي').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim(); }
function inCat(p,cat){
 if(!cat)return true;
 if(Array.isArray(p.categories)&&p.categories.some(c=>normalizeSearch(c)===normalizeSearch(cat)))return true;
 const hay=normalizeSearch([p.category,p.name,p.badge, ...(Array.isArray(p.tags)?p.tags:[])].join(' '));
 if(cat==='الأكثر طلباً')return p.popular===true||['شائع','الأكثر طلباً','الأكثر طلبا'].includes(p.badge);
 if(overlays[p.id]?.includes(cat))return true;
 if(normalizeSearch(p.category)===normalizeSearch(cat))return true;
 if(cat==='الشاورما'&&hay.includes('شاورما لحمه'))return true;
 return (groups[normalizeSearch(cat)]||[normalizeSearch(cat)]).some(t=>hay.includes(t));
}
export function rankProducts(list,query,nonSpicy=false){
 const raw=normalizeSearch(query);
 const noHeat=nonSpicy||/(?:بدون|بلا|مو|مش|غير) (?:حاره|حار|حره|حاد|حده|حد|حر|شطه)(?: |$)/u.test(raw);
 const q=raw.replace(/(?:بدون|بلا|مو|مش|غير) (?:حاره|حار|حره|حاد|حده|حد|حر|شطه)(?: |$)/gu,'').trim();
 const pools=relations.filter(a=>a.some(x=>q.includes(x))).flat();
 const words=q.split(' ').filter(x=>x.length>1);
 return list.map((p,i)=>{
   const name=normalizeSearch(p.name), hay=normalizeSearch([p.name,p.category,p.description,...(Array.isArray(p.tags)?p.tags:[])].join(' '));
   const hot=p.spicy===true || (p.spicy!==false&&/(?:^| )(?:حره|حاره|حار|شطه|سبايسي|spicy|hot)(?: |$)/u.test(hay.replace(/(?:بدون|غير|مو|بلا) (?:حاره|حار|شطه)/g,'')));
   if(noHeat&&hot)return null;
   let score=q?(name===q?150:name.includes(q)?100:hay.includes(q)?70:0):1;
   score+=words.reduce((n,w)=>n+(name.includes(w)?18:hay.includes(w)?6:0),0);
   if(pools.length&&pools.some(w=>hay.includes(w)))score+=11;
   return score?{p,score,i}:null;
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.p);
}
let ac;
export function addChime() {
 try {
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  ac=ac||new Audio();const play=()=>{const t=ac.currentTime;
   [523.25,659.25,783.99].forEach((hz,i)=>{const a=ac.createOscillator(),v=ac.createGain(),t0=t+i*.092;a.type='sine';a.frequency.value=hz;v.gain.setValueAtTime(.0001,t0);v.gain.exponentialRampToValueAtTime(.068,t0+.027);v.gain.exponentialRampToValueAtTime(.0001,t0+.22);a.connect(v);v.connect(ac.destination);a.start(t0);a.stop(t0+.24);});};
  if(ac.state==='suspended')ac.resume().then(play).catch(()=>{});else play();
 }catch{}
}
const asset=(base,file)=>base+'media/'+encodeURIComponent(file);
const stateWords={available:'متاح',busy:'مشغول',crowded:'مزدحم',closed:'مغلق'};
const branchStatus=b=>stateWords[b?.service_state]||'';
const safeAsset=(base,file)=>{
 const s=typeof file==='string'?file:'';
 if(/^[\w.-]+\.(?:webp|png|jpe?g|avif)$/i.test(s))return asset(base,s);
 try{
  const u=new URL(s);
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash)return '';
  if(u.hostname==='majdar057-maker.github.io'&&/^\/makoolat-al-sham\/media\/[\w.%-]+\.(?:webp|png|jpe?g|avif)$/i.test(u.pathname))return u.href;
  if(u.hostname==='barbjcacuvqsjgckpzol.supabase.co'&&/^\/storage\/v1\/object\/public\/(?:sham-menu-images\/|sham-show-branch-photos\/[\w-]+\/)[\w.-]+\.(?:webp|png|jpe?g)$/i.test(u.pathname))return u.href;
 }catch{}
 return '';
};
const branchCovers=['0D8A2583.webp','0D8A2752-1024x683.webp','0D8A2643-1024x683.webp','IMG_0626-1024x718.webp','0D8A2729-1024x683.webp','0D8A2577.webp'];
const menuIllustrations=Object.fromEntries(Array.from({length:9},(_,i)=>['dish-'+(45+i),'menu-illustration-'+(45+i)+'.webp']));
const categoryCovers={'الشاورما':'0D8A2583.webp','الفروج':'0D8A2752-1024x683.webp','السندويش':'IMG_0732.webp','الوجبات':'IMG_0626-1024x718.webp','السلطات':'IMG_0662.webp','مقبلات':'0D8A2744-1024x683.webp','البطاطا':'menu-illustration-46.webp','شاورما لحمة':'menu-illustration-47.webp','مشروبات':'menu-illustration-49.webp','إضافات':'menu-illustration-50.webp'};
const photo=(base,file,label,fallback,caption='صورة توضيحية')=>{
 const actual=safeAsset(base,file),backup=asset(base,fallback||'0D8A2583.webp');
 const primary=actual||backup;
 return `<img src="${e(primary)}" alt="${e(actual?label:caption+' · '+label)}" loading="lazy" decoding="async" data-sham-fallback="${e(backup)}" data-sham-caption="${e(caption)}" data-sham-brand="${e(asset(base,'brand.jpg'))}"><span class="sc-photo-caption" ${actual?'hidden':''}>${e(caption)}</span>`;
};
// Also handle expired or removed uploaded images with a clearly labelled local photo.
if(typeof document!=='undefined')document.addEventListener('error',event=>{
 const img=event.target;if(!(img instanceof HTMLImageElement)||!img.dataset.shamFallback)return;
 const fallback=img.dataset.shamFallback;delete img.dataset.shamFallback;
 const caption=img.nextElementSibling;if(caption?.classList.contains('sc-photo-caption'))caption.hidden=false;
 img.alt=img.dataset.shamCaption||'صورة توضيحية';
 if(img.getAttribute('src')===fallback){img.src=img.dataset.shamBrand;return;}
 img.src=fallback;
},true);

export function makeCustomer({render,setView}={}){
 let state={},lastBranch, active='', query='', nonSpicy=false, filters=false, accountSection='', branchOnly=false, viewed;
 const key=()=>`sham-customer-ui-v2:${state.profile||'preview'}`;
 const get=()=>{try{const x=JSON.parse(localStorage.getItem(key()));return {fav:Array.isArray(x?.fav)?x.fav:[],addresses:Array.isArray(x?.addresses)?x.addresses:[],name:String(x?.name||''),phone:String(x?.phone||'')};}catch{return {fav:[],addresses:[],name:'',phone:''}}};
 const put=x=>{try{localStorage.setItem(key(),JSON.stringify(x))}catch{}};
 const branch=()=>state.branches?.find(b=>String(b.id)===String(state.branch));
 const productList=()=>Array.isArray(state.db?.products)?state.db.products:[];
 const stock=p=>Number(state.db?.stock?.[state.branch]?.[p.group||p.id]??0)>=(isWeight(p)?WEIGHT_MIN:Number(p.units??1));
 const prices=p=>state.branch?state.db?.prices?.[state.branch]?.[p.id]:null;
 const myOrders=()=>[...(state.db?.orders||[])].filter(x=>x.profile===state.profile).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
 const logo=()=>asset(state.base,'brand.jpg');
 function searchMarkup(){
  return `<div class="sc-search-area"><label class="sc-search-label" for="sham-query">البحث بالمنيو</label><div class="sc-searchbox">${ic('find')}<input id="sham-query" type="search" data-sham-input="query" placeholder="${branch()?'اكتب اسم الصنف أو الوجبة':'ابحث عن شاورما أو كريسبي'}" value="${e(query)}" autocomplete="off" enterkeyhint="search"><button type="button" class="sc-soft-icon" data-sham="filters" aria-expanded="${filters}" aria-label="فلترة البحث">${ic('tune')}</button></div><div class="sc-filter-pop" ${filters?'':'hidden'}><label><input type="checkbox" data-sham-input="nonspicy" ${nonSpicy?'checked':''}> استبعاد الأصناف الموسومة حارّة</label><small>حسب الوصف المتوفر، مو تأكيد لمكوّنات الوجبة.</small></div></div>`;
 }
 function header(home=false){
  const b=branch();
  return `<header class="sc-head"><div class="sc-kicker sc-pagein">${home?'<span>نكهة شامية من فرعك</span>':'<span>مأكولات الشام</span>'}<button type="button" class="sc-location" data-act="nav" data-id="branches">${ic('pin')}${e(b?.name||'اختار فرع التوصيل')}${ic('arrow')}</button></div>${home?searchMarkup():''}</header>`;
 }
 function branchesMarkup(full){
  const b=branch(), bs=(state.branches||[]).filter(x=>!branchOnly||x.active);

  const shown=full?bs:bs.filter(x=>x.active).slice(0,4);
  return `<section class="sc-section sc-branches" id="branches"><div class="sc-heading"><div><p class="sc-label">من أي منطقة؟</p><h2>فروع مأكولات الشام</h2></div>${full?'<button class="sc-inline" type="button" data-sham="available" aria-pressed="'+branchOnly+'">'+(branchOnly?'عرض الكل':'الفروع الموجودة فقط')+'</button>':'<button class="sc-inline" type="button" data-act="nav" data-id="branches">كل الفروع ←</button>'}</div>
   ${full?`<div class="sc-locate"><button type="button" data-act="gps">${ic('pin')} استخدم موقعي</button><small>رح نظهر كل الفروع إذا ما توفر اقتراح موثوق.</small></div>${state.gpsMsg?`<p class="notice" role="status">${e(state.gpsMsg)}${state.suggest?.b?.id?` <button type="button" class="sec" data-act="branch" data-id="${e(state.suggest.b.id)}">اختار هالفرع</button>`:''}</p>`:''}`:''}
   <div class="sc-branch-grid">${shown.map((x,i)=>`<article class="sc-branch-card"><button type="button" class="sc-branch-link" data-act="branch" data-id="${e(x.id)}" ${x.active?'':'disabled'}><div class="sc-branch-cover">${photo(state.base,x.image,'فرع '+x.name,branchCovers[i%branchCovers.length],'من أطباقنا')}<img class="sc-branch-logo" src="${e(logo())}" alt=""><span class="sc-branch-status">${state.featureMode&&branchStatus(x)?e(branchStatus(x)):!x.active?'قريباً':b?.id===x.id?'فرعك الحالي':'منيو الفرع'}</span></div><div class="sc-branch-info"><div><h3>${e(x.name)}</h3><span>${ic('pin')}${e(x.address||'دمشق وريفها')}</span>${state.featureMode&&x.active&&x.eta_minutes?`<small class="sham-branch-eta">توصيل متوقّع: ${e(x.eta_minutes)} دقيقة</small>`:''}</div>${ic('arrow')}</div></button></article>`).join('')||'<p class="sc-empty">ما في فروع للعرض.</p>'}</div></section>`;
 }
 function categoryRow(){
  return `<div class="sc-cat-list" role="group" aria-label="تصنيفات المنيو">${['الكل',...categories].map((c,i)=>`<button type="button" data-sham="category" data-id="${e(i?c:'')}" aria-pressed="${(active||'الكل')===c}">${i===1?ic('fire'):''}${e(c)}</button>`).join('')}</div>`;
 }
 const lineDrafts=new Map(), reviewDrafts=new Map();
 const draftKey=id=>String(state.branch||'')+':'+String(id);
 const lineDraft=id=>lineDrafts.get(draftKey(id))||{qty:id===WEIGHT_ID?'100':'1',note:'',open:false};
 function saveLineDraft(id,patch){const d={...lineDraft(id),...patch};lineDrafts.set(draftKey(id),d);return d;}
 function clearInline(id){lineDrafts.delete(draftKey(id));}
 function inlineLine(el){
  const card=el?.closest('.sc-item');if(!card)return null;
  const input=card.querySelector('[data-sham-input="qty"]'),raw=String(input?.value??'').trim();
  const qty=Number(raw),warn=card.querySelector('.sc-item-warning');
  const weighted=card.dataset.shamLine===WEIGHT_ID;if(!/^\d+$/.test(raw)||(weighted?!weightQty(qty):!Number.isSafeInteger(qty)||qty<1||qty>999)){
   if(warn)warn.textContent=weighted?'اكتب وزناً صحيحاً من 50 إلى 5000 غرام.':'اكتب كمية صحيحة من 1 إلى 999.';
   input?.focus();return null;
  }
  if(warn)warn.textContent='';
  return {qty,note:String(card.querySelector('[data-sham-input="note"]')?.value||'').trim().slice(0,100)};
 }
 function nutritionMarkup(p,grams){
  const n=nutritionEstimate(p.id,isWeight(p)?(weightQty(Number(grams))?Number(grams):100):null);
  if(!n)return '';
  return `<div class="sc-nutrition"><div class="sc-nutrition-pills"><span>≈ ${isWeight(p)?n.kcal:Math.round(n.kcal/10)*10} سعرة</span><span>≈ ${isWeight(p)?n.protein:Math.round(n.protein)} غ بروتين</span></div><small>${isWeight(p)?'حسب الوزن المختار':'لوجبة افتراضية بوزن '+n.grams+' غ'} • تقديري</small><details class="sc-nutrition-details"><summary>كيف حُسبت؟</summary><p>${e(NUTRITION_NOTE)}</p><ul>${n.recipe.map(x=>`<li>${e(x.name)}: ${x.grams} غ — لكل 100 غ: ${Math.round(x.per100Kcal)} سعرة، ${Math.round(x.per100Protein*10)/10} غ بروتين</li>`).join('')}</ul><p>المجموع = وزن كل مكوّن × قيمته لكل 100 غ ÷ 100.</p><a href="${NUTRITION_SOURCE}" target="_blank" rel="noopener noreferrer">مصدر بيانات USDA SR28</a></details></div>`;
 }
 function refreshWeight(line){
  if(line?.dataset.shamLine!==WEIGHT_ID)return;
  const p=productList().find(x=>x.id===WEIGHT_ID),input=line.querySelector('[data-sham-input="qty"]');if(!p||!input)return;
  const grams=Number(input.value),n=line.querySelector('.sc-nutrition');if(n)n.outerHTML=nutritionMarkup(p,grams);
  const sum=line.querySelector('.sc-weight-total');if(sum)sum.textContent=weightQty(grams)&&prices(p)!=null?'سعر الكمية: '+money(grams*prices(p)/100):'أدخل وزناً صحيحاً (50–5000 غ)';
  line.querySelectorAll('[data-sham="weight-preset"]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.id)===grams)));
 }
 function item(p){
  const fav=get().fav.includes(p.id),price=prices(p),sell=!!state.branch&&stock(p)&&price!=null;
  const id=e(p.id),name=e(p.name),d=lineDraft(p.id),weighted=isWeight(p);
  return `<article class="sc-item" data-sham-line="${id}">
   <div class="sc-item-photo">${photo(state.base,p.image,p.name,(weighted?'0D8A2597.webp':menuIllustrations[p.id])||categoryCovers[p.category]||branchCovers[0])}<button type="button" class="sc-like" aria-label="${fav?'إزالة من المفضلة':'إضافة إلى المفضلة'}" aria-pressed="${fav}" data-sham="fav" data-id="${id}">${ic('heart')}</button></div>
   <div class="sc-item-info">${p.badge?`<span class="sc-item-badge">${e(p.badge==='شائع'?'الأكثر طلباً':p.badge)}</span>`:''}<h3>${name}</h3><p>${e(p.description||p.category)}</p>${nutritionMarkup(p,d.qty)}<div class="sc-item-foot"><b>${state.branch?(price==null?'السعر غير متاح':money(price)):'حسب الفرع'}${weighted?' / 100 غ':''}</b>${state.branch?`<span class="sc-availability ${sell?'is-available':'is-unavailable'}">${sell?'متاح':'غير متاح'}</span>`:`<button type="button" class="sc-plus" aria-label="اختر فرعاً لـ ${name}" data-act="nav" data-id="branches">${ic('bag')}</button>`}</div></div>
   ${sell?`<div class="sc-line-controls">
    ${weighted?`<div class="sc-weight-options"><b>اختر الوزن أو اكتب كمية مخصصة</b><div>${[100,250,500,1000].map(g=>`<button type="button" class="sec" data-sham="weight-preset" data-id="${g}" aria-pressed="${Number(d.qty)===g}">${g} غ</button>`).join('')}</div><small class="sc-weight-total">سعر الكمية: ${money(Number(d.qty)*price/100)}</small></div>`:''}
    <div class="sc-line-first"><div class="sc-stepper" aria-label="كمية ${name}"><button type="button" data-sham="qty-minus" aria-label="إنقاص كمية ${name}">−</button><input type="number" min="${weighted?WEIGHT_MIN:1}" max="${weighted?WEIGHT_MAX:999}" step="1" inputmode="numeric" dir="ltr" data-sham-input="qty" value="${e(d.qty)}" aria-label="كمية ${name}"><button type="button" data-sham="qty-plus" aria-label="زيادة كمية ${name}">+</button></div>
    <button type="button" class="sc-add" data-act="add-inline" data-id="${id}" aria-label="أضف ${name} إلى السلة">${ic('plus')} إضافة${weighted?' الوزن':''}</button></div>
    <details class="sc-line-note" ${d.open?'open':''}><summary>ملاحظة <small>اختياري</small></summary><textarea rows="2" maxlength="100" data-sham-input="note" aria-label="ملاحظة للصنف ${name}" placeholder="بدون مخلّل مثلاً">${e(d.note)}</textarea></details>
    <p class="sc-item-warning" role="alert"></p>
   </div>`:''}</article>`;
 }
 function productRows(){
  const viewList=productList().filter(p=>inCat(p,active));
  const results=rankProducts(viewList,query,nonSpicy);
  return `${query.trim()?`<p class="sc-result-note" role="status">${results.length?`عرض ${results.length} نتيجة مطابقة أو قريبة`:'ما لقينا نتيجة بهالقسم'}</p>`:''}<div class="sc-items">${results.map(item).join('')||'<p class="sc-empty">ما في أصناف مطابقة حالياً. جرّب تصنيف تاني أو امسح البحث.</p>'}</div>`;
 }
 function statusCard(o){
  if(!o)return '';
  const shown=states.filter(([k])=>o.type==='delivery'||k!=='assigned');
  const current = shown.findIndex(([k])=>k===o.status);
  const canceled=['cancelled','canceled','deleted','rejected'].includes(o.status);
  const txt=canceled?'تم إلغاء الطلب':shown[current]?.[1]||'عم يتحدّث الطلب';
  const sub=canceled?'الطلب ما عاد قيد التنفيذ.':shown[current]?.[2]||'تابع هون لمعرفة آخر حالة.';
  return `<div class="sc-track" role="status"><img class="sc-track-mark" src="${e(logo())}" alt=""><div class="sc-track-top"><span><img src="${e(logo())}" alt=""> مأكولات الشام</span><b dir="ltr">#${e(o.id)}</b></div><div class="sc-track-msg"><span class="sc-track-current">${ic(canceled?'receipt':shown[current]?.[3]||'receipt')}</span><div><h3>${txt}</h3><p>${sub}</p></div></div>
    ${canceled?'':`<ol class="sc-track-line" style="--step-count:${shown.length};--advance:${current<0?0:current/(shown.length-1)}">${shown.map(([k,label,_,icon],i)=>`<li class="${i<=current?'passed':''}" ${k===o.status?'aria-current="step"':''} title="${e(label)}">${ic(icon)}<span class="sr-only">${e(label)}</span></li>`).join('')}</ol>`}</div>`;
 }
 function reviewMarkup(o){
  if(o.rating)return `<div class="sc-review-done"><b>وصل تقييمك، شكراً!</b><p>الأكل ${e(o.rating.food)}/5 · السرعة ${e(o.rating.speed)}/5</p></div>`;
  if(o.status!=='done')return '';
  const row=(field,label)=>{
   const n=reviewDrafts.get(String(o.id))?.[field]||0;
   return `<fieldset class="sc-stars"><legend>${label}</legend><div class="sc-star-buttons">${[1,2,3,4,5].map(v=>`<label class="${v<=n?'lit':''}"><input type="radio" name="sham-${field}-${e(o.id)}" value="${v}" data-sham-rating="${field}" ${v===n?'checked':''}><span aria-hidden="true">★</span><span class="sr-only">${v} من 5</span></label>`).join('')}</div></fieldset>`;
  };
  return `<div class="sc-review" data-sham-review="${e(o.id)}"><h3>كيف كان طلبك؟</h3><div class="sc-review-grid">${row('food','تقييم الأكل')}${row('speed',o.type==='delivery'?'سرعة التوصيل':'سرعة التجهيز')}</div><p class="sc-review-error" id="review-error-${e(o.id)}" role="alert"></p><button type="button" data-act="review" data-id="${e(o.id)}">أرسل التقييم</button></div>`;
 }
 function orders(){
  return `${header()}<section class="sc-section"><div class="sc-heading"><div><p class="sc-label">من الفرع للباب</p><h1>طلباتي</h1></div></div><div class="sc-orders">${myOrders().map(o=>`<article class="sc-order" id="tracking-${e(o.id)}">${statusCard(o)}<div class="sc-order-detail"><div class="sc-heading"><h3>${e((state.branches||[]).find(b=>b.id===o.branch)?.name||'الفرع')}</h3>${o.at&&state.clockText&&Number.isFinite(new Date(o.at).getTime())?`<small>${e(state.clockText(o.at))}</small>`:''}</div>${(o.lines||[]).map(l=>`<div class="orderline"><span>${e(l.name)} × ${e(qtyLabel(l))}${l.note?' · '+e(l.note):''}</span><b>${money(l.qty*l.price)}</b></div>`).join('')}<p class="sc-cash">نقداً عند الاستلام <strong>${money(o.price)}</strong></p>${o.destination?`<p class="dim">${e(o.destination)}</p>`:''}${state.featureMode&&o.order_note?`<p class="notice">ملاحظة الطلب: ${e(o.order_note)}</p>`:''}${state.featureMode&&o.type==='delivery'&&!['done','cancelled','canceled'].includes(o.status)?`<p class="sham-order-eta">${o.eta_at&&Number.isFinite(Date.parse(o.eta_at))?'الوصول المتوقع: '+e(state.clockText(o.eta_at)):'وقت الوصول المتوقع لسه مو محدّد'}</p>`:''}<button class="sec" type="button" data-act="receipt" data-id="${e(o.id)}">عرض الفاتورة</button>${reviewMarkup(o)}</div></article>`).join('')||'<p class="sc-empty">لسّه ما عندك طلبات.</p>'}</div></section>`;
 }
 function review(id){
  const values=reviewDrafts.get(String(id));
  if(!values||[values.food,values.speed].some(n=>!Number.isInteger(n)||n<1||n>5)){const el=document.getElementById('review-error-'+id);if(el)el.textContent='اختار تقييم الأكل وتقييم السرعة قبل الإرسال.';return null;}
  return {food:values.food,speed:values.speed};
 }
 function account(){
  const profile=get();
  const links=[['profile','user','الملف ورقم الهاتف','تعديل اسم العرض ورقم المعاينة'],['addresses','pin','عناويني','حفظ موقع أو عنوان للتجربة'],['favorites','heart','المفضلة',profile.fav.length?`${profile.fav.length} أصناف محفوظة`:'الأكلات اللي بتحبها'],['orders','receipt','طلباتي','تابع طلباتك وتقييماتك'],['invite','gift','ادعُ صديق','رابط التجربة']];
  return `${header()}<section class="sc-section sc-account"><div class="sc-heading"><div><p class="sc-label">مساحتك</p><h1>حسابي</h1></div></div><div class="sc-profile"><span class="sc-profile-icon">${ic('user')}</span><div><h2>${e(profile.name||'ضيف مأكولات الشام')}</h2><p>${e(profile.phone||'ما في رقم محفوظ')}</p></div></div><div class="sc-settings">${links.map(([k,i,label,description])=>`<button type="button" class="sc-setting" ${['orders','invite'].includes(k)?k==='orders'?'data-act="nav" data-id="orders"':'data-act="invite"':`data-sham="account" data-id="${k}" aria-expanded="${accountSection===k}"`}><span class="sc-setting-icon">${ic(i)}</span><span><b>${label}</b><small>${description}</small></span>${ic('arrow')}</button>`).join('')}</div>
  ${accountSection==='profile'?`<form class="sc-ac-panel" data-sham-form="profile"><h2>الملف الشخصي</h2><p>هدول بيانات معاينة على هالجهاز فقط؛ ما في تسجيل SMS. لا تستخدم معلومات شخصية حقيقية.</p><label class="field">اسم العرض<input name="name" class="ctrl" maxlength="55" value="${e(profile.name)}" placeholder="مثلاً: زبون تجريبي"></label><label class="field">رقم معاينة اختياري<input name="phone" class="ctrl" maxlength="24" type="tel" value="${e(profile.phone)}"></label><button>حفظ الملف</button></form>`:''}
  ${accountSection==='addresses'?`<div class="sc-ac-panel"><h2>عناويني التجريبية</h2><p>العناوين محفوظة بالمتصفح، وما بتنرسل لأي مطعم بهالمعاينة.</p>${profile.addresses.map((x,i)=>`<div class="orderline"><span><b>${e(x.name)}</b><br><small>${e(x.value)}</small></span><button type="button" class="sec" data-sham="discard-address" data-id="${i}" aria-label="احذف العنوان التجريبي">حذف</button></div>`).join('')}<form data-sham-form="address"><label class="field">اسم العنوان<input class="ctrl" name="name" maxlength="32" required placeholder="البيت أو الشغل"></label><label class="field">عنوان معاينة<input name="value" class="ctrl" maxlength="140" required placeholder="مثلاً: عنوان تجريبي في الميدان"></label><button>حفظ العنوان</button></form></div>`:''}
  ${accountSection==='favorites'?`<div class="sc-ac-panel"><h2>المفضلة</h2><div class="sc-items">${productList().filter(p=>profile.fav.includes(p.id)).map(item).join('')||'<p class="sc-empty">ما حفظت ولا صنف لحدّ الآن.</p>'}</div></div>`:''}</section>`;
 }
 function cartPage(){
  const cart=state.cart||[],nt=nutritionTotal(cart);
  const other=Object.entries(state.carts||{}).filter(([id,lines])=>String(state.branch)!==id&&Array.isArray(lines)&&lines.length);
  const extra=other.length?`<div class="sc-saved-baskets"><h2>سلال الفروع</h2>${other.map(([id,lines])=>`<div class="orderline"><span><b>${e((state.branches||[]).find(b=>String(b.id)===id)?.name||'فرع آخر')}</b><br><small>${e(lines.reduce((acc,l)=>acc+(isWeight(l)?1:(Number(l.qty)||0)),0))} أصناف</small></span><button type="button" class="sec" data-act="basket-branch" data-id="${e(id)}">مراجعة</button></div>`).join('')}</div>`:'';
  return `${header()}<section class="sc-section"><div class="sc-heading"><div><p class="sc-label">نقداً عند الاستلام</p><h1>السلة</h1></div></div><div class="sc-order-detail">${cart.length?`<h3>${e(branch()?.name||'اختار فرع')}</h3>${cart.map(l=>`<div class="orderline"><span>${e(l.name)} × ${e(qtyLabel(l))}</span><b>${money(l.qty*l.price)}</b></div>`).join('')}<p class="sc-cart-nutrition"><b>تغذية السلة بالتقدير: ${nt.kcal} سعرة · ${nt.protein} غ بروتين</b><br><small>${e(NUTRITION_NOTE)}${nt.missing?' · لا تشمل الأصناف بلا تقدير':''}</small></p><button class="sc-cart-btn" data-act="basket">مراجعة السلة</button>`:`<div class="sc-empty">${ic('bag')}<p>السلة فاضية.</p><button data-act="nav" data-id="home">ارجع للمنيو</button></div>`}${extra}</div></section>`;
 }
 function home(){
  const b=branch(), ongoing=myOrders().find(x=>['new','accepted','ready','assigned'].includes(x.status));
  return `${header(true)}${ongoing?`<section class="sc-section sc-latest">${statusCard(ongoing)}<button class="sc-inline" type="button" data-act="nav" data-id="orders">تفاصيل طلبك ←</button></section>`:''}
  ${b?'':`<section class="sc-banner sc-pagein"><div class="sc-banner-copy"><p class="sc-label">مأكولات الشام</p><h1>شو عبالك<br>تاكل اليوم؟</h1><p>شاورما، فروج، ووجبات بتوصلك من الفرع اللي بتختاره.</p><div class="sham-hero-actions"><button type="button" data-act="nav" data-id="branches">اختار فرعك ${ic('arrow')}</button><button type="button" class="sham-menu-jump" data-act="scroll-menu">تصفّح المنيو ${ic('shop')}</button></div></div><div class="sc-banner-photo"><img src="${e(asset(state.base,'0D8A2583.webp'))}" loading="eager" alt="وجبة شاورما من مأكولات الشام"></div></section><div class="sham-marquee" aria-label="شاورما شامية، فروج، وجبات، مقبلات"><div aria-hidden="true">${Array.from({length:3},()=>'<span>شاورما شامية</span><span>فروج على أصوله</span><span>وجبات للعيلة</span><span>مقبلات وإضافات</span>').join('')}</div></div>`}
  ${b?'':branchesMarkup(false)}
  <section class="sc-section sc-menu" id="menu"><div class="sc-heading"><div><p class="sc-label">${b?'منيو الفرع':'تصفّح المنيو'}</p><h2>${b?e(b.name):'اختار أكلتك'}</h2></div><button class="sc-inline" type="button" data-act="nav" data-id="branches">${b?'غيّر الفرع':'الفروع'} ←</button></div>${categoryRow()}<div id="sc-products">${productRows()}</div></section>
  ${state.db?.config?.promo?`<p class="notice">${e(state.db.config.promo)}</p>`:''}`;
 }
 function shell(s){
  state=s;
  if(lastBranch!==state.branch){if(lastBranch!==undefined){active='';query='';}lastBranch=state.branch;}
  if(viewed&&viewed!=='account'&&s.view==='account')accountSection='';
  viewed=s.view;
  return `<div class="sc" data-sham-view="${e(s.view)}" data-sham-searching="${!!query.trim()}">${s.view==='branches'?header()+branchesMarkup(true):s.view==='orders'?orders():s.view==='account'?account():s.view==='cart'?cartPage():home()}</div>`;
 }
 function repaintProducts(){const d=document.getElementById('sc-products');if(d)d.innerHTML=productRows();}
 document.addEventListener('input',event=>{const el=event.target;const line=el.closest?.('[data-sham-line]');if(line&&['qty','note'].includes(el.dataset?.shamInput)){saveLineDraft(line.dataset.shamLine,{[el.dataset.shamInput]:el.value});if(el.dataset.shamInput==='qty')refreshWeight(line);}
 if(el.dataset?.shamInput==='query'&&el.closest('.sc')){query=el.value;if(query.trim()){active='';el.closest('.sc').querySelectorAll('.sc-cat-list button').forEach(b=>b.setAttribute('aria-pressed',String(!b.dataset.id)));}el.closest('.sc').dataset.shamSearching=String(!!query.trim());repaintProducts();}},false);
 document.addEventListener('change',event=>{const el=event.target;if(el.matches?.('input[data-sham-rating]')){const review=el.closest('[data-sham-review]');if(review&&['food','speed'].includes(el.dataset.shamRating)){
   const v=Number(el.value), k=review.dataset.shamReview;reviewDrafts.set(k,{...reviewDrafts.get(k),[el.dataset.shamRating]:v});el.closest('.sc-star-buttons').querySelectorAll('label').forEach((label,i)=>label.classList.toggle('lit',i<v));
  }}
  if(el.dataset?.shamInput==='nonspicy' &&el.closest('.sc')){nonSpicy=el.checked;repaintProducts();}},false);
 document.addEventListener('toggle',event=>{const el=event.target;if(!el.matches?.('.sc-line-note'))return;const line=el.closest('[data-sham-line]');if(line)saveLineDraft(line.dataset.shamLine,{open:el.open});},true);
 document.addEventListener('click',event=>{
  const el=event.target.closest('button[data-sham]');if(!el||!el.closest('.sc'))return;
  const id=el.dataset.id||'';
  switch(el.dataset.sham){
   case 'qty-minus':case 'qty-plus':{const line=el.closest('[data-sham-line]'),input=line?.querySelector('[data-sham-input="qty"]');if(!input)break;const weighted=line.dataset.shamLine===WEIGHT_ID,n=Number(input.value)||(weighted?100:1),step=weighted?50:1;input.value=String(Math.max(weighted?WEIGHT_MIN:1,Math.min(weighted?WEIGHT_MAX:999,Math.trunc(n)+(el.dataset.sham==='qty-plus'?step:-step))));saveLineDraft(line.dataset.shamLine,{qty:input.value});line.querySelector('.sc-item-warning').textContent='';refreshWeight(line);break;}
   case 'weight-preset':{const line=el.closest('[data-sham-line]'),input=line?.querySelector('[data-sham-input=qty]');if(!input||!weightQty(Number(id)))break;input.value=id;saveLineDraft(line.dataset.shamLine,{qty:id});refreshWeight(line);break;}
   case 'category':active=id;el.closest('.sc-cat-list').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));repaintProducts();break;
   case 'filters':{filters=!filters;el.setAttribute('aria-expanded',String(filters));const p=el.closest('.sc-search-area').querySelector('.sc-filter-pop');p.hidden=!filters;break;}
   case 'available':branchOnly=!branchOnly;render?.();break;
   case 'fav':{const f=get();f.fav=f.fav.includes(id)?f.fav.filter(x=>x!==id):[...f.fav,id];put(f);if(state.view==='account')render?.();else{el.setAttribute('aria-pressed',String(f.fav.includes(id)));el.setAttribute('aria-label',f.fav.includes(id)?'إزالة من المفضلة':'إضافة إلى المفضلة');}break;}
   case 'account':accountSection=accountSection===id?'':id;render?.();if(accountSection)document.querySelector('.sc-ac-panel')?.scrollIntoView({block:'nearest'});break;
   case 'discard-address':{const f=get();f.addresses=f.addresses.filter((_,i)=>String(i)!==id);put(f);render?.();break;}
  }
 });
 document.addEventListener('submit',event=>{
  const form=event.target;if(!form.dataset?.shamForm||!form.closest('.sc'))return;
  event.preventDefault();const d=new FormData(form), f=get();
  if(form.dataset.shamForm==='profile'){f.name=String(d.get('name')||'').trim().slice(0,55);f.phone=String(d.get('phone')||'').trim().slice(0,24);}
  if(form.dataset.shamForm==='address'&&f.addresses.length<20){const name=String(d.get('name')||'').trim().slice(0,32),value=String(d.get('value')||'').trim().slice(0,140);if(name&&value)f.addresses.push({name,value});}
  put(f);render?.();
 });
 return {render:shell,afterRender:()=>{},review,inlineLine,clearInline};
}
