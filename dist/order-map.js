export function normalizePin(lat,lon){if(lat===null||lat===undefined||lat===''||lon===null||lon===undefined||lon==='')return null;const a=Number(lat),b=Number(lon);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180?{lat:+a.toFixed(5),lon:+b.toFixed(5)}:null}
export function lookupMap(directions,pin,address){const chosen=pin&&normalizePin(pin.lat,pin.lon);const q=chosen?chosen.lat+','+chosen.lon:String(address||'').trim();if(!q)return null;
 const driving=Boolean(directions&&chosen),u=new URL(driving?'https://www.google.com/maps/dir/':'https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set(driving?'destination':'query',q);if(driving)u.searchParams.set('travelmode','driving');return {href:u.href,confirmed:driving};}
export function mapMarkup(pin){
 return '<details class="checkout-map"><summary>الخريطة · اختر دبوس التوصيل</summary><div id="order-pin-map" aria-label="خريطة اختيار موقع التوصيل"></div>'+
 '<div class="row gap"><button type="button" class="sec" data-act="pin-gps">حدّد موقعي</button><button type="button" data-act="pin-confirm">ثبّت الدبوس</button><button type="button" class="sec" data-act="pin-clear">امسح الدبوس</button></div>'+
 '<label class="field">إحداثيات من خريطة أخرى (اختياري)<input class="ctrl" id="order-pin-text" dir="ltr" placeholder="33.51380, 36.27650" value="'+(pin?pin.lat+', '+pin.lon:'')+'"></label><p class="dim" id="order-pin-status" role="status">'+(pin?'الدبوس مثبّت على الطلب.':'الموقع غير مثبّت. العنوان المكتوب بيكفي.')+'</p></details>';
}
export function makeOrderMap(base){
 let m,mark,staged,root,loading;
 function report(t){const n=document.querySelector('#order-pin-status');if(n)n.textContent=t}
 const ensure=()=>window.L?Promise.resolve():loading??(loading=new Promise((res,rej)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href=base+'vendor/leaflet.css';document.head.append(css);
  const script=document.createElement('script');script.src=base+'vendor/leaflet.js';script.onload=res;script.onerror=rej;document.head.append(script);
 }));
 function set(p,zoom){staged=p;const field=root?.querySelector('#order-pin-text');if(field)field.value=p.lat+', '+p.lon;if(m&&mark)mark.setLatLng([p.lat,p.lon]);else if(m){
   const marker=window.L.divIcon({className:'sham-pin-marker',html:'<span></span>',iconSize:[25,25],iconAnchor:[12,22]});
   mark=window.L.marker([p.lat,p.lon],{draggable:true,icon:marker}).addTo(m);mark.on('dragend',()=>{const x=mark.getLatLng();set(normalizePin(x.lat,x.lng));report('اضغط ثبّت الدبوس لحفظ الموقع.')});
  }if(zoom&&m)m.setView([p.lat,p.lon],16);report('اضغط ثبّت الدبوس لحفظ الموقع.');
 }
 function bind(el,pin){m?.remove();m=null;mark=null;root=el;staged=pin;if(!el)return;
  el.addEventListener('toggle',async()=>{if(!el.open||m)return;try{await ensure();if(root!==el||!el.isConnected||!el.open)return;
   m=window.L.map(el.querySelector('#order-pin-map'),{scrollWheelZoom:false}).setView([pin?.lat??33.5138,pin?.lon??36.2765],13);
   window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19}).addTo(m);
   m.on('click',ev=>{const p=normalizePin(ev.latlng.lat,ev.latlng.lng);if(p)set(p)});
   if(pin){set(pin);report('الدبوس مثبّت على الطلب.')}
  }catch{report('الخريطة ما فتحت. فيك تستخدم العنوان أو تلصق الإحداثيات.')}}
 );
 }
 function gps(){if(!navigator.geolocation){report('تحديد الموقع غير متاح.');return}const captured=root;report('عم ننتظر إذن الموقع…');navigator.geolocation.getCurrentPosition(v=>{if(captured===root&&root?.isConnected){const p=normalizePin(v.coords.latitude,v.coords.longitude);if(p)set(p,true)}},()=>{if(captured===root)report('الموقع غير متاح. استخدم العنوان أو اختار الدبوس يدوياً.')},{timeout:8000});}
 function confirm(){const t=(root?.querySelector('#order-pin-text')?.value||'').trim(),parts=t.split(/[,،]/);const p=parts.length===2?normalizePin(parts[0].trim(),parts[1].trim()):null;if(!p){report('اختار نقطة أو اكتب إحداثيات صحيحة.');return null;}set(p);report('تم تثبيت الدبوس على الطلب.');return p}
 function clear(){staged=null;if(mark){mark.remove();mark=null}if(root?.querySelector('#order-pin-text'))root.querySelector('#order-pin-text').value='';report('الموقع غير مثبّت. العنوان المكتوب بيكفي.');}
 return {bind,gps,confirm,clear}
}
