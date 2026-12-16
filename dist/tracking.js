// Showcase only. Caller invokes update(scopedOrders) after every UI render.
export function initTracking({net,role,base='./'}){
 let recent=[], active=null, stopping=false, viewingUser='', reading=false;
 const last=new Map();
 const uid=()=>String(net.who?.()||'');
 const number=o=>Number(o.id);
 const assigned=o=>o.status==='assigned'&&o.type==='delivery'&&Number.isSafeInteger(number(o))&&number(o)>0;
 const value=(o,...keys)=>String(keys.map(k=>o[k]).find(x=>x!=null&&x!=='')||'');
 const owned=o=>assigned(o)&&uid()&&uid()===(role==='delivery'?value(o,'assignedDriver','driver_id','driver'):value(o,'profile','customer_id','customer'));
 const cards=o=>role==='delivery'?Array.from(document.querySelectorAll('button[data-act="advance"][data-next="done"]')).filter(b=>b.dataset.id===String(o.id)).map(b=>b.closest('article')).filter(Boolean):[document.getElementById('tracking-'+o.id)].filter(Boolean);
 function stop(){
  const item=active;
  if(!item)return;
  active=null;stopping=true;
  if(item.timer!=null)clearInterval(item.timer);
  if(item.watch!=null)navigator.geolocation?.clearWatch(item.watch);
  paint();
  // Ensure an outstanding ping cannot repopulate the server row after stop.
  return Promise.resolve(item.pending).catch(()=>{}).then(async()=>{
   if(uid()===item.user){try{await net.rpc('sham_driver_stop',{p_order:item.id});}catch{}}
  }).finally(()=>{stopping=false;paint();});
 }
 function start(o){
  if(active||stopping||!owned(o)||!cards(o).length||document.hidden||(!net.showcaseMode&&!navigator.geolocation))return;
  const item={id:number(o),user:uid(),watch:null,timer:null,at:0,pending:null};active=item;
  if(net.showcaseMode){
   let step=0;
   const tick=()=>{if(active!==item||document.hidden||uid()!==item.user){if(active===item)stop();return;}
    if(item.pending)return;
    const n=(step++%9);
    item.pending=net.rpc('sham_driver_ping',{p_order:item.id,p_lat:33.515+n*.00012,p_lon:36.294+n*.00016}).catch(()=>{if(active===item){message='تعذّر تحديث موقع العرض.';stop();}}).finally(()=>{item.pending=null;});
   };
   tick();item.timer=setInterval(tick,10000);paint();return;
  }
  try{
   item.watch=navigator.geolocation.watchPosition(pos=>{
    if(active!==item||uid()!==item.user||document.hidden||!recent.some(x=>owned(x)&&number(x)===item.id)){if(active===item)stop();return;}
    const lat=pos.coords.latitude,lon=pos.coords.longitude;
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||item.pending||Date.now()-item.at<10000)return;
    item.at=Date.now();
    item.pending=net.rpc('sham_driver_ping',{p_order:item.id,p_lat:lat,p_lon:lon}).catch(()=>{if(active===item){message='تعذّر تحديث الموقع؛ توقفت المشاركة.';stop();}}).finally(()=>{item.pending=null;});
   },()=>{if(active===item){message='الموقع غير متاح أو لم تمنح الإذن.';stop();}},{enableHighAccuracy:false,maximumAge:5000,timeout:15000});
  }catch{message='الموقع غير متاح.';stop();}
  paint();
 }
 let message='';
 const fresh=x=>x&&Number.isFinite(Number(x.lat))&&Number.isFinite(Number(x.lon))&&Math.abs(Number(x.lat))<=90&&Math.abs(Number(x.lon))<=180&&Date.now()-Date.parse(x.updated_at)>=-5000&&Date.now()-Date.parse(x.updated_at)<90000;
 const maps=new Map();let loading;
 function leaflet(){return window.L?Promise.resolve(window.L):loading??(loading=new Promise((yes,no)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href=base+'vendor/leaflet.css';document.head.append(css);
  const script=document.createElement('script');script.src=base+'vendor/leaflet.js';
  script.onload=()=>window.L?yes(window.L):no(Error('map'));script.onerror=no;document.head.append(script);
 }));}
 function mapFor(node,p){
  const pos=[Number(p.lat),Number(p.lon)],old=maps.get(node);
  if(old){old.pin.setLatLng(pos);old.map.panTo(pos,{animate:false});return;}
  if(node.dataset.waiting)return;
  node.dataset.waiting='1';
  leaflet().then(L=>{
   if(!node.isConnected)return;
   const map=L.map(node,{zoomControl:false,scrollWheelZoom:false,dragging:false,doubleClickZoom:false,touchZoom:false,boxZoom:false,keyboard:false}).setView(pos,14);
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap',maxZoom:19}).addTo(map);
   const pin=L.circleMarker(pos,{radius:9,color:'#fff',weight:3,fillColor:'#b71f20',fillOpacity:1}).addTo(map);
   maps.set(node,{map,pin});
  }).catch(()=>{node.hidden=true;});
 }
 function paint(){
  for(const [el,data] of maps)if(!el.isConnected){data.map.remove();maps.delete(el);}
  if(role==='customer'){
   for(const node of document.querySelectorAll('[data-sham-live-tracking]')){
    const current=recent.find(o=>String(number(o))===node.dataset.order&&owned(o));
    if(!current){node.remove();}
   }
  }else for(const old of document.querySelectorAll('[data-sham-live-tracking]'))old.remove();
  for(const o of recent.filter(owned))for(const card of cards(o)){
   const existing=role==='customer'?card.querySelector('[data-sham-live-tracking]'):null;
   const box=existing||document.createElement('section');box.dataset.shamLiveTracking='';box.dataset.order=String(number(o));box.className='box';box.setAttribute('aria-label','موقع التوصيل');
   const p=existing?.querySelector('p')||document.createElement('p');p.className='dim';p.setAttribute('role','status');
   if(role==='delivery'){
    const sharing=active?.id===number(o);
    p.textContent=net.showcaseMode?(sharing?'موقع تدريبي متحرّك لهذا الطلب. لا تتم مشاركة موقعك الحقيقي.':message||'جرّب مشاركة موقع تدريبي. لا يُستخدم موقع هاتفك.'):(sharing?'مشاركة الموقع مفعّلة لهذا الطلب فقط.':message||'مشاركة موقعك اختيارية وتقتصر على صاحب هذا الطلب.');
    const b=document.createElement('button');b.type='button';b.className='sec';b.disabled=!sharing&&(Boolean(active)||stopping||(!net.showcaseMode&&!navigator.geolocation));
    b.textContent=net.showcaseMode?(sharing?'أوقف الموقع التدريبي':'شغّل الموقع التدريبي'):(sharing?'أوقف مشاركة موقعي':'شارك موقعي مع صاحب الطلب');
    b.onclick=()=>{message='';if(sharing)stop();else start(o);};box.append(p,b);
   }else{
    const x=last.get(number(o));
    p.textContent=fresh(x)?(net.showcaseMode?'آخر موقع تدريبي: ':'آخر موقع شاركه السائق: ')+Number(x.lat).toFixed(4)+'، '+Number(x.lon).toFixed(4)+' · '+new Date(x.updated_at).toLocaleTimeString('ar-SY',{hour:'2-digit',minute:'2-digit'}):'السائق ما شارك موقعاً حديثاً بعد.';
    if(!p.parentElement)box.append(p);
    let node=box.querySelector('.sham-driver-map');
    if(fresh(x)){
     if(!node){node=document.createElement('div');node.className='sham-driver-map';node.setAttribute('aria-label','خريطة آخر موقع شاركه السائق');box.append(node);}
     if(!box.parentElement)card.append(box);
     mapFor(node,x);
    }else if(node){const old=maps.get(node);old?.map.remove();maps.delete(node);node.remove();}
   }
   if(!box.parentElement)card.append(box);
  }
 }
 async function poll(){
  if(role!=='customer'||document.hidden||!uid()||reading)return;
  reading=true;const u=uid();
  try{
   const relevant=recent.filter(o=>owned(o)&&cards(o).length).slice(0,8);
   await Promise.all(relevant.map(async o=>{
    const id=number(o);
    try{
     const result=await net.rpc('sham_driver_last',{p_order:id});const point=Array.isArray(result)?result[0]:result;
     if(uid()===u&&recent.some(x=>number(x)===id&&owned(x))&&!document.hidden){if(fresh(point))last.set(id,point);else last.delete(id);}
    }catch{if(uid()===u)last.delete(id);}
   }));
   if(uid()===u)paint();
  }finally{reading=false;}
 }
 function update(orders){
  const u=uid();
  if(viewingUser!==u){viewingUser=u;last.clear();message='';if(active)stop();}
  recent=Array.isArray(orders)?orders:[];
  if(active&&!recent.some(o=>owned(o)&&number(o)===active.id&&cards(o).length))stop();
  for(const id of last.keys())if(!recent.some(o=>number(o)===id&&owned(o)))last.delete(id);
  paint();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();last.clear();paint();}else void poll();});
 window.addEventListener('pagehide',stop);
 window.addEventListener('sham-native-paused',stop);
 if(role==='customer')setInterval(()=>{paint();void poll();},10000);
 return {update,stop};
}
