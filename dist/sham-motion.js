/* Presentation only; never reads or modifies orders, login, or database. */
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let recent=0;
function enter(el,kind='page',delay=0){
 if(!el||reduced.matches||!el.animate)return;
 const from=kind==='card'?{opacity:.68,transform:'perspective(900px) translateY(11px) rotateX(-3deg)'}:{opacity:.60,transform:'perspective(1200px) translateY(13px) rotateY(-5deg) scale(.987)'};
 el.animate([from,{opacity:1,transform:'none'}],{duration:kind==='card'?350:420,delay,easing:'cubic-bezier(.22,.85,.25,1)'});
}
function cards(root){
 if(!root)return;
 [...root.querySelectorAll('.sc-item,.sc-branch-card,.staff-original .order,.staff-panel')].filter(el=>el.getBoundingClientRect().top<innerHeight+120).slice(0,8).forEach((el,i)=>enter(el,'card',i*32));
}
// Keep each phrase stable through order-polling renders. Only decorative text changes.
const phraseSets={
 customer:['شو عبالك تاكل اليوم؟','الطعم الأصيل','لذّة الطعم الشامي','من قلب الشام لصحنك'],
 sales:['كل طلب إله حكاية','من المطبخ للزبون','خدمة بتنظّم يومك','كل التفاصيل بمكان واحد'],
 delivery:['من باب لباب','كل طلب بوقته','طريقك واضح','خدمة بتوصل للكل'],
 ops:['كل الفروع بنظرة واحدة','الطعم الأصيل بكل فرع','إدارة أوضح، خدمة أفضل','كل التفاصيل بإيدك']
};
let phraseIndex=0;
function dynamicRole(){return document.documentElement.hasAttribute('data-motion-admin')?'ops':document.body.dataset.role}
function phraseNow(){const values=phraseSets[dynamicRole()];return values?.[phraseIndex%values.length]||''}
function decorateDynamic(){
 const role=dynamicRole(),word=phraseNow();if(!word)return;
 const app=document.getElementById('app');
 let target;
 if(role==='customer'){
  const home=app?.querySelector('.sc[data-sham-view=home]');if(!home)return;
  const heading=home.querySelector('.sc-banner-copy h1');
  if(heading){if(!heading.hasAttribute('data-sham-phrase')){heading.dataset.shamPhrase='';heading.textContent=word;}return;}
  const menu=home.querySelector('.sc-menu');if(!menu)return;
  if(!home.querySelector('.sham-dynamic-ribbon'))menu.before(makeRibbon('مأكولات الشام',word));
  return;
 }
 const hero=role==='ops'?document.querySelector('main>header'):app?.querySelector('.dash-hero');
 if(hero){
  if(hero.querySelector('[data-sham-phrase]'))return;
  target=document.createElement('p');target.className='sham-dynamic-subtitle';target.dataset.shamPhrase='';target.textContent=word;hero.append(target);return;
 }
 const shell=app?.querySelector('.staff-shell');
 if(shell&&!shell.querySelector('.sham-dynamic-ribbon'))shell.prepend(makeRibbon('مأكولات الشام',word));
}
function makeRibbon(label,word){
 const ribbon=document.createElement('div');ribbon.className='sham-dynamic-ribbon';
 const dot=document.createElement('i');dot.className='motion-dot';dot.setAttribute('aria-hidden','true');
 const copy=document.createElement('div');copy.className='motion-copy';
 const kicker=document.createElement('span');kicker.className='motion-kicker';kicker.textContent=label;
 const phrase=document.createElement('strong');phrase.dataset.shamPhrase='';phrase.textContent=word;
 copy.append(kicker,phrase);ribbon.append(dot,copy);return ribbon;
}
function advancePhrase(){
 if(reduced.matches||document.hidden)return;
 phraseIndex++;
 document.querySelectorAll('[data-sham-phrase]').forEach(el=>{
  el.textContent=phraseNow();
  el.animate?.([{opacity:0,transform:'translateY(7px) rotateX(-15deg)'},{opacity:1,transform:'none'}],{duration:500,easing:'cubic-bezier(.22,.85,.25,1)'});
 });
}
function setup(){
 const mesh=document.createElement('div');mesh.className='sham-mesh';mesh.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)mesh.append(document.createElement('i'));document.body.prepend(mesh);
 let app=document.getElementById('app');
 if(app){
  let loaded=false;
  const observer=new MutationObserver(()=>{
   decorateDynamic();
   if(!loaded&&app.querySelector('.sc,.staff-shell,.dash-hero')){
    loaded=true;requestAnimationFrame(()=>{enter(app);cards(app);});
   }else if(recent&&performance.now()-recent<650){
    recent=0;requestAnimationFrame(()=>{enter(app);cards(app);});
   }
  });
  observer.observe(app,{childList:true});
  if(app.querySelector('.sc,.staff-shell,.dash-hero')){loaded=true;enter(app);cards(app);}
  document.addEventListener('click',e=>{
   const button=e.target.closest('button');
   if(!button||button.disabled||reduced.matches)return;
   if(button.matches('[data-act=nav],[data-act=branch],[data-act=staff-admin-tab]'))recent=performance.now();
   if(button.matches('.sc-add,.sc-plus,[data-sham=fav]'))button.animate([{transform:'scale(.94)'},{transform:'scale(1.07)'},{transform:'none'}],{duration:270,easing:'ease-out'});
  },true);
 }
 decorateDynamic();
 if(phraseSets[dynamicRole()])setInterval(advancePhrase,3500);
 const forms=['display','finance','promo','permissions'].map(id=>document.getElementById(id));
 if(forms.every(Boolean)&&document.documentElement.hasAttribute('data-motion-admin')){
  const tabbar=document.createElement('div');tabbar.className='motion-admin-tabs';tabbar.setAttribute('role','group');tabbar.setAttribute('aria-label','أقسام الإدارة');
  const labels=['الفروع','الأصناف والأسعار','العروض','الصلاحيات'];
  const strokes=['<path d="M3 9 5 4h14l2 5v3h-18zM5 12v8h14v-8M10 20v-6h4v6"/>','<path d="M4 5h16v15H4zM4 10h16M9 10v10M15 10v10"/>','<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8" cy="8" r="1.5"/>','<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6zM9 12l2 2 4-4"/>'];
  const theme=document.getElementById('suite-admin-theme');
  if(theme){
    const key='sham-display-theme-v1';
    const set=value=>{document.documentElement.dataset.shamTheme=value;theme.textContent=value==='dark'?'☀ نهاري':'☾ ليلي';theme.setAttribute('aria-label',value==='dark'?'انتقل للوضع النهاري':'انتقل للوضع الليلي');try{localStorage.setItem(key,value)}catch{}};
    let saved='light';try{saved=localStorage.getItem(key)==='dark'?'dark':'light'}catch{};set(saved);
    theme.addEventListener('click',()=>set(document.documentElement.dataset.shamTheme==='dark'?'light':'dark'));
  }
  const select=i=>{forms.forEach((f,j)=>{f.hidden=i!==j;tabbar.children[j].setAttribute('aria-pressed',String(i===j));});enter(forms[i]);};
  forms.forEach((f,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+strokes[i]+'</svg><span>'+labels[i]+'</span>';b.setAttribute('aria-controls',f.id);b.addEventListener('click',()=>{select(i);f.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});});tabbar.append(b);});
  forms[0].parentNode.before(tabbar);select(0);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
