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
function setup(){
 const mesh=document.createElement('div');mesh.className='sham-mesh';mesh.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)mesh.append(document.createElement('i'));document.body.prepend(mesh);
 let app=document.getElementById('app');
 if(app){
  let loaded=false;
  const observer=new MutationObserver(()=>{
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
 const forms=['display','finance','promo'].map(id=>document.getElementById(id));
 if(forms.every(Boolean)&&document.documentElement.hasAttribute('data-motion-admin')){
  const tabbar=document.createElement('div');tabbar.className='motion-admin-tabs';tabbar.setAttribute('role','group');tabbar.setAttribute('aria-label','أقسام الإدارة');
  const labels=['حالة الفروع','الأصناف والأسعار','العروض'];
  const select=i=>{forms.forEach((f,j)=>{f.hidden=i!==j;tabbar.children[j].setAttribute('aria-pressed',String(i===j));});enter(forms[i]);};
  forms.forEach((f,i)=>{const b=document.createElement('button');b.type='button';b.textContent=labels[i];b.setAttribute('aria-controls',f.id);b.addEventListener('click',()=>select(i));tabbar.append(b);});
  forms[0].parentNode.before(tabbar);select(0);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
