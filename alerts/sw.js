self.addEventListener('push', event=>{
  const data=event.data?.json()||{};
  const messages={booking:'عندك تحديث في الحجوزات',chat:'وصلتك رسالة جديدة',support:'وصلك رد من الدعم',account:'تم تحديث حالة حسابك',apartment:'تم تحديث حالة عقارك'};
  event.waitUntil(self.registration.showNotification('مكانك',{body:messages[data.kind]||'عندك تحديث جديد',tag:data.id,icon:'/logo.png',dir:'rtl',lang:'ar'}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(clients.openWindow('/alerts/'));
});
