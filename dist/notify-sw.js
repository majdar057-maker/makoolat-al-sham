self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const fallback=self.registration.scope;
 let target;
 try{const u=new URL(event.notification.data?.url||fallback);target=u.href.startsWith(fallback)?u.href:fallback}catch{target=fallback}
 event.waitUntil((async()=>{const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});const active=tabs.find(t=>t.url===target);if(active)await active.focus();else await self.clients.openWindow(target)})());
});
