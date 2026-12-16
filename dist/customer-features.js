const e=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const statuses={new:'استلم المطعم طلبك',accepted:'طلبك قيد التحضير',ready:'طلبك جاهز',assigned:'طلبك بالطريق',done:'تم تسليم طلبك',canceled:'أُلغي طلبك'};
const glyph={bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',gift:'<path d="M4 10h16v11H4zM3 6h18v4H3zm9 0v15M12 6C5 6 6 0 9 2c1 1 3 4 3 4zm0 0c7 0 6-6 3-4-1 1-3 4-3 4z"/>'};
const ic=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyph[k]+'</svg>';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export function initCustomer({net,base,pop}){
 const prefix='sham-customer-features-v1:'+location.pathname.replace(/index\.html$/,'')+':';
 const prefs={sound:false,muharram:false,...read(prefix+'prefs',{})};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const mast=document.querySelector('.mast .bar');
 const controls=document.createElement('div');controls.className='sham-cf-actions';
 controls.innerHTML='<button type="button" class="sham-cf-icon" data-cf="offers" aria-label="العروض">'+ic('gift')+'</button><button type="button" class="sham-cf-icon" data-cf="inbox" aria-label="الإشعارات">'+ic('bell')+'<span class="sham-cf-dot" hidden></span></button>';
 mast?.append(controls);
 document.body.classList.add('sham-cf');
 let account=null, branchId='', orders=[], notices=[], seen=[], offers=[], lastRequest=0, inflight=null, reload=false, error=false, audio, generation=0, intent=0, splash;
 function state(){document.body.classList.toggle('sham-cf-muharram',prefs.muharram);write(prefix+'prefs',prefs)}
 state();
 function sound(fire=false, force=false){
  if(!prefs.sound&&!force)return;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   audio ||=new Audio();const a=audio;
   if(a.state==='suspended')void a.resume().catch(()=>{});
   const t=a.currentTime,g=a.createGain();g.connect(a.destination);g.gain.setValueAtTime(.0001,t);
   g.gain.exponentialRampToValueAtTime(fire?.065:.025,t+.024);g.gain.exponentialRampToValueAtTime(.0001,t+(fire?.53:.095));
   if(fire){
    const len=Math.floor(a.sampleRate*.55),b=a.createBuffer(1,len,a.sampleRate),x=b.getChannelData(0);
    for(let i=0;i<len;i++){const n=Math.random()*2-1;x[i]=n*(.14+(Math.random()<.014?.6:0))}
    const s=a.createBufferSource(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=2700;s.buffer=b;s.connect(f);f.connect(g);s.start(t);
   }else{const s=a.createOscillator();s.type='sine';s.frequency.setValueAtTime(675,t);s.frequency.exponentialRampToValueAtTime(510,t+.095);s.connect(g);s.start(t);s.stop(t+.098)}
  }catch{}
 }
 function openSplash(){
  try{if(sessionStorage.getItem(prefix+'intro'))return;sessionStorage.setItem(prefix+'intro','1')}catch{}
  splash=document.createElement('dialog');splash.className='sham-cf-intro';splash.setAttribute('aria-labelledby','sham-cf-intro-label');
  const logo=new URL(base+'media/brand.jpg',document.baseURI);
  splash.innerHTML='<div class="sham-cf-embers" aria-hidden="true"></div><img src="'+e(logo.href)+'" alt=""><h1 id="sham-cf-intro-label">مأكولات الشام</h1><p>من قلب الشام، لصحنك</p><div class="sham-cf-intro-buttons"><button type="button" data-cf="fire" aria-label="شغّل صوت الجمر">صوت الجمر</button><button type="button" data-cf="skip">تخطّي</button></div>';
  document.body.append(splash);if(splash.showModal)splash.showModal();else splash.setAttribute('open','');
  splash.addEventListener('close',closeSplash,{once:true});setTimeout(closeSplash,3000)
 }
 function closeSplash(){if(!splash)return;const x=splash;splash=null;if(x.open&&x.close)x.close();x.remove()}
 openSplash();

 function activeOffers(){return offers.filter(x=>!x.branch||!branchId||String(x.branch)===branchId)}
 function storeNotices(){if(account)write(prefix+'status:'+account,notices.slice(0,100))}
 function rows(){
  const allowed=new Set(orders.map(o=>String(o.id)));
  return [...notices.filter(x=>allowed.has(x.order)),...activeOffers().map(x=>({id:'offer:'+x.id,title:x.title,body:x.body,at:x.created_at}))].sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
 }
 function badge(){const n=rows().filter(x=>!seen.includes(x.id)).length;const btn=controls.querySelector('[data-cf=inbox]');btn.querySelector('.sham-cf-dot').hidden=n===0;btn.setAttribute('aria-label',n?'الإشعارات: '+n+' غير مقروءة':'الإشعارات');btn.classList.toggle('sham-cf-unread',n>0)}
 async function loadOffers(){
  if(!account||!net.cloudEnabled())return;
  if(inflight)return inflight;
  if(!reload&&Date.now()-lastRequest<20000)return;
  const g=generation;reload=false;lastRequest=Date.now();
  inflight=(async()=>{
   try{const x=await net.query('sham_promotions?select=id,branch,audience,title,body,created_at&order=created_at.desc&limit=70',!!net.who());if(g!==generation)return;offers=Array.isArray(x)?x:[];error=false}
   catch{if(g===generation)error=true}
   finally{if(g===generation){inflight=null;badge()}}
  })();
  return inflight;
 }
 function update(value,branch){
  const key=String(net.who()||'');
  if(key!==account){generation++;intent++;account=key;lastRequest=0;inflight=null;error=false;offers=[];notices=key?read(prefix+'status:'+key,[]):[];seen=key?read(prefix+'seen:'+key,[]):[];reload=true}
  if(!Array.isArray(notices))notices=[];if(!Array.isArray(seen))seen=[];
  branchId=String(branch?.id??branch??'');orders=account&&Array.isArray(value)?value.filter(o=>String(o.profile??o.customer_id??account)===account):[];
  let changed=false;
  for(const o of orders){
   const order=String(o.id);if(!statuses[o.status])continue;
   const event='order:'+order+':'+o.status;
   if(notices.some(x=>x.id===event))continue;
   notices.unshift({id:event,order,title:statuses[o.status],body:'الطلب #'+order,at:o.updated_at||new Date().toISOString()});changed=true
  }
  if(changed)storeNotices();badge();void loadOffers()
 }
 function listing(list,empty){
  return list.length?'<div class="sham-cf-list">'+list.map(x=>'<article><b>'+e(x.title)+'</b><p>'+e(x.body)+'</p></article>').join('')+'</div>':'<p class="dim">'+e(empty)+'</p>';
 }
 function heading(t){return '<h2 id="modal-heading">'+t+'</h2>'}
 function settings(){
  pop(heading('تفضيلات العرض')+'<div class="sham-cf-settings"><button type="button" class="sec" data-cf="sound" aria-pressed="'+prefs.sound+'">أصوات الواجهة: '+(prefs.sound?'مفعّلة':'صامتة')+'</button><button type="button" class="sec" data-cf="theme" aria-pressed="'+prefs.muharram+'">مظهر محرّم الهادئ: '+(prefs.muharram?'مفعّل':'مطفي')+'</button></div>');
 }
 async function invite(){
  const g=generation,t=++intent;
  if(!account||!net.cloudEnabled()){pop(heading('ادعُ صديق')+'<p>سجّل الدخول حتى يظهر رمز دعوتك الثابت.</p><button type="button" data-act="cloud-login">تسجيل الدخول</button>');return}
  pop(heading('ادعُ صديق')+'<p data-cf-loading role="status">عم نحضّر رابط الدعوة…</p>');
  try{
   const code=await net.rpc('sham_referral_code',{});if(g!==generation||t!==intent||!document.querySelector('dialog[open] [data-cf-loading]'))return;
   if(typeof code!=='string'||!code.trim())throw Error('Missing referral');
   const url=new URL(base,location.href);url.searchParams.set('ref',code);
   pop(heading('ادعُ صديق')+'<p>هاد رمز دعوتك الثابت: <b dir="ltr">'+e(code)+'</b></p><label class="field">رابط الدعوة<input class="ctrl" readonly value="'+e(url.href)+'"></label><button type="button" data-act="copy" data-id="'+e(url.href)+'">انسخ رابط الدعوة</button>');
  }catch{if(g===generation&&t===intent&&document.querySelector('dialog[open] [data-cf-loading]'))pop(heading('ادعُ صديق')+'<p>تعذّر تحميل الرمز. جرّب مرة تانية.</p>')}
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('button');
  if(!ev.isTrusted||!b||b.disabled)return;
  const k=b.dataset.cf;if(k==='fire'){sound(true,true);return}if(k==='skip'){closeSplash();return}
  if(k!=='sound')sound();
  if(!k)return;
  if(k==='inbox'){
   intent++;const data=rows();seen=[...new Set([...data.map(x=>x.id),...seen])].slice(0,220);if(account)write(prefix+'seen:'+account,seen);badge();
   pop(heading('الإشعارات')+listing(data,account?'ما في إشعارات جديدة.':'سجّل الدخول لمتابعة إشعارات طلباتك.')+'<p class="dim">بتظهر التحديثات هون لما الموقع يكون مفتوح.</p><button type="button" class="sec" data-cf="settings">تفضيلات العرض والصوت</button>');
  }else if(k==='offers'){
   const t=++intent,g=generation;
   const show=()=>pop(heading('العروض')+listing(activeOffers(),account?(error?'تعذّر تحميل العروض. جرّب مرة تانية.':'ما في عروض متاحة هلّق.'): 'سجّل الدخول لتشوف العروض المتاحة إلك.'));
   show();void loadOffers().then(()=>{if(g===generation&&t===intent&&document.querySelector('dialog[open] #modal-heading')?.textContent==='العروض')show()});
  }else if(k==='settings'){intent++;settings()}
  else if(k==='sound'||k==='theme'){
   if(k==='sound'){prefs.sound=!prefs.sound;if(prefs.sound)sound()}else prefs.muharram=!prefs.muharram;
   state();settings();document.querySelector('dialog [data-cf='+k+']')?.focus()
  }
 },true);
 return {update,invite,settings};
}
