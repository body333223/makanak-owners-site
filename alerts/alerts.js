const api='https://ovpdlufldilameaoponb.supabase.co/functions/v1/makanak/web-push/';
const $=id=>document.getElementById(id);
const enable=$('enable'), stopButton=$('stop'), message=$('status');
let registration,key;
async function init(){
  if(!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)){
    message.textContent='افتح الأيقونة من الشاشة الرئيسية على iOS 16.4 أو أحدث، أو استخدم متصفح بيدعم الإشعارات.';
    return;
  }
  if(navigator.standalone || matchMedia('(display-mode: standalone)').matches)$('how').hidden=true;
  await navigator.serviceWorker.register('./sw.js');
  registration=await navigator.serviceWorker.ready;
  const {publicKey}=await (await fetch(api+'key')).json();
  key=Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const current=await registration.pushManager.getSubscription();
  if(current){
    stopButton.hidden=false;
    message.textContent='الجهاز مشترك في المتصفح. لو محتاج رمز جديد، أوقف الاشتراك هنا وفعّله تاني.';
    return;
  }
  enable.disabled=false;
}
enable.onclick=async()=>{
  enable.disabled=true;
  try{
    if(await Notification.requestPermission()!=='granted'){
      message.textContent='السماح بالإشعارات مطلوب من إعدادات الجهاز.';return;
    }
    const sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    stopButton.hidden=false;
    const response=await fetch(api+'prepare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub)});
    if(!response.ok)throw Error();
    const {code}=await response.json();
    $('code').textContent=code;
    message.textContent='رمز ربط الجهاز';
    setTimeout(()=>{$('code').textContent='';message.textContent='انتهت مهلة الرمز. لو لسه ماربطتش حسابك، أوقف الاشتراك وفعّله تاني.'},300000);
  }catch{message.textContent='تعذّر إنشاء الرمز. أوقف الاشتراك لو ظهر الزر وحاول تاني.';enable.disabled=false;}
};
stopButton.onclick=async()=>{
  try{await (await registration.pushManager.getSubscription())?.unsubscribe();location.reload();}
  catch{message.textContent='تعذّر الإيقاف. راجع إذن الإشعارات في إعدادات الجهاز.'}
};
init().catch(()=>message.textContent='تعذّر الاتصال. افتح الصفحة من جديد.');
