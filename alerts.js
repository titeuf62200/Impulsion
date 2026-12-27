// Display-only service worker. No network interception or storage.
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const tab=tabs.find(t=>t.url.startsWith(self.registration.scope));
    return tab?tab.focus():self.clients.openWindow(self.registration.scope);
  })());
});
