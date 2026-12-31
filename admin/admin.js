"use strict";
const devBase="https://ovpdlufldilameaoponb.supabase.co/functions/v1/makanak";
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico=name=>`<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const num=value=>new Intl.NumberFormat('ar-EG',{maximumFractionDigits:0}).format(Number(value)||0);
const money=value=>num(value)+' ج.م';
const listingPrice=a=>a.housingCategory==='students'?money(a.availableRentTypes?.includes('ترم')?a.semesterPrice:a.academicYearPrice)+' / '+(a.listingType==='bed'?'سرير / ':'')+(a.availableRentTypes?.includes('ترم')?'ترم':'سنة دراسية'):money(a.monthlyPrice)+' / شهر';
const date=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'});};
const time=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'':d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});};
const safeImage=url=>{if(typeof url!=='string'||!url.trim())return '';if(url.startsWith('blob:'))return esc(url);try{const uri=new URL(url,location.origin);if(/^https?:$/.test(uri.protocol)){if(uri.origin==='https://ovpdlufldilameaoponb.supabase.co'&&uri.pathname.startsWith('/storage/v1/object/public/makanak-media/')&&!uri.username&&!uri.password)return esc(uri.href);if(uri.origin===location.origin)return esc(uri.href);if(uri.host===location.host){uri.protocol=location.protocol;return esc(uri.href);}}return '';}catch{return '';}};
const apartmentVideo=url=>{const safe=safeImage(url);if(!safe)return '';try{const uri=new URL(url,location.origin);return /^\/uploads\/[a-f0-9]{32}\.mp4$/.test(uri.pathname)&&!uri.search&&!uri.hash?`<section class="apartment-video"><h3>فيديو جولة العقار</h3><video controls preload="metadata" playsinline src="${safe}" aria-label="فيديو جولة العقار">المتصفح لا يدعم عرض الفيديو.</video><p><a href="${safe}" target="_blank" rel="noopener">فتح الفيديو</a></p></section>`:'';}catch{return '';}};
const badge=(text,type='neutral')=>`<span class="badge ${type}">${esc(text)}</span>`;
const btn=(text,action,id='',style='subtle',extra='')=>`<button class="button small ${style}" data-action="${action}" data-id="${esc(id)}" ${extra}>${text}</button>`;
const empty=(title='لا توجد نتائج',subtitle='جرّب تغيير البحث أو الفلتر.')=>`<div class="empty-state">${ico('empty')}<h3>${title}</h3><p>${subtitle}</p></div>`;
const person=(name,email='',photo='')=>`<div class="cell-person">${safeImage(photo)?`<img class="avatar" src="${safeImage(photo)}" alt="">`:`<span class="avatar">${esc((name||'م').trim().slice(0,1))}</span>`}<div><strong>${esc(name||'—')}</strong><small dir="auto">${esc(email)}</small></div></div>`;
const detail=(label,value)=>`<div class="detail-item"><small>${label}</small><strong>${esc(value??'—')}</strong></div>`;
const labels={dashboard:'نظرة عامة',apartments:'العقارات',bookings:'الحجوزات',users:'المستخدمون',identity:'مراجعة الهوية',support:'الدعم والمحادثات',banners:'واجهة التطبيق',requests:'الطلبات والبلاغات',tools:'الموقع والتقارير',agents:'فريق الدعم',settings:'الإعدادات'};
const descriptions={apartments:'تابع العقارات وراجع توثيقها وتمييزها.',bookings:'كل تفاصيل الحجوزات وحالتها في مكان واحد.',users:'تابع حسابات المستخدمين وطلبات اعتماد الملاك.',identity:'مراجعة مستندات الهوية واتخاذ قرار واضح.',support:'تابع التذاكر، رد على الاستفسارات، وساعد المستخدمين.',banners:'تحكم في صور الغلاف وشرائح الصفحة الرئيسية.',requests:'راجع البلاغات والطلبات الواردة وتابع حالتها.',agents:'الحسابات اللي لها صلاحية قراءة تذاكر الدعم والرد عليها.'};
const roles={tenant:'مستأجر',owner:'مالك',admin:'مدير',support:'دعم'};
const kycLabels={notSubmitted:'لم تُرسل مستندات',pending:'قيد المراجعة',verified:'معتمدة يدويًا',rejected:'مرفوضة'};
const ticketLabels={open:'مفتوحة',in_progress:'قيد المعالجة',resolved:'تم الحل',closed:'مغلقة'};
const requestLabels={pending:'جديد',contacted:'تم التواصل',scheduled:'مجدول',completed:'مكتمل',rejected:'مرفوض'};
const shiftLabels={morning:'صباحي',evening:'مسائي',night:'ليلي'};
const kindLabels={report:'بلاغ',concierge:'خدمة منزلية',financing:'اهتمام بالتمويل',accountDeletion:'حذف حساب'};
let adminToken=null,adminUser=null,currentTab='dashboard',sessionGeneration=0,loading=false;
let state={apartments:[],bookings:[],users:[],support:[],banners:[],requests:[],agents:[],stats:null};
let detailUrls=[],previewUrl=null,confirmResolve=null,detailGeneration=0;
const discoveryFields=['homeHeroImageUrl','studentHeroImageUrl'];
const discoveryTextFields=['searchPlaceholderAr','searchPlaceholderEn','homeLocationAr','homeLocationEn'];
const discoveryTextDefaults={searchPlaceholderAr:'ابحث عن منطقة أو جامعة',searchPlaceholderEn:'Search by area or university',homeLocationAr:'مكانك قريب منك',homeLocationEn:'Find your place nearby'};
const discoveryNodes={homeHeroImageUrl:{upload:'homeHeroUpload',preview:'homeHeroPreview',fallback:'homeHeroFallback'},studentHeroImageUrl:{upload:'studentHeroUpload',preview:'studentHeroPreview',fallback:'studentHeroFallback'}};
let discoverySettings={homeHeroImageUrl:'',studentHeroImageUrl:''},discoveryDraft={...discoverySettings},discoveryReady=false,discoveryBusy=false;
const discoveryPreviewUrls=new Map();
let alertIds=null,alertLoading=false;
let selectedTicketId=null,ticketLoadVersion=0,resetChallenge=null;const ticketDrafts=new Map();
function reviewCount(count){const node=$('apartmentCount');node.hidden=!count;node.textContent=num(count);}
function alertInfo(a){
 switch(a.type){
 case 'apartment_pending':return ['عقار بانتظار المراجعة','apartments','building'];
 case 'apartment':return ['تحديث عقار','apartments','building'];
 case 'support':return ['طلب دعم','support','message'];
 case 'dispute':return ['نزاع حجز','dashboard','shield'];
 case 'report':return ['بلاغ جديد','requests','shield'];
 case 'booking':return ['تحديث حجز','bookings','calendar'];
 default:return ['تحديث حساب','users','users'];
 }
}
function renderActivity(activity){
 $('activityList').innerHTML=activity.length?activity.map(a=>{
 const [title,tab,icon]=alertInfo(a);
 const stamp=a.createdAt||a.timestamp;
 const target=a.type==='apartment_pending'?'property':a.type==='support'?'ticket':'';
 const attr=a.type==='dispute'?'data-dispute="true"':target&&/^[a-f0-9-]{36}$/i.test(a.targetId)?'data-'+target+'="'+esc(a.targetId)+'"':'';
 return `<button class="activity-row" data-tab="${tab}" ${attr}><span class="activity-icon">${ico(icon)}</span><span class="activity-copy"><strong>${title}</strong><small>${a.type==='report'?'راجع التفاصيل داخل البلاغات':esc(a.message||a.body||'')}</small></span><time>${stamp?date(stamp)+'<br>'+time(stamp):''}</time></button>`;
 }).join(''):empty('لسه مفيش نشاط جديد','هتظهر هنا آخر تحديثات المنصة.');
}
function renderOps(s){
 const el=$('opsOverview');
 $('opsStatusLine').replaceChildren();
 if(!s){el.textContent='تعذّر تحديث مؤشرات التشغيل. جرّب التحديث مرة تانية.';return;}
 const mb=n=>Number.isFinite(n)?(n/1048576).toLocaleString('ar-EG',{maximumFractionDigits:1})+' م.ب':'—';
 const rows=[
  ['استلام اليوم',s.arrivals,'arrivals','calendar'],
  ['مغادرة اليوم',s.departures,'departures','calendar'],
  ['تخطّت موعد المغادرة',s.overdue,'overdue','clock']
 ];
 el.innerHTML='<div class="ops-grid">'+rows.map(([label,n,filter,icon])=>
  `<button data-tab="bookings" data-filter="${filter}">${ico(icon)}<span>${label}</span><b>${num(n)}</b></button>`
 ).join('')+'</div>'+
 `<div class="waiting-line">${ico('users')}<span>بانتظار تأكيد المستأجر</span><strong>${num(s.waiting)}</strong></div>`;
 $('opsStatusLine').innerHTML=`<span>تقييمات السكن · ${num(s.reviews)}</span><span>الملفات · ${mb(s.storageBytes)}</span><span>قاعدة البيانات · ${mb(s.databaseBytes)}</span><span>إشعارات الجهاز · ${s.push?'مهيّأة':'غير مفعّلة'}</span>`;
}
async function pollAlerts(){
 if(adminUser?.role!=='admin'||alertLoading||!adminToken||document.hidden)return;
 alertLoading=true;const generation=sessionGeneration;
 try{
 const [stats,activity]=await Promise.all([api('/admin/stats'),api('/admin/notifications')]);
 if(generation!==sessionGeneration)return;
 reviewCount(stats.pendingApartments);
 if(alertIds!==null){
 const fresh=activity.filter(a=>!alertIds.has(a.id));
 if(fresh.length)toast(fresh.length===1?alertInfo(fresh[0])[0]:'تنبيهات جديدة · '+num(fresh.length));
 }
 alertIds=new Set(activity.map(a=>a.id));
 if(currentTab==='dashboard')renderActivity(activity);
 }catch{if(generation===sessionGeneration)$('syncState').textContent='تعذّر تحديث التنبيهات، هنحاول تاني تلقائيًا';}
 finally{alertLoading=false;}
}
function friendly(error){const message=error?.message||'';return message.length&&message.length<240&&!/exception|stack|sql|\.cs\b|https?:\/\/|[<>\r\n]/i.test(message)&&!(error instanceof TypeError)?message:'تعذر إتمام الطلب، تأكد من الاتصال وحاول مرة أخرى';}
function toast(message,error=false){const node=document.createElement('div');node.className='toast'+(error?' error':'');node.textContent=message;$('toastRegion').append(node);while($('toastRegion').children.length>2)$('toastRegion').firstChild.remove();setTimeout(()=>node.remove(),4500);}
function setTheme(theme){document.documentElement.dataset.theme=theme;try{localStorage.setItem('makanak-admin-theme',theme);}catch{}document.querySelectorAll('button[data-theme]').forEach(el=>{el.classList.toggle('active',el.dataset.theme===theme);el.setAttribute('aria-pressed',String(el.dataset.theme===theme));});$('themeButton').innerHTML=ico(theme==='dark'?'sun':'moon');}
try{setTheme(localStorage.getItem('makanak-admin-theme')||'light');}catch{setTheme('light');}
async function api(path,{method='GET',data,body,auth=true,timeoutMs}={}){
 const generation=sessionGeneration,controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),timeoutMs??(body instanceof FormData?60000:20000));
 try{
  const headers={Accept:'application/json'};if(auth){if(!adminToken)throw new Error('سجّل دخول الإدارة أولًا');headers.Authorization='Bearer '+adminToken;}
  if(data!==undefined){headers['Content-Type']='application/json';body=JSON.stringify(data);}
  const response=await fetch(devBase+path,{method,body,headers,signal:controller.signal,cache:'no-store',redirect:'error'});
  if(auth&&generation!==sessionGeneration)throw new Error('تغيرت جلسة الإدارة');
  if(response.status===401&&auth){resetSession();throw new Error('انتهت الجلسة، سجل دخولك من جديد');}
  if(!response.ok){let message=response.status===403?'حسابك لا يملك صلاحية تنفيذ هذه العملية':response.status===413?'الصورة كبيرة، اختر صورة أصغر':response.status===429?'طلبات كثيرة، انتظر قليلًا وحاول مرة أخرى':'تعذر إتمام الطلب، حاول مرة أخرى';if(response.status<500){try{const result=await response.json();if(typeof result.message==='string')message=result.message;}catch{}}throw Object.assign(new Error(message),{status:response.status});}
  if(response.status===204)return null;const text=await response.text();
  if(auth&&generation!==sessionGeneration)throw new Error('تغيرت جلسة الإدارة');
  return text?JSON.parse(text):null;
 }catch(error){if(error.name==='AbortError')throw new Error('الاتصال بطيء، حاول مرة أخرى');throw error;}finally{clearTimeout(timeout);}
}
function clearDetail(){
 releaseDetail();
 $('dialogBody').replaceChildren();
 $('dialogTitle').textContent='';
 $('dialogEyebrow').textContent='';
}
const releaseKeys=['wallet', 'payments', 'commission', 'contracts', 'reviews', 'ai', 'push', 'financing', 'services'];

let releaseBusy=false, releaseDirty=false;
const opsKeys=['maintenance','bookingsPaused','ownersPaused'];
let opsDirty=false, opsBusy=false;
$('opsOptions').onchange=()=>{opsDirty=true;$('opsStatus').textContent='تغييرات لم تُحفظ بعد';};
$('opsSave').onclick=()=>syncOperations(true);
async function syncOperations(save=false){
 if(opsBusy||(!save&&opsDirty)||adminUser?.role!=='admin')return;
 const generation=sessionGeneration, options=$('opsOptions'), status=$('opsStatus');
 opsBusy=options.disabled=true;
 status.textContent=save?'جاري الحفظ…':'جاري التحميل…';
 try{
  const data=Object.fromEntries(opsKeys.map(k=>[k,$('ops-'+k).checked]));
  const result=await api('/admin/operations',save?{method:'PUT',data}:{});
  if(generation!==sessionGeneration)return;
  const current=save?result:result.operations;
  if(!opsKeys.every(k=>typeof current?.[k]==='boolean'))throw new Error('تعذر قراءة الإعدادات');
  for(const key of opsKeys)$('ops-'+key).checked=current[key];
  opsDirty=options.disabled=false;
  if(!save){
   $('previewOnly').hidden=result.preview!==true;
   if(result.preview===true)void syncReleaseOptions();
  }
  status.textContent=(save?'تم الحفظ · ':'')+(current.maintenance?'الصيانة مفعّلة':current.bookingsPaused||current.ownersPaused?'بعض الخدمات متوقفة':'كل خدمات المرحلة الأولى متاحة');
 }catch(error){
  if(generation!==sessionGeneration)return;
  options.disabled=!save;
  status.textContent=(save?'لم يتم الحفظ. ':'تعذر التحميل. ')+friendly(error);
 }finally{if(generation===sessionGeneration)opsBusy=false;}
}
function resetReleaseOptions(){
 opsDirty=opsBusy=false;
 $('opsOptions').disabled=$('previewOnly').hidden=true;
 $('opsStatus').textContent='';
 for(const key of opsKeys)$('ops-'+key).checked=false;
 releaseDirty=releaseBusy=false;
 $('releaseOptions').disabled=true;
 $('releaseStatus').textContent='';
 for(const key of releaseKeys)$('release-'+key).checked=false;
}
function markReleaseDirty(){
 releaseDirty=true;
 $('releaseStatus').textContent='تغييرات لم تُحفظ بعد';
}
async function syncReleaseOptions(save=false){
 if(releaseBusy||(!save&&releaseDirty)||adminUser?.role!=='admin')return;
 const generation=sessionGeneration, options=$('releaseOptions'), status=$('releaseStatus');
 releaseBusy=options.disabled=true;
 status.textContent=save?'جاري الحفظ…':'جاري التحميل…';
 try{
  const data=Object.fromEntries(releaseKeys.map(k=>[k,$('release-'+k).checked]));
  const result=await (save?api('/admin/features',{method:'PUT',data}):api('/features'));
  if(generation!==sessionGeneration)return;
  if(!releaseKeys.every(k=>typeof result?.[k]==='boolean'))throw new Error('تعذر قراءة المميزات');
  for(const key of releaseKeys)$('release-'+key).checked=result[key];
  releaseDirty=options.disabled=false;
  status.textContent=(save?'تم الحفظ · ':'')+(releaseKeys.some(k=>result[k])?'إعدادات مخصصة':'المرحلة الأولى مفعّلة');
 }catch(error){
  if(generation!==sessionGeneration)return;
  options.disabled=!save;
  status.textContent=(save?'لم يتم الحفظ. ':'تعذر التحميل. ')+friendly(error);
 }finally{if(generation===sessionGeneration)releaseBusy=false;}
}
$('releaseOptions').onchange=markReleaseDirty;
$('releaseSave').onclick=()=>syncReleaseOptions(true);
$('releaseReset').onclick=()=>{
 for(const key of releaseKeys)$('release-'+key).checked=false;
 markReleaseDirty();
};
function resetSession(){closeSidebar();$('identityCount').hidden=true;resetReleaseOptions();clearDetail();$('resetRecipient').textContent='';selectedTicketId=null;ticketLoadVersion++;ticketDrafts.clear();resetChallenge=null;alertIds=null;reviewCount(0);adminToken=null;adminUser=null;sessionGeneration++;resetDiscoveryEditor();$('connectionStatus').textContent='لم يُفحص بعد';$('connectionStatus').className='badge neutral';state={apartments:[],bookings:[],users:[],support:[],banners:[],requests:[],agents:[],stats:null};document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.list-content').forEach(el=>el.replaceChildren());for(const id of ['opsOverview','opsStatusLine','ownerSources','financialNote','weekTotal','statsGrid','activityList','attentionList','portfolioOverview','bookingChart'])$(id).replaceChildren();$('appShell').hidden=true;$('loginScreen').hidden=false;$('loginForm').reset();$('loginPassword').type='password';$('loginError').textContent='';$('loginForm').elements.email.focus();}
async function logout(){
 const token=adminToken;
 resetSession();
 if(!token)return;
 try{
  const response=await fetch(devBase+'/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',keepalive:true});
  if(!response.ok&&response.status!==401)throw new Error();
 }catch{
  if(!adminToken)toast('خرجت من الجهاز وتعذّر تأكيد إنهاء الجلسة على الخادم');
 }
}
$('togglePassword').onclick=()=>{const input=$('loginPassword');input.type=input.type==='password'?'text':'password';$('togglePassword').setAttribute('aria-label',input.type==='password'?'إظهار كلمة المرور':'إخفاء كلمة المرور');};
$('loginForm').onsubmit=async event=>{event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]');button.disabled=true;$('loginError').textContent='';try{const data=await api('/auth/login',{method:'POST',auth:false,data:{email:form.email.value.trim(),password:form.password.value}});await openAdminSession(data);}catch(error){$('loginError').textContent=friendly(error);}finally{button.disabled=false;}};
const narrowNav=matchMedia('(max-width: 960px)');
function closeSidebar(){
 const wasOpen=$('sidebar').classList.contains('open');
 $('workspace').inert=false;
 $('sidebar').classList.remove('open');
 $('sidebarBackdrop').hidden=true;
 $('menuButton').setAttribute('aria-expanded','false');
 if(wasOpen&&narrowNav.matches)$('menuButton').focus({preventScroll:true});
 $('sidebar').inert=narrowNav.matches;
}
narrowNav.addEventListener('change',closeSidebar);
closeSidebar();
$('menuButton').onclick=()=>{
 $('sidebar').inert=false;
 $('sidebar').classList.add('open');
 $('sidebarBackdrop').hidden=false;
 $('menuButton').setAttribute('aria-expanded','true');
 $('closeNav').focus({preventScroll:true});
 $('workspace').inert=true;
};
$('sidebarBackdrop').onclick=$('closeNav').onclick=closeSidebar;
$('logoutButton').onclick=logout;$('themeButton').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
$('year').textContent=new Date().getFullYear();
const cairoDay=new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',weekday:'long',day:'numeric',month:'long'});
const cairoDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
for(const [tab,description] of Object.entries(descriptions))$('description-'+tab).textContent=description;
async function switchTab(tab){if(adminUser?.role==='support')tab='support';if(!Object.hasOwn(labels,tab)||!adminToken)return;currentTab=tab;$('refreshButton').hidden=tab==='tools';document.querySelectorAll('.page').forEach(el=>el.hidden=el.id!=='page-'+tab);document.querySelectorAll('.nav-item').forEach(el=>{el.classList.toggle('active',el.dataset.tab===tab);el.setAttribute('aria-current',el.dataset.tab===tab?'page':'false');});$('currentPageLabel').textContent=labels[tab];history.replaceState(null,'','#'+tab);closeSidebar();$('detailDialog').close();
 window.scrollTo(0,0);
 await refresh();}
const routes={apartments:'/admin/apartments',bookings:'/admin/bookings',users:'/admin/users',identity:'/admin/users',support:'/support/tickets',banners:'/admin/banners',requests:'/requests/admin',agents:'/admin/agents'};
async function refresh(){if(loading||!adminToken)return;loading=true;const tab=currentTab;$('refreshButton').classList.add('busy');$('pageError').hidden=true;$('syncState').textContent='جارٍ تحديث البيانات';try{
 if(tab==='dashboard'){const generation=sessionGeneration;const [stats,activity,ops]=await Promise.all([api('/admin/stats'),api('/admin/notifications'),api('/admin/overview').catch(()=>null)]);if(generation!==sessionGeneration)return;renderOps(ops);if(ops)Object.assign(stats,ops);if(alertIds===null)alertIds=new Set(activity.map(a=>a.id));state.stats=stats;renderDashboard(stats,activity);}
 else if(tab==='tools'){ $('syncState').textContent=''; return; }
 else if(tab==='agents'){state.users=await api('/admin/users');state.agents=state.users.filter(u=>u.supportAccess);renderList('agents');}
 else if(tab==='settings'){void syncOperations();const security=await api('/admin/security');$('securitySummary').innerHTML=ico('shield')+'<span>لوحة إدارة مكانك · بيانات المستخدمين الفعلية</span>';$('resetRecipient').textContent='تأكيد الحذف عبر '+security.recipient;}
 else if(tab==='banners'){const [list,settings,greeting]=await Promise.all([api(routes.banners),api('/admin/discovery/settings'),api('/admin/greeting').catch(()=>null)]);state.banners=list;renderList('banners');loadDiscoverySettings(settings);loadGreetingSettings(greeting);}
 else{const list=await api(routes[tab]);state[tab==='identity'?'users':tab]=list;renderList(tab);}
 $('syncState').textContent='آخر تحديث '+new Date().toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});
 }catch(error){if(adminToken){$('pageError').textContent=friendly(error);$('pageError').hidden=false;$('syncState').textContent='تعذر التحديث';if(tab==='banners'&&!discoveryReady)$('discoveryStatus').textContent='تعذر تحميل صور الغلاف، اضغط تحديث للمحاولة.';const content=$('content-'+tab);if(content&&!content.hasChildNodes())content.innerHTML=empty('تعذر تحميل البيانات','اضغط تحديث لإعادة المحاولة.');}}
 finally{loading=false;$('refreshButton').classList.remove('busy');if(currentTab!==tab&&adminToken)refresh();}}
$('refreshButton').onclick=refresh;$('checkConnection').onclick=async()=>{const button=$('checkConnection'),status=$('connectionStatus');button.disabled=true;button.classList.add('busy');status.className='badge neutral';status.textContent='جارٍ فحص الاتصال';try{await api('/admin/stats');status.className='badge success';status.textContent='الاتصال يعمل';toast('اتصال المنصة يعمل');}catch(e){status.className='badge danger';status.textContent='تعذر الاتصال';toast(friendly(e),true);}finally{button.disabled=false;button.classList.remove('busy');}};

let autoRefreshEnabled=true;
function savePreference(key,value){try{localStorage.setItem('makanak-admin-'+key,value);$('preferenceStatus').querySelector('span').textContent='تم حفظ تفضيلاتك على هذا الجهاز';}catch{$('preferenceStatus').querySelector('span').textContent='التفضيلات لهذه الجلسة فقط؛ تعذر الحفظ';}}
function setDensity(value){const density=value==='compact'?'compact':'comfortable';document.documentElement.dataset.density=density;document.querySelectorAll('button[data-density]').forEach(button=>{button.classList.toggle('active',button.dataset.density===density);button.setAttribute('aria-pressed',String(button.dataset.density===density));});}
try{setDensity(localStorage.getItem('makanak-admin-density'));autoRefreshEnabled=localStorage.getItem('makanak-admin-auto-refresh')!=='false';}catch{setDensity('comfortable');}
$('autoRefreshButton').setAttribute('aria-checked',String(autoRefreshEnabled));
$('autoRefreshButton').onclick=()=>{autoRefreshEnabled=!autoRefreshEnabled;$('autoRefreshButton').setAttribute('aria-checked',String(autoRefreshEnabled));savePreference('auto-refresh',String(autoRefreshEnabled));};
document.querySelectorAll('button[data-density]').forEach(button=>button.onclick=()=>{setDensity(button.dataset.density);savePreference('density',button.dataset.density);});
document.querySelectorAll('[data-setting-target]').forEach(button=>button.onclick=()=>{document.querySelectorAll('[data-setting-target]').forEach(item=>{item.classList.toggle('active',item===button);item.setAttribute('aria-current',item===button?'true':'false');});const section=$('setting-'+button.dataset.settingTarget);section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});section.focus({preventScroll:true});});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeSidebar();});

setInterval(pollAlerts,10000);
setInterval(()=>{if(autoRefreshEnabled&&adminToken&&!document.hidden&&currentTab==='dashboard'&&!document.querySelector('dialog[open]'))refresh();},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&adminToken)refresh();});
function renderDashboard(s,activity){reviewCount(s.pendingApartments);
 $('todayDate').textContent=cairoDay.format(new Date());
 const firstName=adminUser?.name?.trim().split(/\s+/)[0];
 $('greeting').textContent=firstName?'أهلًا، '+firstName:'أهلًا بيك في مكانك';
 const cards=[
  ['العقارات',num(s.totalApartments),num(s.availableApartments)+' متاح للحجز','building','apartments'],
  ['المستخدمون',num(s.totalUsers),num(s.ownersCount)+' مالك مسجّل','users','users'],
  ['الحجوزات',num(s.totalBookings),num(s.pendingBookings)+' قيد الانتظار','calendar','bookings'],
  ['قيمة الحجوزات',money(s.totalVolume),'إجمالي الطلبات المسجلة','wallet','bookings']
 ];
 $('statsGrid').innerHTML=cards.map(([title,value,note,icon,tab])=>
  `<button class="stat-card" data-tab="${tab}" data-filter="all"><span class="stat-top"><span>${title}</span><span class="stat-icon">${ico(icon)}</span></span><strong class="stat-value">${esc(value)}</strong><small>${note}</small></button>`
 ).join('');
 const sources=Object.entries(s.sources||{}).sort((a,b)=>b[1]-a[1]);
 $('ownerSources').innerHTML=`<button class="founder-link" data-tab="users" data-filter="founders">${ico('shield')}<span>الملّاك المؤسسون</span><strong>${num(s.founders)} / ١٠٠</strong>${ico('arrow')}</button>`+
  (sources.length?'<h4>مصادر التسجيل</h4><div class="source-list">'+sources.map(([src,n])=>
   `<div><bdi>${esc(src==='app'?'التطبيق':src==='direct'?'تسجيل مباشر':src)}</bdi><strong>${num(n)}</strong></div>`
  ).join('')+'</div>':'<p>لا توجد مصادر تسجيل حتى الآن.</p>');
 const days=(s.bookingReport||[]).filter(row=>row.kind==='day').map(row=>({
 date:new Date(row.day+'T12:00:00Z'),count:row.requests
 }));
 if(!days.length){
 $('weekTotal').textContent='—';
 $('bookingChart').textContent='تعذّر تحميل تقرير الأسبوع. اضغط تحديث.';
 }else{
 const max=Math.max(1,...days.map(d=>d.count));
 $('weekTotal').textContent=num(days.reduce((sum,d)=>sum+d.count,0));$('bookingChart').innerHTML=days.map(d=>`<div class="chart-col" aria-label="${esc(d.date.toLocaleDateString('ar-EG',{weekday:'long',timeZone:'Africa/Cairo'}))}: ${d.count} حجز"><span class="chart-number">${num(d.count)}</span><div class="chart-bar" style="height:${Math.max(2,d.count/max*145)}px"></div><span class="chart-label">${d.date.toLocaleDateString('ar-EG',{weekday:'short',timeZone:'Africa/Cairo'})}</span></div>`).join('');
 }
 $('identityCount').textContent=num(s.kycPendingCount);$('identityCount').hidden=!s.kycPendingCount;
 const queue=[
  ['عقارات بانتظار النشر',s.pendingApartments,'apartments','building','pending'],
  ['ملّاك بانتظار الاعتماد',s.pendingOwnersCount,'users','users','pending_owner'],
  ['مستندات الهوية',s.kycPendingCount,'identity','shield','pending'],
  ['تذاكر الدعم',s.openTickets,'support','message','unclosed']
 ];
 if(Number.isFinite(s.reports))queue.push(['بلاغات مفتوحة',s.reports,'requests','briefcase','open_reports']);
 $('attentionList').innerHTML=queue.map(([text,count,tab,icon,filter])=>
  `<button class="attention-row" data-tab="${tab}" data-filter="${filter}">${ico(icon)}<span>${text}</span><strong class="${count?'pending-count':''}">${num(count)}</strong>${ico('arrow')}</button>`
 ).join('');
 renderActivity(activity);
 $('portfolioOverview').innerHTML=[['معتمدة للنشر',s.approvedHomes],['متاحة للحجز',s.availableApartments],['عقارات موثقة',s.verifiedApartments],['عقارات مميزة',s.featuredApartments]].map(([title,count])=>`<div class="portfolio-metric"><div class="portfolio-line"><span>${title}</span><strong>${num(count)} / ${num(s.totalApartments)}</strong></div><div class="progress"><span style="width:${s.totalApartments?Math.min(100,count/s.totalApartments*100):0}%"></span></div></div>`).join('')+(Number.isFinite(s.confirmedBookings)?`<p class="portfolio-caption">${num(s.confirmedBookings)} حجز مقبول أو نشط أو منتهي.</p>`:'');
 $('financialNote').textContent=`قيمة العمولات المسجلة: ${money(s.totalCommission)}. القيم المعروضة ليست تقريرًا للتحصيلات الفعلية.`;
}
function selectedData(tab){const data=state[tab==='identity'?'users':tab]||[];const search=(document.querySelector(`.list-search[data-list="${tab}"]`)?.value||'').trim().toLowerCase();const filter=document.querySelector(`.list-filter[data-list="${tab}"]`)?.value||'all';const today=tab==='bookings'?cairoDate.format(new Date()):'';
 return data.filter(item=>{
 const fields=[item.id,item.uid,item.title,item.titleAr,item.titleEn,item.city,item.address,item.university,item.name,item.email,item.phone,item.ownerName,item.tenantName,item.apartmentTitle,item.subject,item.userName,item.userId,item.kind];if(search&&!fields.some(v=>String(v||'').toLowerCase().includes(search)))return false;
 if(tab==='identity')return item.kycStatus!=='notSubmitted'&&item.kycStatus&&(filter==='all'||item.kycStatus===filter);
 if(filter==='all')return true;
 if(tab==='apartments')return filter==='students'?item.housingCategory==='students':filter==='student_pending'?item.housingCategory==='students'&&item.reviewStatus==='pending':filter==='student_beds'?item.housingCategory==='students'&&item.listingType==='bed':['pending','approved','rejected'].includes(filter)?item.reviewStatus===filter:filter==='verified'?item.isVerified:filter==='featured'?item.isFeatured:item.isAvailable;
 if(tab==='users')return filter==='trusted'?item.trustedOwner:filter==='staff'?item.supportAccess:filter==='founders'?!!item.founderNo:filter==='suspended'?item.status==='suspended':filter==='pending_owner'?item.role==='owner'&&item.status!=='rejected'&&(!item.isApproved||item.status==='pending_approval'):item.role===filter;
 if(tab==='banners')return filter==='enabled'?item.enabled:!item.enabled;
 if(tab==='agents')return true;
 if(tab==='support'&&filter==='unclosed')return item.status!=='closed';
 if(tab==='requests'&&filter==='open_reports')return item.kind==='report'&&!['completed','rejected'].includes(item.data.status);
 if(tab==='requests')return item.data.status===filter;
 if(tab==='bookings'){
  const start=item.startDate?.slice(0,10),end=item.endDate?.slice(0,10);
  if(filter==='arrivals')return item.status==='مقبول'&&start===today;
  if(filter==='departures')return item.status==='نشط'&&end===today;
  if(filter==='overdue')return ['مقبول','نشط'].includes(item.status)&&!!end&&end<today;
 }
 return item.status===filter;
 });}
function table(head,rows){
 // Keep the same headings for screen readers and the compact mobile rows.
 const body=rows.map(row=>{
  let col=0;
  return row.replace(/<td>/g,()=>`<td data-label="${esc(head[col++])}">`);
 }).join('');
 return `<div class="table-scroll"><table class="data-table"><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;}
function renderList(tab){
 const list=selectedData(tab);
 if(tab==='support'&&selectedTicketId&&!list.some(t=>t.id===selectedTicketId)){
  rememberTicketDraft();selectedTicketId=null;ticketLoadVersion++;
 }
 $('count-'+tab).textContent=num(list.length)+' نتيجة';const content=$('content-'+tab);const search=document.querySelector(`.list-search[data-list="${tab}"]`),filter=document.querySelector(`.list-filter[data-list="${tab}"]`);
 const filtered=Boolean(search?.value.trim()||(filter&&filter.value!=='all'));
 const clear=document.querySelector(`[data-clear-list="${tab}"]`);
 if(clear)clear.hidden=!filtered;
 if(!list.length){content.innerHTML=filtered?empty('لا توجد نتائج مطابقة','جرّب تغيير البحث أو عرض الكل.'):empty();return;}
 if(tab==='apartments')content.innerHTML=table(['العقار','المالك','سعر الإقامة','الحالة','الإدارة'],list.map(a=>`<tr><td><div class="cell-person">${safeImage(a.images?.[0])?`<img class="property-thumb" src="${safeImage(a.images[0])}" alt="">`:`<span class="stat-icon">${ico('building')}</span>`}<div><strong>${esc(a.title)}</strong><small>${esc(a.city)} · ${esc(a.address)}</small>${a.housingCategory==='students'?badge(a.listingType==='bed'?'سرير للطلاب':'شقة للطلاب','blue'):''}</div></div></td><td>${esc(a.ownerName)}</td><td><strong>${esc(listingPrice(a))}</strong></td><td>${badge(a.reviewStatus==='pending'?'قيد المراجعة':a.reviewStatus==='rejected'?'مرفوض':'معتمد للنشر',a.reviewStatus==='pending'?'warning':a.reviewStatus==='rejected'?'danger':'')}${badge(a.isAvailable?'متاح':'غير متاح',a.isAvailable?'':'neutral')}${badge(a.isVerified?'موثق':'غير موثق',a.isVerified?'':'warning')}${a.isFeatured?badge('مميز','blue'):''}</td><td><div class="row-actions">${btn(ico('eye'),'apartment',a.id,'subtle','aria-label="عرض تفاصيل العقار"')}${btn('حذف','deleteApartment',a.id,'subtle danger')}${a.reviewStatus==='pending'?btn('مراجعة للنشر','apartment',a.id,'primary'):a.reviewStatus==='approved'?btn(a.isVerified?'إلغاء التوثيق':'توثيق','verifyApartment',a.id)+btn(a.isFeatured?'إلغاء التمييز':'تمييز','featureApartment',a.id):''}</div></td></tr>`));
 if(tab==='bookings')content.innerHTML=table(['الحجز','العقار','المستأجر','القيمة','الحالة','تاريخ الطلب',''],list.map(b=>`<tr><td><small dir="ltr">#${esc(b.id.slice(0,10))}</small></td><td><strong>${esc(b.apartmentTitle)}</strong><small>${esc(b.periodType)} · ${num(b.guests)} ${b.listingType==='bed'?'سرير':'ضيف'}</small></td><td>${esc(b.tenantName)}</td><td>${money(b.totalAmount)}</td><td>${badge(b.status,['مقبول','نشط','منتهي'].includes(b.status)?'':b.status==='قيد الانتظار'?'warning':'danger')}</td><td>${date(b.createdAt)}</td><td>${btn('التفاصيل','booking',b.id)}</td></tr>`));
 if(tab==='users'||tab==='identity')content.innerHTML=table(['المستخدم','نوع الحساب','مراجعة الهوية','حالة الحساب','الإدارة'],list.map(u=>`<tr><td>${person(u.name,u.email,u.photoUrl)}${u.trustedOwner?badge('#مالك موثوق',''):''}${u.supportAccess?badge('فريق الدعم','blue'):''}${u.founderNo?badge('★ مالك مؤسّس '+num(u.founderNo)+' من ١٠٠','warning'):''}<small dir="ltr">${esc(u.phone)}</small></td><td>${badge(roles[u.role]||u.role,u.role==='owner'?'blue':'neutral')}</td><td>${badge(kycLabels[u.kycStatus]||kycLabels.notSubmitted,u.kycStatus==='verified'?'':u.kycStatus==='rejected'?'danger':u.kycStatus==='pending'?'warning':'neutral')}</td><td>${badge(u.status==='suspended'?'محظور':u.status==='disabled'?'معطل':u.status==='active'?'نشط':u.status==='rejected'?'مرفوض':'بانتظار الاعتماد',u.status==='active'?'':['rejected','suspended','disabled'].includes(u.status)?'danger':'warning')}</td><td><div class="row-actions">${u.role==='owner'?btn('الشارات','badges',u.uid):u.role==='tenant'?btn(u.supportAccess?'سحب صلاحية الدعم':'منح صلاحية الدعم','toggleSupport',u.uid):''}${u.idFrontUrl?btn(u.kycStatus==='pending'?'مراجعة المستندات':'عرض المستندات','identity',u.uid):btn('التفاصيل','user',u.uid)}${u.role==='owner'&&u.status!=='suspended'?btn(u.isApproved?'تعليق المالك':'اعتماد المالك',u.isApproved?'rejectOwner':'approveOwner',u.uid):''}${u.role!=='admin'?btn(u.status==='suspended'?'رفع الحظر':'حظر',u.status==='suspended'?'unbanUser':'banUser',u.uid,'subtle danger')+btn('حذف','deleteUser',u.uid,'subtle danger'):''}</div></td></tr>`));
 if(tab==='support'){
  const previous=$('supportConversation');

  content.innerHTML=`<div class="support-inbox ${selectedTicketId?'conversation-selected':''}"><div class="support-ticket-list" aria-label="محادثات الدعم">${list.map(t=>`<button class="support-ticket ${t.id===selectedTicketId?'active':''}" data-action="ticket" data-id="${esc(t.id)}"><span class="avatar">${esc((t.userName||'م').slice(0,1))}</span><span class="support-ticket-copy"><span><strong>${esc(t.userName)}</strong><time>${time(t.lastUpdatedAt)}</time></span><b>${esc(t.subject)}</b><small>${esc(t.lastMessage||'ابدأ المحادثة')}</small></span>${badge(ticketLabels[t.status]||t.status,t.status==='open'?'warning':'neutral')}</button>`).join('')}</div><div class="support-conversation" id="supportConversation">${empty('اختار محادثة للمتابعة','هتلاقي الرسائل هنا، وتقدر ترد أو تقفل المحادثة.')}</div></div>`;
  if(previous&&selectedTicketId)$('supportConversation').replaceWith(previous);
 }

 if(tab==='requests')content.innerHTML=table(['نوع الطلب','المستخدم','التفاصيل','الحالة','التاريخ',''],list.map(r=>`<tr><td><strong>${esc(kindLabels[r.kind]||r.kind)}</strong></td><td><small dir="ltr">${esc(r.userId)}</small></td><td>${esc(r.kind==='financing'?money(r.data.totalRent)+' / '+num(r.data.months)+' شهر':r.data.notes||r.data.message||'طلب مراجعة')}</td><td>${badge(requestLabels[r.data.status]||r.data.status,r.data.status==='pending'?'warning':r.data.status==='rejected'?'danger':'')}</td><td>${date(r.createdAt)}</td><td>${btn('متابعة','request',r.id)}</td></tr>`));
 if(tab==='agents')content.innerHTML=table(['الموظف','حالة الحساب','الصلاحيات'],list.map(a=>`<tr><td>${person(a.name,a.email)}</td><td>${badge(a.status==='active'?'نشط':'غير نشط')}</td><td>${btn('سحب صلاحية الدعم','toggleSupport',a.uid)}</td></tr>`));
 if(tab==='banners')content.innerHTML='<div class="banner-grid">'+list.map(b=>`<article class="banner-card"><div class="banner-image"><img src="${safeImage(b.imageUrl)}" alt="">${badge(b.enabled?'نشطة':'متوقفة',b.enabled?'':'neutral')}</div><div class="banner-card-body"><h3>${esc(b.titleAr)}</h3><p>${esc(b.subtitleAr)}</p><div class="banner-meta"><span>${esc(b.rentType)}</span><span>ترتيب العرض ${num(b.sortOrder)}</span></div><div class="row-actions">${btn(ico('edit')+' تعديل','editBanner',b.id)}${btn(b.enabled?'إيقاف':'تفعيل','toggleBanner',b.id)}${btn('حذف','deleteBanner',b.id,'subtle danger')}</div></div></article>`).join('')+'</div>';
}
document.querySelectorAll('.list-search').forEach(input=>{
 const tab=input.dataset.list;
 const clear=document.createElement('button');
 clear.type='button';
 clear.className='text-button reset-list';
 clear.dataset.clearList=tab;
 clear.textContent='عرض الكل';
 clear.hidden=true;
 clear.onclick=()=>{
  input.value='';
  const filter=document.querySelector(`.list-filter[data-list="${tab}"]`);
  if(filter)filter.value='all';
  renderList(tab);
 };
 $('count-'+tab).after(clear);
 input.oninput=()=>renderList(tab);
});
document.querySelectorAll('.list-filter').forEach(select=>select.onchange=()=>renderList(select.dataset.list));
function showDetail(title,body,eyebrow='تفاصيل من السيرفر'){releaseDetail();$('dialogTitle').textContent=title;$('dialogEyebrow').textContent=eyebrow;$('dialogBody').innerHTML=body;if(!$('detailDialog').open)$('detailDialog').showModal();}
function releaseDetail(){detailGeneration++;detailUrls.forEach(url=>URL.revokeObjectURL(url));detailUrls=[];}
$('detailDialog').addEventListener('close',()=>{if(!$('detailDialog').open)clearDetail();});
function hidePrivateReview(){
 const dialog=$('detailDialog');
 if(dialog.open && $('dialogEyebrow').textContent==='مراجعة الهوية'){
  clearDetail();
  dialog.close();
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hidePrivateReview();});
window.addEventListener('pagehide',hidePrivateReview);
function ask(title,message){if(confirmResolve)confirmResolve(false);$('confirmTitle').textContent=title;$('confirmMessage').textContent=message;$('confirmDialog').showModal();return new Promise(resolve=>confirmResolve=resolve);}
function finishConfirm(value){const resolve=confirmResolve;confirmResolve=null;$('confirmDialog').close();resolve?.(value);}
$('confirmYes').onclick=()=>finishConfirm(true);$('confirmNo').onclick=()=>finishConfirm(false);$('confirmDialog').addEventListener('cancel',event=>{event.preventDefault();finishConfirm(false);});$('confirmDialog').addEventListener('close',()=>{if(confirmResolve){confirmResolve(false);confirmResolve=null;}});
async function mutation(path,method='PUT',data){await api(path,{method,data});toast('تم حفظ التعديل');await refresh();}
const find=(kind,id)=>state[kind].find(item=>(item.id||item.uid)===id);
async function reviewIdentity(uid){const u=find('users',uid);if(!u||!adminToken||adminUser?.role!=='admin')return;showDetail(u.name,`<div class="notice">${ico('shield')}<p>هذه مراجعة يدوية للمستندات، وليست مطابقة مع سجلات جهة رسمية. راجع الاسم والصورة ورقم الوثيقة قبل اتخاذ القرار.</p></div><div class="detail-grid">${detail('البريد الإلكتروني',u.email)}${detail('رقم الهاتف',u.phone)}${detail('نوع الوثيقة',u.documentType==='passport'?'جواز سفر':'بطاقة رقم قومي')}${detail('رقم الوثيقة',u.documentNumber?u.documentNumber.slice(0,3)+'••••••••'+u.documentNumber.slice(-3):'—')}</div><div id="identityPhotos" class="detail-photos">${empty('جارٍ تحميل المستندات','المستندات متاحة للإدارة فقط.')}</div><div class="dialog-actions">${u.kycStatus==='pending'?btn(u.role==='owner'&&u.status==='pending_approval'?'اعتماد المستندات وتفعيل المالك':'اعتماد المراجعة اليدوية','approveIdentity',uid,'primary')+btn('رفض المستندات','rejectIdentity',uid,'subtle danger'):'<p>تمت مراجعة الطلب؛ المستندات متاحة للمدير للعرض فقط.</p>'}</div>`,'مراجعة الهوية');const generation=sessionGeneration,viewGeneration=detailGeneration;const images=[];
 try{for(const [label,path] of [['وجه البطاقة',u.idFrontUrl],['ظهر البطاقة',u.idBackUrl],['صورة الوجه',u.selfieUrl]]){if(!path)continue;const prefix='/api/uploads/identity/'+uid+'/';if(!path.startsWith(prefix)||!/^\w+\.(png|jpg|webp)$/.test(path.slice(prefix.length)))throw new Error('مرجع المستند غير صالح');const response=await fetch(devBase+path.slice(4),{redirect:"error",headers:{Authorization:'Bearer '+adminToken},cache:'no-store'});if(!response.ok)throw new Error('تعذر تحميل المستند، حاول مرة أخرى');if(!response.headers.get('content-type')?.startsWith('image/'))throw new Error('المستند غير صالح');const url=URL.createObjectURL(await response.blob());images.push([label,url]);}
  if(generation!==sessionGeneration||viewGeneration!==detailGeneration||!$('detailDialog').open||$('dialogEyebrow').textContent!=='مراجعة الهوية'){images.forEach(([,url])=>URL.revokeObjectURL(url));return;}detailUrls=images.map(([,url])=>url);$('identityPhotos').innerHTML=images.map(([label,url])=>`<div class="identity-photo"><img src="${url}" alt="${label}"><span>${label}</span></div>`).join('');
 }catch(error){images.forEach(([,url])=>URL.revokeObjectURL(url));if(generation===sessionGeneration&&viewGeneration===detailGeneration&&$('identityPhotos'))$('identityPhotos').innerHTML=empty('تعذر عرض المستندات','أغلق النافذة وحاول مرة أخرى.');toast(friendly(error),true);}}
async function saveIdentityReview(uid,approve){
 const result=await api('/admin/users/'+encodeURIComponent(uid)+'/kyc',{method:'PUT',data:{status:approve?'verified':'rejected'}});
 const user=find('users',uid);if(user)Object.assign(user,result);
 $('detailDialog').close();toast('تم حفظ قرار المراجعة');await refresh();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('dialogEyebrow').textContent==='مراجعة الهوية')$('detailDialog').close();});
function chatMessages(messages){let day='';return messages.map(m=>{const label=date(m.timestamp),divider=label!==day?`<div class="chat-day">${esc(label)}</div>`:'';day=label;return divider+`<div class="message-bubble ${m.senderRole==='agent'||m.senderRole==='admin'?'agent':'customer'}"><strong class="message-author">${esc(m.senderName)}</strong><div>${esc(m.text)}</div><small>${time(m.timestamp)}</small></div>`;}).join('')||empty('لسه مفيش رسائل','ابدأ المحادثة بردك.');}
function supportActivity(records){return records.map(r=>`<div class="desk-event"><strong>${r.kind==='supportNote'?'ملاحظة داخلية':({'created':'فتح الطلب','status':'تغيير الحالة','assigned':'تغيير الموظف','reopened':'إعادة فتح الطلب'}[r.data.action]||'تحديث')}</strong><p>${esc(r.kind==='supportNote'?r.data.text:(ticketLabels[r.data.detail?.current]||r.data.detail?.current||''))}</p><small>${esc(r.data.author||r.data.actor||'')} · ${date(r.createdAt)} ${time(r.createdAt)}</small></div>`).join('');}
function rememberTicketDraft(){const field=$('ticketReply')?.elements.text;if(selectedTicketId&&field)ticketDrafts.set(selectedTicketId,field.value);const note=$('ticketNote')?.elements.text;if(selectedTicketId&&note)ticketDrafts.set(selectedTicketId+':note',note.value);}
async function openTicket(id){rememberTicketDraft();selectedTicketId=id;const version=++ticketLoadVersion,generation=sessionGeneration;const [ticket,messages,agents,activity]=await Promise.all([api('/support/tickets/'+encodeURIComponent(id)),api('/support/tickets/'+encodeURIComponent(id)+'/messages'),api('/admin/agents'),api('/support/tickets/'+encodeURIComponent(id)+'/activity')]);if(version!==ticketLoadVersion||generation!==sessionGeneration||currentTab!=='support')return;const closed=['closed','resolved'].includes(ticket.status);const conversation=$('supportConversation');if(!conversation)return;document.querySelectorAll('.support-ticket').forEach(button=>button.classList.toggle('active',button.dataset.id===id));conversation.parentElement.classList.add('conversation-selected');conversation.innerHTML=`<div class="chat-header"><button class="icon-button chat-back" data-action="backTickets" aria-label="العودة للمحادثات">${ico('arrow')}</button><span class="avatar">${esc((ticket.userName||'م').slice(0,1))}</span><div class="chat-contact"><strong>${esc(ticket.userName)}</strong><small>${esc(ticket.subject)}</small></div>${badge(ticketLabels[ticket.status]||ticket.status,closed?'neutral':'')}${btn(closed?'فتح المحادثة':'إغلاق المحادثة','ticketToggle',id,closed?'primary':'subtle','data-status="'+(closed?'open':'closed')+'"')}</div><div class="chat-management"><label>حالة المتابعة<select id="ticketStatus" aria-label="حالة التذكرة">${Object.entries(ticketLabels).map(([key,label])=>`<option value="${key}" ${key===ticket.status?'selected':''}>${label}</option>`).join('')}</select></label>${btn('حفظ','ticketStatus',id)}</div><details class="support-private"><summary>الملاحظات الداخلية وسجل المتابعة</summary><p>للفريق فقط؛ لا تظهر للعميل</p>${supportActivity(activity)}<form id="ticketNote" data-id="${esc(id)}"><label>ملاحظة داخلية<textarea name="text" rows="2" maxlength="2000" required></textarea></label><button class="button subtle" type="submit">حفظ الملاحظة</button><p class="form-error" role="alert"></p></form></details><div class="messages chat-messages" id="supportMessages" role="log" aria-label="رسائل الدعم" aria-live="polite">${chatMessages(messages)}</div>${closed?'<div class="chat-closed">'+ico('lock')+'<span>المحادثة مغلقة. اضغط فتح المحادثة لمتابعة الرد.</span></div>':`<form id="ticketReply" class="chat-composer" data-id="${esc(id)}"><label class="sr-only" for="supportReply">رد الدعم</label><textarea id="supportReply" name="text" rows="1" required maxlength="4000" placeholder="اكتب رسالتك…"></textarea><button type="submit" class="button primary">إرسال ${ico('arrow')}</button><p class="form-error" role="alert"></p></form>`}`;if(!closed)$('ticketReply').elements.text.value=ticketDrafts.get(id)||'';$('ticketNote').elements.text.value=ticketDrafts.get(id+':note')||'';const history=$('supportMessages');history.scrollTop=history.scrollHeight;conversation.dataset.status=ticket.status;}
setInterval(async()=>{if(!adminToken||currentTab!=='support'||!selectedTicketId||document.hidden)return;const id=selectedTicketId,version=ticketLoadVersion;try{const [ticket,messages]=await Promise.all([api('/support/tickets/'+encodeURIComponent(id)),api('/support/tickets/'+encodeURIComponent(id)+'/messages')]);if(version!==ticketLoadVersion||id!==selectedTicketId)return;const history=$('supportMessages');if(!history)return;if(ticket.status!==$('supportConversation').dataset.status){await openTicket(id);return;}const html=chatMessages(messages);if(history.innerHTML!==html){const atEnd=history.scrollHeight-history.scrollTop-history.clientHeight<80;history.innerHTML=html;if(atEnd)history.scrollTop=history.scrollHeight;}}catch{}},10000);

function validateAdminImage(file){if(!file||file.size<1||file.size>5000000)throw new Error('اختر صورة حتى 5 ميجابايت');if(file.type&&!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('الصور المقبولة JPEG وPNG وWebP');}
async function uploadAdminImage(file){validateAdminImage(file);const body=new FormData();body.append('files',file);const result=await api('/uploads/images',{method:'POST',body});if(typeof result.urls?.[0]!=='string')throw new Error('تعذر رفع الصورة، حاول مرة أخرى');return result.urls[0];}
let heroGallery=[];
function clearHeroGallery(){for(const item of heroGallery)if(item.file)URL.revokeObjectURL(item.url);heroGallery=[];}
function renderHeroGallery(){
 $('homeHeroGallery').innerHTML=heroGallery.map((item,index)=>`<div class="hero-gallery-item"><img src="${esc(item.url)}" alt="غلاف ${index+1}"><span>${index+1}</span><button type="button" class="button subtle" data-hero-move="${index}" ${index===0?'disabled':''} aria-label="تقديم صورة ${index+1}">تقديم</button><button type="button" class="button subtle" data-hero-remove="${index}" aria-label="حذف صورة ${index+1}">حذف</button></div>`).join('');
}
$('homeHeroGalleryUpload').onchange=event=>{
 const files=[...event.target.files];$('discoveryError').textContent='';
 try{if(heroGallery.length+files.length>10)throw new Error('الحد الأقصى 10 صور للغلاف');for(const file of files)validateAdminImage(file);
 for(const file of files){if(heroGallery.some(item=>item.file&&item.file.name===file.name&&item.file.size===file.size&&item.file.lastModified===file.lastModified))throw new Error('الصورة مضافة بالفعل');}
 for(const file of files)heroGallery.push({file,url:URL.createObjectURL(file)});
 }catch(error){$('discoveryError').textContent=friendly(error);}
 event.target.value='';renderDiscoveryEditor();
};
$('homeHeroGallery').addEventListener('click',event=>{const button=event.target.closest('button');if(!button||button.disabled||discoveryBusy)return;
 if(button.dataset.heroRemove!==undefined){const index=Number(button.dataset.heroRemove);const item=heroGallery[index];if(!item)return;if(item.file)URL.revokeObjectURL(item.url);heroGallery.splice(index,1);}
 else if(button.dataset.heroMove!==undefined){const index=Number(button.dataset.heroMove);if(index>0&&index<heroGallery.length)[heroGallery[index-1],heroGallery[index]]=[heroGallery[index],heroGallery[index-1]];}
 renderDiscoveryEditor();
});
function discoveryIsDirty(){return heroGallery.some(item=>item.file)||JSON.stringify(heroGallery.map(item=>item.url))!==JSON.stringify(discoverySettings.homeHeroImageUrls??[])|| discoveryTextFields.some(field=>(discoveryDraft[field]??discoveryTextDefaults[field])!==(discoverySettings[field]??discoveryTextDefaults[field]))||discoveryFields.some(field=>discoveryDraft[field]!==discoverySettings[field]||$(discoveryNodes[field].upload).files?.length);}
function clearDiscoveryPreview(field){const url=discoveryPreviewUrls.get(field);if(url)URL.revokeObjectURL(url);discoveryPreviewUrls.delete(field);}
function clearDiscoveryUploads(){for(const field of discoveryFields){clearDiscoveryPreview(field);$(discoveryNodes[field].upload).value='';}}
function renderDiscoveryEditor(){
 renderHeroGallery();
 for(const field of discoveryFields){const nodes=discoveryNodes[field],image=$(nodes.preview),url=discoveryPreviewUrls.get(field)||(field==='homeHeroImageUrl'?heroGallery[0]?.url:safeImage(discoveryDraft[field]));image.hidden=!url;$(nodes.fallback).hidden=!!url;if(url)image.src=url;else image.removeAttribute('src');}
 const dirty=discoveryIsDirty();$('discoveryFields').disabled=discoveryBusy||!discoveryReady;$('discoverySave').disabled=discoveryBusy||!discoveryReady||!dirty;$('discoveryDiscard').disabled=discoveryBusy||!dirty;
 $('discoveryStatus').textContent=discoveryBusy?'جارٍ رفع الصور وحفظ الغلاف…':!discoveryReady?'جارٍ تحميل صور الغلاف…':dirty?'عندك تعديلات غير محفوظة':'إعدادات الرئيسية محفوظة';
}
function loadDiscoverySettings(settings,{force=false}={}){if(!force&&(discoveryBusy||discoveryIsDirty()))return;clearDiscoveryUploads();discoverySettings=Object.fromEntries(discoveryFields.map(field=>[field,typeof settings?.[field]==='string'?settings[field]:'']));for(const field of discoveryTextFields){discoverySettings[field]=typeof settings?.[field]==='string'?settings[field]:discoveryTextDefaults[field];$(field).value=discoverySettings[field];}clearHeroGallery();discoverySettings.homeHeroImageUrls=Array.isArray(settings?.homeHeroImageUrls)?settings.homeHeroImageUrls.filter(url=>safeImage(url)).slice(0,10):(discoverySettings.homeHeroImageUrl?[discoverySettings.homeHeroImageUrl]:[]);heroGallery=discoverySettings.homeHeroImageUrls.map(url=>({url}));discoveryDraft={...discoverySettings};discoveryReady=true;$('discoveryError').textContent='';renderDiscoveryEditor();}
for(const field of discoveryTextFields){$(field).oninput=()=>{discoveryDraft[field]=$(field).value;renderDiscoveryEditor();};}
function resetDiscoveryEditor(){clearHeroGallery();for(const field of discoveryTextFields)$(field).value='';clearDiscoveryUploads();discoverySettings={homeHeroImageUrl:'',studentHeroImageUrl:''};discoveryDraft={...discoverySettings};discoveryReady=false;discoveryBusy=false;$('discoveryError').textContent='';renderDiscoveryEditor();}
for(const field of discoveryFields){$(discoveryNodes[field].upload).onchange=event=>{clearDiscoveryPreview(field);const file=event.target.files[0];$('discoveryError').textContent='';if(file){try{validateAdminImage(file);discoveryPreviewUrls.set(field,URL.createObjectURL(file));}catch(error){event.target.value='';$('discoveryError').textContent=friendly(error);}}renderDiscoveryEditor();};}
$('discoveryForm').addEventListener('click',event=>{const button=event.target.closest('[data-discovery-reset]');if(!button||button.disabled||discoveryBusy)return;const field=button.dataset.discoveryReset;if(!discoveryFields.includes(field))return;clearDiscoveryPreview(field);$(discoveryNodes[field].upload).value='';discoveryDraft[field]='';if(field==='homeHeroImageUrl')clearHeroGallery();$('discoveryError').textContent='';renderDiscoveryEditor();});
$('discoveryDiscard').onclick=()=>{if(!discoveryBusy)loadDiscoverySettings(discoverySettings,{force:true});};
$('discoveryForm').onsubmit=async event=>{event.preventDefault();if(discoveryBusy||!discoveryReady||!discoveryIsDirty())return;discoveryBusy=true;$('discoveryError').textContent='';renderDiscoveryEditor();try{const data={...discoveryDraft};for(const field of discoveryFields){const file=$(discoveryNodes[field].upload).files[0];if(file){data[field]=await uploadAdminImage(file);if(field==='homeHeroImageUrl'){clearHeroGallery();heroGallery=[{url:data[field]}];}}}data.homeHeroImageUrls=[];for(const item of heroGallery){if(item.file){const url=await uploadAdminImage(item.file);URL.revokeObjectURL(item.url);item.url=url;delete item.file;}data.homeHeroImageUrls.push(item.url);}data.homeHeroImageUrl=data.homeHeroImageUrls[0]||'';const saved=await api('/admin/discovery/settings',{method:'PUT',data});loadDiscoverySettings(saved,{force:true});toast('تم تحديث صور ونصوص الرئيسية');}catch(error){$('discoveryError').textContent=friendly(error);}finally{discoveryBusy=false;renderDiscoveryEditor();}};

function loadGreetingSettings(g){const form=$('greetingForm');if(!form)return;form.elements.greetingTitleAr.value=g?.titleAr||'أهلاً بك';form.elements.greetingTitleEn.value=g?.titleEn||'Welcome';form.elements.greetingSubtitleAr.value=g?.subtitleAr||'بتدور على سكن فين؟';form.elements.greetingSubtitleEn.value=g?.subtitleEn||'Where do you want to live?';$('greetingError').textContent='';}
if($('greetingForm')){$('greetingForm').onsubmit=async event=>{event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]');button.disabled=true;$('greetingError').textContent='';try{const data={titleAr:form.elements.greetingTitleAr.value.trim(),titleEn:form.elements.greetingTitleEn.value.trim(),subtitleAr:form.elements.greetingSubtitleAr.value.trim(),subtitleEn:form.elements.greetingSubtitleEn.value.trim()};await api('/admin/greeting',{method:'PUT',data});toast('تم حفظ نصوص الترحيب بنجاح');}catch(e){$('greetingError').textContent=friendly(e);}finally{button.disabled=false;}};}

function editBanner(id=''){const b=find('banners',id),form=$('bannerForm');form.reset();form.elements.id.value=b?.id||'';for(const key of ['titleAr','titleEn','subtitleAr','subtitleEn','imageUrl'])form.elements[key].value=b?.[key]||'';form.elements.sortOrder.value=b?.sortOrder??state.banners.length;form.elements.rentType.value=b?.rentType||'شهري';form.elements.enabled.checked=b?.enabled??true;$('bannerError').textContent='';$('bannerPreview').hidden=!b;$('bannerPreview').src=b?.imageUrl?safeImage(b.imageUrl):'';$('bannerDialog').showModal();}
$('bannerForm').elements.photo.onchange=event=>{if(previewUrl)URL.revokeObjectURL(previewUrl);const file=event.target.files[0];if(!file)return;if(file.size>5000000){$('bannerError').textContent='اختر صورة أقل من 5 ميجابايت';event.target.value='';return;}$('bannerError').textContent='';previewUrl=URL.createObjectURL(file);$('bannerPreview').src=previewUrl;$('bannerPreview').hidden=false;};
$('bannerDialog').addEventListener('close',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;$('bannerForm').reset();});
$('bannerForm').onsubmit=async event=>{event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]');button.disabled=true;$('bannerError').textContent='';try{let imageUrl=form.elements.imageUrl.value;const file=form.elements.photo.files[0];if(file)imageUrl=await uploadAdminImage(file);if(!imageUrl)throw new Error('اختر صورة للشريحة');if(!safeImage(imageUrl))throw new Error('صورة غير صالحة');const data={imageUrl,sortOrder:Number(form.elements.sortOrder.value),rentType:form.elements.rentType.value,enabled:form.elements.enabled.checked};for(const key of ['titleAr','titleEn','subtitleAr','subtitleEn'])data[key]=form.elements[key].value.trim();const id=form.elements.id.value;await api('/admin/banners'+(id?'/'+encodeURIComponent(id):''),{method:id?'PUT':'POST',data});$('bannerDialog').close();toast('تم حفظ الشريحة');await refresh();}catch(error){$('bannerError').textContent=friendly(error);}finally{button.disabled=false;}};
$('agentForm').onsubmit=async event=>{event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]');button.disabled=true;$('agentError').textContent='';try{await api('/admin/agents',{method:'POST',data:{name:form.elements.name.value.trim(),email:form.elements.email.value.trim(),password:form.elements.password.value,shift:form.elements.shift.value,role:'support'}});form.elements.password.value='';$('agentDialog').close();toast('تم إنشاء حساب الدعم');await refresh();}catch(error){$('agentError').textContent=friendly(error);}finally{button.disabled=false;}};$('agentDialog').addEventListener('close',()=>$('agentForm').reset());
function exportData(tab,list=selectedData(tab)){if(!list.length){toast('لا توجد بيانات للتصدير');return;}const keys={periods60:['الفترة','البداية','الطلبات','المعلّقة','المكتملة','الملغاة'],interest60:['city','n'],regions:['region','total','cancelled','completed'],apartments:['id','title','city','housingCategory','listingType','studentGender','university','currentResidents','studentCapacity','roomCapacity','availableBeds','semesterPrice','academicYearPrice','semesterMonths','academicYearMonths','monthlyPrice','reviewStatus','reviewReason','isVerified','isFeatured','isAvailable'],bookings:['id','apartmentTitle','tenantName','totalAmount','status','startDate','endDate'],users:['name','email','phone','role','status','kycStatus'],identity:['name','email','documentType','kycStatus'],support:['id','subject','userName','status','assignedAgentName'],banners:['titleAr','titleEn','rentType','sortOrder','enabled'],requests:['id','userId','kind','createdAt'],agents:['name','email','status']}[tab];const cell=value=>{let text=String(value??'');if(/^[\s\u0000-\u001f]*[=+@\-]/.test(text)||/^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};const csv='\uFEFF'+[keys.map(cell).join(','),...list.map(item=>keys.map(key=>cell(item[key])).join(','))].join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='makanak-'+tab+'-'+new Date().toISOString().slice(0,10)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('تم تنزيل البيانات');}
async function websiteEditor(slug='about'){
 const [defaults,{pages}]=await Promise.all([
  fetch('/content.json?v=61',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('تعذر تحميل الصفحات');return r.json();}),
  api('/admin/pages')
 ]);
 const render=key=>{
  const p={...defaults[key],...pages[key]};
  const store=key==='download';
  showDetail('صفحات الموقع',`<div class="staff-compose company60 web61">
  <label>الصفحة<select id="webSlug">${Object.entries(defaults).map(([v,o])=>`<option value="${esc(v)}" ${v===key?'selected':''}>${esc(o.name)}</option>`).join('')}</select></label>
  <a href="/${encodeURI(key)}/" target="_blank" rel="noopener">افتح الصفحة الحالية ↗</a>
  <label>العنوان<input id="webTitle" maxlength="72" value="${esc(p.title)}"></label>
  <label>المقدمة<textarea id="webIntro" maxlength="300" rows="4">${esc(p.intro)}</textarea></label>
  <label>نص إضافي أو إعلان للزوّار (اختياري)<textarea id="webNote" maxlength="1200" rows="5">${esc(p.note)}</textarea></label>
  ${store?`<label>رابط App Store الرسمي<input dir="ltr" id="webIOS" type="url" value="${esc(p.ios)}"></label>
  <label>رابط Google Play الرسمي<input dir="ltr" id="webAndroid" type="url" value="${esc(p.android)}"></label>
  <small>استخدم رابط المتجر المباشر بدون رموز تتبع. سيختفي زر المتجر عند ترك الرابط فارغًا.</small>`:''}
  <div class="staff-tools">${btn('معاينة ونشر','webPublish',p.revision||0,'primary')}${btn('استرجاع النص الأصلي','webDefault')}</div>
  <small>المقدمة الرئيسية من «الموقع وقائمة الانتظار». تعديل النص هنا لا يغيّر ملف PDF.</small></div>`,'موقع مكانك');
  $('webSlug').onchange=()=>render($('webSlug').value);
  const reset=document.querySelector('[data-action="webDefault"]');
  reset.onclick=event=>{
   event.stopPropagation();
   $('webTitle').value=defaults[key].title;$('webIntro').value=defaults[key].intro;$('webNote').value='';
  };
 };
 render(Object.hasOwn(defaults,slug)?slug:'about');
}
async function websiteInbox(offset=0){
 const x=await api('/admin/web-inbox?offset='+offset);
 if(offset&&!x.items.length)return websiteInbox(0);
 const labels={support:'الدعم',owners:'الملّاك',privacy:'الخصوصية',careers:'الوظائف',partners:'الشراكات',media:'الإعلام'};
 showDetail('رسائل الموقع',`<div class="staff-compose company60 web61" data-offset="${offset}">
 <h3>الجديدة ${num(x.unread)} · الكل ${num(x.total)}</h3>
 <small>رسائل نموذج التواصل · تُحذف بعد ٩٠ يومًا. تغيير الحالة لا يرسل بريدًا للزائر.</small>
 ${x.items.map(m=>`<article class="letter">
 <strong>${esc(labels[m.topic])} · ${esc(m.sender)} · ${({new:'جديدة',read:'مقروءة',closed:'مغلقة'})[m.state]}</strong>
 <small>${new Date(m.created).toLocaleString('ar-EG',{timeZone:'Africa/Cairo'})}</small>
 <a dir="ltr" href="mailto:${encodeURIComponent(m.email)}">${esc(m.email)}</a><p>${esc(m.message)}</p>
 <div class="staff-tools">${m.state==='new'?btn('تمت القراءة','webRead',m.id):''}
 ${m.state==='closed'?btn('إعادة فتح','webNew',m.id):btn('إغلاق الطلب','webClose',m.id)}
 ${btn('حذف','webDelete',m.id)}</div></article>`).join('')||'<p>مفيش رسائل حتى الآن.</p>'}
 <div class="staff-tools">${offset?btn('السابق','webInbox',offset-15):''}${offset+15<x.total?btn('التالي','webInbox',offset+15):''}</div></div>`,'موقع مكانك');
}
async function openCompany(offset=0){
 const x=await api('/admin/site?offset='+offset);
 if(offset>0&&!x.contacts.length)return openCompany(0);
 const maximum=Math.max(1,...x.days.map(row=>row.count));
 const date=value=>new Date(value).toLocaleDateString('ar-EG',{day:'numeric',month:'numeric',timeZone:'Africa/Cairo'});
 showDetail('الموقع وقائمة الانتظار',`<div class="staff-compose company60">
 <div class="ops-grid">${[['مسجّلين في الانتظار',x.total],['منهم طلاب',x.students],['ملّاك مؤسسون',x.founders],['طلبات حجز معلّقة لأكثر من يوم',x.pendingDay]].map(([key,value])=>'<div>'+key+'<b>'+num(value)+'</b></div>').join('')}</div>
 <h3>طلبات الحجز خلال آخر أسبوع</h3>
 <div class="trend60" dir="ltr">${x.days.map(day=>`<div><b>${num(day.count)}</b><meter aria-label="${date(day.day)}" min="0" max="${maximum}" value="${day.count}"></meter><small>${date(day.day)}</small></div>`).join('')}</div>
 <details><summary>تحرير مقدمة الموقع</summary>
 <label>العنوان<input id="headline60" maxlength="48" value="${esc(x.headline)}"></label>
 <label>الوصف<textarea id="intro60" rows="4" maxlength="180">${esc(x.intro)}</textarea></label>
 ${btn('معاينة ونشر','publish60')}</details>
 <h3>أعلى المناطق في قائمة الانتظار</h3>
 <p>${x.regions.map(row=>esc(row.city)+' ('+num(row.n)+')').join(' · ')||'مفيش تسجيلات حتى الآن'}</p>
 <h3>طلبات إشعار الإطلاق</h3><small>البريد لإشعار الإطلاق فقط. الحذف التلقائي بعد ٩٠ يومًا. لم يتم إرسال أي رسائل.</small>
 ${x.contacts.map(c=>`<article><div><bdi>${esc(c.email)}</bdi><br><small>${esc(c.city)} · ${c.category==='students'?'طلاب':'سكن عام'} · ${date(c.joined)}</small></div>${btn('حذف','remove60',c.id)}</article>`).join('')}
 <div>${offset?btn('السابق','company60',offset-25):''} ${offset+25<x.total?btn('التالي','company60',offset+25):''} ${x.regions.length?btn('تصدير ملخص أعلى المناطق','summary60'):''}</div></div>`,'بيانات مباشرة من موقع مكانك');
}
async function action(name,id,element){const encoded=encodeURIComponent(id);switch(name){
 case 'logout':await logout();break;
 case 'export':exportData(element.dataset.list);break;
 case 'studentHousing':document.querySelector('.list-filter[data-list=apartments]').value='student_pending';await switchTab('apartments');break;
 case 'addBanner':editBanner();break;
 case 'editBanner':editBanner(id);break;
 case 'toggleBanner':{const b=find('banners',id);await mutation('/admin/banners/'+encoded,'PUT',{...b,enabled:!b.enabled});break;}
 case 'deleteBanner':if(await ask('حذف الشريحة؟','هتتشال الشريحة من الصفحة الرئيسية في التطبيق.'))await mutation('/admin/banners/'+encoded,'DELETE');break;
 case 'addAgent':{
 const filter=document.querySelector('.list-filter[data-list="users"]');if(filter)filter.value='all';
 await switchTab('users');toast('ابحث عن حساب الموظف المسجّل كمستأجر واضغط منح صلاحية الدعم');break;}
 case 'duty':await mutation('/admin/agents/'+encoded+'/toggle-duty');break;
 case 'agent':{const a=find('agents',id);showDetail(a.name,`<div class="form-grid"><label>الشيفت<select id="agentShift">${Object.entries(shiftLabels).map(([key,label])=>`<option value="${key}" ${a.shift===key?'selected':''}>${label}</option>`).join('')}</select></label></div><div class="dialog-actions">${btn('حفظ الشيفت','saveShift',id,'primary')}</div>`,'إدارة فريق الدعم');break;}
 case 'saveShift':{const a=find('agents',id);await mutation('/admin/agents/'+encoded+'/shift','PUT',{shift:$('agentShift').value,isOnDuty:a.isOnDuty});$('detailDialog').close();break;}
 case 'approveApartment':case 'rejectApartment':{const a=find('apartments',id);if(!a||a.reviewStatus!=='pending')throw new Error('حدّث الصفحة وراجع العقار الحالي');const approve=name==='approveApartment';if(approve&&!await inspectListingImages(a))return;const reason=$('apartmentReviewReason')?.value.trim()||'';if(!approve&&!reason)throw new Error('اكتب سبب الرفض عشان يعرف المالك المطلوب تعديله');if(await ask(approve?'الموافقة على نشر العقار؟':'رفض نشر العقار؟',approve?'سيظهر العقار للمستأجرين إذا كان متاحًا، وسيصل القرار للمالك.':'سيظل العقار مخفيًا، وسيصل سبب الرفض للمالك.')){await mutation('/admin/apartments/'+encoded+'/review','PUT',{status:approve?'approved':'rejected',reason,revision:a.reviewRevision});$('detailDialog').close();}break;}
 case 'verifyApartment':await mutation('/admin/apartments/'+encoded+'/toggle-verify');break;
 case 'featureApartment':await mutation('/admin/apartments/'+encoded+'/toggle-feature');break;
 case 'deleteApartment':if(await ask('سحب العقار من العرض؟','يوقف عرض العقار ويمنع الحجوزات الجديدة. تظل الحجوزات والعقود السابقة محفوظة ولا تُلغى أو تُرد أموالها بهذا الإجراء.')){await mutation('/admin/apartments/'+encoded,'DELETE');$('detailDialog').close();}break;
 case 'apartment':{const a=find('apartments',id);showDetail(a.title,`<div class="detail-photos">${(a.images||[]).filter(safeImage).map(url=>`<img src="${safeImage(url)}" alt="صورة العقار">`).join('')}</div>${a.videoUrl?.startsWith(new URL(devBase).origin+'/storage/v1/object/public/makanak-tours/') ? '<video controls preload="metadata" style="max-width:100%" src="'+esc(a.videoUrl)+'"></video>' : apartmentVideo(a.videoUrl)}
 ${Array.isArray(a.pin)?'<a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps?q='+encodeURIComponent(a.pin.join(','))+'">موقع العقار الدقيق للإدارة</a>':''}
 <p>راجع الصور والفيديو وتأكد من عدم وجود رقم أو رمز تواصل قبل الاعتماد.</p><div class="detail-grid">${detail('المدينة',a.city)}${detail('العنوان',a.address)}${detail('المالك',a.ownerName)}${detail('معرّف المالك',a.ownerId)}${detail('هاتف الإدارة',a.contactPhone)}${detail('حالة النشر',a.reviewStatus==='pending'?'قيد المراجعة':a.reviewStatus==='rejected'?'مرفوض':'معتمد')}${detail('وقت الإرسال',date(a.submittedAt))}${detail('سعر الإقامة',listingPrice(a))}${a.housingCategory==='students'?'':detail('الإيجار اليومي',money(a.dailyPrice))}${a.housingCategory==='students'?detail('نوع سكن الطلاب',a.listingType==='bed'?'سرير في غرفة مشتركة':'شقة كاملة')+detail('السكن مخصص لـ',a.studentGender==='female'?'طالبات':'طلاب')+detail('الجامعة',a.university||'—')+detail('عدد الطلاب المقيمين',num(a.currentResidents))+detail('سعة السكن',num(a.studentCapacity))+(a.listingType==='bed'?detail('أسرّة الغرفة',num(a.roomCapacity))+detail('الأسرّة المعروضة',num(a.availableBeds)):'')+detail('سعر الترم',money(a.semesterPrice))+detail('سعر السنة الدراسية',money(a.academicYearPrice))+detail('شهور الترم',num(a.semesterMonths))+detail('شهور السنة الدراسية',num(a.academicYearMonths)):''}${detail('المساحة',num(a.area)+' م²')}${detail('الإتاحة',a.isAvailable?'متاح':'غير متاح')}</div><p>${esc(a.description||'')}</p>${a.reviewReason?'<div class="notice"><strong>سبب الرفض</strong><p>'+esc(a.reviewReason)+'</p></div>':''}${a.reviewStatus==='pending'?'<div class="notice"><p>العقار غير ظاهر للمستأجرين. راجع التفاصيل والصور والفيديو وبيانات المالك قبل اتخاذ القرار.</p></div><label>سبب الرفض (مطلوب عند الرفض)<textarea id="apartmentReviewReason" maxlength="1000" rows="3" placeholder="وضح للمالك ما يحتاج إلى تعديل…"></textarea></label><div class="dialog-actions">'+btn('موافقة ونشر','approveApartment',id,'primary')+btn('رفض مع السبب','rejectApartment',id,'subtle danger')+'</div>':''}<div class="dialog-actions">${btn('حذف العقار','deleteApartment',id,'subtle danger')}</div>`,'تفاصيل العقار');break;}
 case 'booking':{const b=find('bookings',id);showDetail(b.apartmentTitle,`<div class="detail-grid">${detail('رقم الحجز',b.id)}${detail('الحالة',b.status)}${detail('المستأجر',b.tenantName)}${detail('نوع الإيجار',b.periodType)}${detail('بداية الإقامة',date(b.startDate))}${detail('نهاية الإقامة',date(b.endDate))}${detail('إيجار المدة بالكامل',money(b.totalAmount))}${monthlyDetails(b)}${detail('العمولة',money(b.commissionAmount))}${detail('التأمين',money(b.securityDeposit))}${detail(b.listingType==='bed'?'عدد الأسرّة':'عدد النزلاء',num(b.guests))}</div><p class="form-hint">هذه تفاصيل الطلب المسجل؛ لا تمثل تأكيد سداد.</p>`,'تفاصيل الحجز');break;}
 case 'badges':{
 const u=find('users',id);
 if(!u||u.role!=='owner')return;
 showDetail(u.name,`<p>الشارتين مستقلّتين وبيظهروا في تفاصيل العقار. شارة الثقة قرار الإدارة بعد المراجعة.</p><div class="staff-tools">
 ${btn(u.trustedOwner?'سحب #مالك موثوق':'منح #مالك موثوق','trusted',id)}
 ${btn(u.founderNo?'سحب #مالك مؤسّس رقم '+num(u.founderNo):'منح #مالك مؤسّس','founder',id)}
 </div><p>حد المؤسسين ١٠٠ مالك. سحب الشارة بيفرّغ الرقم وبيوقف منحها التلقائي للمالك ده.</p>`,'شارات المالك');break;
 }
 case 'toggleSupport':case 'trusted':case 'founder':{
 const u=find('users',id),team=name==='toggleSupport';
 if(!u||adminUser?.role!=='admin')return;
 const enabled=!(team?u.supportAccess:name==='trusted'?u.trustedOwner:u.founderNo);
 if(enabled&&u.status!=='active'){toast('فعّل الحساب الأول',true);return;}
 if(!await ask(element.textContent+'؟',u.name+' · '+(team?'الصلاحية بتسمح بقراءة كل تذاكر الدعم والرد عليها وتغيير حالتها.':'التعديل هيظهر على كل عقارات المالك.')))return;
 await api(team?'/admin/team-access':'/admin/owner-tag',{method:'POST',data:{uid:id,enabled,tag:name}});
 $('detailDialog').close();await refresh();toast('تم حفظ التعديل');break;
 }
 case 'disputes59':{
 const rows=await api('/admin/disputes');
 const types={absence:'عدم حضور',condition:'مخالفة الوصف',other:'شكوى حجز'};
 showDetail('نزاعات الحجوزات',rows.length?rows.map(r=>`<article class="case59"><strong>${esc(types[r.category]||'نزاع')} · ${esc(r.name)}</strong><p>${esc(r.details)}</p><small>حجز ${esc(r.stay)} · ${date(r.opened)}</small>${r.decision?'<p>القرار · '+esc(r.decision)+'</p>':'<textarea maxlength="500" placeholder="قرار الإدارة لمقدّم الشكوى" aria-label="قرار الإدارة"></textarea>'+btn('إبلاغ صاحب الشكوى وإغلاقها','resolve59',r.id)}</article>`).join(''):'لا توجد شكاوى حجز حالية','المفتوح أولًا · آخر ١٠٠ شكوى');break;
 }
 case 'resolve59':{
 const details=element.closest('article').querySelector('textarea').value.trim();
 if(details.length<3){toast('اكتب القرار الأول',true);return;}
 if(!await ask('إرسال القرار وإغلاق الشكوى؟',details))return;
 await api('/admin/disputes',{method:'POST',data:{id,details}});
 $('detailDialog').close();toast('تم إبلاغ مقدّم الشكوى. حالة الحجز لم تتغير.');break;
 }
 case 'reports60':{
 const generation=sessionGeneration;
 const {bookingReport:rows}=await api('/admin/overview');
 if(generation!==sessionGeneration||currentTab!=='tools')return;
 if(!rows?.length){toast('تعذّر تحميل التقرير. جرّب مرة تانية.',true);return;}
 state.stats={...state.stats,bookingReport:rows};
 const months=rows.filter(r=>r.kind==='month').reverse();
 showDetail('حجوزات آخر ٦ شهور',`<div class="staff-compose company60">
 <p>الطلبات حسب تاريخ إنشائها بتوقيت القاهرة وحالتها الحالية. يشمل الإجمالي المقبول والنشط والمرفوض أيضًا.</p>
 ${months.map(r=>`<article><div><b>${esc(r.day.slice(0,7))}</b><br><small>${num(r.pending)} معلّقة · ${num(r.completed)} مكتملة · ${num(r.cancelled)} ملغاة</small></div><strong>${num(r.requests)} طلب</strong></article>`).join('')}
 ${btn('تنزيل التقرير اليومي والشهري (CSV)','periods60')}</div>`,'حسب تاريخ إنشاء الطلب');
 break;
 }
 case 'periods60':{
 const rows=state.stats?.bookingReport;
 if(!rows?.length){toast('تعذّر تحميل التقرير',true);return;}
 exportData('periods60',rows.map(r=>({'الفترة':r.kind==='day'?'يوم':'شهر','البداية':r.day,'الطلبات':r.requests,'المعلّقة':r.pending,'المكتملة':r.completed,'الملغاة':r.cancelled})));
 break;
 }
 case 'webEdit':await websiteEditor();break;
 case 'webPublish':{
  const slug=$('webSlug').value,title=$('webTitle').value.trim(),intro=$('webIntro').value.trim(),note=$('webNote').value.trim();
  const ios=$('webIOS')?.value.trim()||'',android=$('webAndroid')?.value.trim()||'';
  if(title.length<3||intro.length<8){toast('اكتب ٣ حروف على الأقل للعنوان و٨ للمقدمة',true);return;}
  if((ios&&!/^https:\/\/apps\.apple\.com\/(?:[a-z]{2}\/)?app\/(?:[^/?#\s]+\/)?id\d+$/.test(ios))||
   (android&&!/^https:\/\/play\.google\.com\/store\/apps\/details\?id=[a-zA-Z0-9_.]{3,160}$/.test(android))){
   toast('راجع روابط المتاجر الرسمية واحذف معلومات التتبع',true);return;
  }
  if(!await ask('نشر على صفحة '+$('webSlug').selectedOptions[0].text+'؟',[title,intro,note,ios,android].filter(Boolean).join('\n')))return;
  try{
   await api('/admin/pages',{method:'POST',data:{slug,title,intro,note,ios,android,revision:Number(id)}});
  }catch(error){
   if(error.status===409){toast('حصل تعديل تاني. افتح الصفحة من جديد وراجع آخر نسخة.',true);return;}
   throw error;
  }
  toast('تم نشر الصفحة');$('detailDialog').close();break;
 }
 case 'webInbox':await websiteInbox(Number(id)||0);break;
 case 'webRead':case 'webNew':case 'webClose':case 'webDelete':{
  const offset=Number(document.querySelector('.web61').dataset.offset);
  if(name==='webDelete'&&!await ask('حذف الرسالة؟','هيتم حذف الرسالة وبيانات التواصل نهائيًا.'))return;
  await api('/admin/web-inbox',{method:'POST',data:{id,state:({webRead:'read',webNew:'new',webClose:'closed',webDelete:'delete'})[name]}});
  await websiteInbox(offset);break;
 }
 case 'company60':await openCompany(Number(id)||0);break;
 case 'summary60':exportData('interest60',(await api('/admin/site')).regions);break;
 case 'remove60':{
 if(!await ask('حذف طلب الانتظار؟','هيتم مسح بيانات الطلب نهائيًا من القائمة.'))return;
 await api('/admin/waitlist/remove',{method:'POST',data:{id}});
 await openCompany();break;
 }
 case 'publish60':{
 const headline=$('headline60').value.trim(),intro=$('intro60').value.trim();
 if(headline.length<4||intro.length<8){toast('اكتب ٤ حروف على الأقل للعنوان و٨ للوصف',true);return;}
 if(!await ask('نشر التعديل على الموقع؟',headline+' · '+intro))return;
 await api('/admin/site',{method:'POST',data:{headline,intro}});
 toast('تم نشر مقدمة الموقع');$('detailDialog').close();break;
 }
 case 'launch59':{
 const x=await api('/admin/launch');
 const fields={areas:'المدن والمحافظات المقترحة',universities:'الجامعات المقترحة',terms:'ملحق شروط الاستخدام',privacy:'ملحق سياسة الخصوصية'};
 showDetail('التشغيل والإصدارات',`<div class="staff-compose">
 <div class="ops-grid">${[['زوار العقارات اليوم',x.active],['أخطاء الخدمة خلال ٧ أيام',x.errors],['نزاعات مفتوحة',x.cases],['إلغاء المالك',x.hostCancellations],['إلغاء المستأجر',x.guestCancellations]].map(([k,v])=>'<div>'+k+'<b>'+num(v)+'</b></div>').join('')}</div>
 <label>أقل إصدار مسموح من بيلد ٥٩ فأحدث · صفر للتعطيل<input type="number" min="0" max="999999" id="minimum59" value="${Number(x.minimum)}"></label>
 <small>اكتب كل اقتراح في سطر مستقل. الإضافات القانونية تظهر داخل صفحة الشروط عند التشغيل التالي.</small>
 ${Object.entries(fields).map(([k,label])=>`<label>${label}<textarea rows="4" maxlength="3000" id="${k}59">${esc(x[k]||'')}</textarea></label>`).join('')}
 ${btn('مراجعة وحفظ','save59')}</div>`);break;
 }
 case 'save59':{
 const input=$('minimum59');
 if(!input.value||!input.checkValidity()){toast('اكتب رقم إصدار صحيح',true);return;}
 const data={minimum:Number(input.value)};
 for(const k of ['areas','universities','terms','privacy'])data[k]=$(k+'59').value.trim();
 if(!await ask('تطبيق الإعدادات على مستخدمي مكانك؟',data.minimum>59?'ده هيمنع فتح نسخة ٥٩. تأكد إن التحديث متوفر.':'هيتم حفظ الإعدادات والنصوص المنشورة.'))return;
 await api('/admin/launch',{method:'POST',data});$('detailDialog').close();toast('تم الحفظ');break;
 }
 case 'history58':{
 const rows=await api('/admin/history');
 const titles={trusted_grant:'منح الثقة',trusted_remove:'سحب الثقة',founder_grant:'منح مؤسّس',founder_remove:'سحب مؤسّس',support_grant:'منح الدعم',support_remove:'سحب الدعم',announce:'تنبيه جماعي'};
 showDetail('آخر ١٠٠ إجراء',table(['المسؤول','الإجراء','المرجع','التوقيت'],rows.map(x=>`<tr><td>${esc(x.staff)}</td><td>${esc(titles[x.action]||x.action)}</td><td>${esc(x.subject)}</td><td>${date(x.happened)} · ${time(x.happened)}</td></tr>`)));break;
 }
 case 'regions58':case 'download58':{
 const rows=await api('/admin/regions');
 if(name==='download58'){exportData('regions',rows);break;}
 showDetail('الحجوزات حسب المحافظة أو المدينة',btn('تنزيل CSV لبرنامج Excel','download58')+table(['المنطقة','الحجوزات','الملغاة','المكتملة'],rows.map(x=>`<tr><td>${esc(x.region)}</td><td>${num(x.total)}</td><td>${num(x.cancelled)}</td><td>${num(x.completed)}</td></tr>`)));break;
 }
 case 'compose58':showDetail('تنبيه داخل التطبيق',`<div class="staff-compose"><label>المستلمون<select id="audience58"><option value="founder">المؤسسون</option><option value="owner">الملاك</option><option value="tenant">المستأجرون</option><option value="all">كل المستخدمين النشطين</option></select></label><label>نص التنبيه<textarea id="message58" rows="4" maxlength="240"></textarea></label>${btn('مراجعة قبل الإرسال','send58')}</div>`);break;
 case 'send58':{
 const group=$('audience58').value,message=$('message58').value.trim();
 if(message.length<3){toast('اكتب نص التنبيه الأول',true);return;}
 if(!await ask('إرسال إلى '+$('audience58').selectedOptions[0].text+'؟',message))return;
 const result=await api('/admin/announce',{method:'POST',data:{group,message}});
 $('detailDialog').close();toast('عدد المستلمين '+num(result.count));break;
 }
 case 'user':{const u=find('users',id);showDetail(u.name,`<div class="detail-grid">${detail('البريد الإلكتروني',u.email)}${detail('الهاتف',u.phone)}${detail('نوع الحساب',roles[u.role])}${u.founderNo?detail('★ مالك مؤسّس',num(u.founderNo)+' من ١٠٠'):''}${detail('تاريخ الانضمام',date(u.createdAt))}${detail('حالة الهوية',kycLabels[u.kycStatus]||kycLabels.notSubmitted)}</div>`,'حساب المستخدم');break;}
 case 'identity':await reviewIdentity(id);break;
 case 'approveOwner':case 'rejectOwner':{const approve=name==='approveOwner';if(await ask(approve?'اعتماد حساب المالك؟':'تعليق حساب المالك؟',approve?'هتتفعل صلاحيات المالك لإدارة عقاراته. هذه خطوة منفصلة عن مراجعة الهوية.':'هتتوقف صلاحيات حساب المالك لحين مراجعته.'))await mutation('/admin/users/'+encoded+(approve?'/approve':'/reject'));break;}
 case 'approveIdentity':case 'rejectIdentity':{const approve=name==='approveIdentity',u=find('users',id);if(!adminToken||adminUser?.role!=='admin'||u?.kycStatus!=='pending')throw new Error('الطلب متاح للعرض فقط');const activate=approve&&u?.role==='owner'&&u.status==='pending_approval';if(await ask(activate?'اعتماد المستندات وتفعيل المالك؟':approve?'اعتماد المراجعة اليدوية؟':'رفض المستندات؟',approve?(activate?'بعد مراجعة المستندات يدويًا، هيتفعّل حساب المالك لإدارة عقاراته.':'تأكد من وضوح وصحة المستندات.')+' هذا القرار لا يمثل مطابقة مع سجلات حكومية.':'هيقدر المستخدم يقدم مستندات جديدة لإعادة المراجعة.')){await saveIdentityReview(id,approve);}break;}
 case 'ticket':await openTicket(id);break;
 case 'backTickets':rememberTicketDraft();selectedTicketId=null;ticketLoadVersion++;renderList('support');break;
 case 'ticketToggle':await api('/support/tickets/'+encoded+'/status',{method:'PATCH',data:{status:element.dataset.status}});toast(element.dataset.status==='closed'?'تم إغلاق المحادثة':'تم فتح المحادثة');await openTicket(id);await refresh();break;
 case 'banUser':case 'unbanUser':case 'deleteUser':{const u=find('users',id);if(!u||u.role==='admin')return;const removing=name==='deleteUser';showDetail(removing?'حذف حساب '+u.name:name==='banUser'?'حظر حساب '+u.name:'رفع الحظر عن '+u.name,`<form id="accountModerationForm" data-id="${esc(id)}" data-mode="${name}"><p>${removing?'يحذف بيانات الدخول والمحادثات والملفات الشخصية. سجلات الحجوزات والعقود السابقة محفوظة مشفرة. الحساب الذي له حجوزات غير مغلقة يحتاج إنهاءها أولًا.':name==='banUser'?'يوقف تسجيل الدخول والجلسات الحالية وإتاحة عقارات المالك فورًا.':'يتيح تسجيل دخول جديد ويحافظ على حالة اعتماد المالك السابقة.'}</p><label>سبب القرار<textarea name="reason" required minlength="3" maxlength="500" rows="2"></textarea></label>${removing?'<label>اكتب البريد الإلكتروني للحساب لتأكيد الحذف<input name="confirmationEmail" type="email" required dir="ltr" autocomplete="off"></label>':''}<p class="form-error" role="alert"></p><div class="dialog-actions"><button type="submit" class="button ${removing?'danger-primary':'primary'}">${removing?'حذف الحساب نهائيًا':name==='banUser'?'تأكيد الحظر':'رفع الحظر'}</button><button type="button" class="button subtle" data-close="detailDialog">إلغاء</button></div></form>`,'إدارة الحساب؛ للمدير فقط');break;}
 case 'openPlatformReset':{const summary=await api('/admin/security');resetChallenge=null;$('platformResetForm').reset();$('platformResetForm').elements.code.required=false;$('platformResetForm').elements.confirmation.required=false;$('resetVerification').hidden=true;$('resetError').textContent='';$('resetCounts').innerHTML=[['المستخدمون',summary.users],['العقارات',summary.apartments],['الحجوزات',summary.bookings],['محادثات الدعم',summary.tickets]].map(([label,count])=>`<div><strong>${num(count)}</strong><span>${label}</span></div>`).join('');$('resetStepMessage').textContent='سيُرسل كود إلى '+summary.recipient+'. حساب المدير والنسخ الاحتياطية محفوظان.';$('resetSubmit').textContent='طلب كود التأكيد';$('platformResetDialog').showModal();break;}
 case 'ticketStatus':await api('/support/tickets/'+encoded+'/status',{method:'PATCH',data:{status:$('ticketStatus').value}});toast('تم تحديث الحالة');await openTicket(id);await refresh();break;
 case 'ticketAssign':if(!$('ticketAgent').value)throw new Error('اختر موظفًا متاحًا');await api('/support/tickets/'+encoded+'/transfer',{method:'PATCH',data:{targetAgentId:$('ticketAgent').value}});toast('تم إسناد التذكرة');await openTicket(id);await refresh();break;
 case 'request':{const r=find('requests',id);showDetail(kindLabels[r.kind]||'طلب خدمة',`<div class="detail-grid">${detail('المستخدم',r.userId)}${detail('تاريخ الطلب',date(r.createdAt))}${r.kind==='financing'?detail('قيمة الإيجار',money(r.data.totalRent))+detail('عدد الشهور',num(r.data.months)):detail('الملاحظات',r.data.notes||r.data.message||'—')}</div>${r.kind==='financing'?'<div class="notice"><p>هذا طلب اهتمام بالتمويل، وليس موافقة ائتمانية.</p></div>':''}<label>حالة المتابعة<select id="requestStatus">${Object.entries(requestLabels).map(([key,label])=>`<option value="${key}" ${key===r.data.status?'selected':''}>${label}</option>`).join('')}</select></label><div class="dialog-actions">${btn('حفظ المتابعة','saveRequest',id,'primary')}</div>`,'متابعة الطلب');break;}
 case 'saveRequest':await mutation('/requests/'+encoded+'/status','PATCH',{status:$('requestStatus').value});$('detailDialog').close();break;
}}
document.addEventListener('click',async event=>{const close=event.target.closest('[data-close]');if(close){$(close.dataset.close).close();return;}const theme=event.target.closest('button[data-theme]');if(theme){setTheme(theme.dataset.theme);savePreference('theme',theme.dataset.theme);return;}const nav=event.target.closest('[data-tab]');if(nav){if(nav.dataset.dispute){try{await action('disputes59','',nav);}catch(error){toast(friendly(error),true);}return;}
 if(nav.dataset.filter){
  if(nav.dataset.tab==='support'&&selectedTicketId){
   rememberTicketDraft();selectedTicketId=null;ticketLoadVersion++;
  }
  const section=$('page-'+nav.dataset.tab);
  section.querySelector('.list-search').value='';
  section.querySelector('.list-filter').value=nav.dataset.filter;
 }
 await switchTab(nav.dataset.tab);if(nav.dataset.ticket&&adminToken&&currentTab==="support"){try{await openTicket(nav.dataset.ticket);}catch(error){toast(friendly(error),true);}}if(nav.dataset.property){try{await action('apartment',nav.dataset.property,nav);}catch(error){toast(friendly(error),true);}}return;}const button=event.target.closest('[data-action]');if(!button||button.disabled)return;button.disabled=true;try{await action(button.dataset.action,button.dataset.id||'',button);}catch(error){toast(friendly(error),true);}finally{button.disabled=false;}});
document.addEventListener('submit',async event=>{if(event.target.id!=='ticketReply')return;event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]');button.disabled=true;try{await api('/support/tickets/'+encodeURIComponent(form.dataset.id)+'/messages',{method:'POST',data:{text:form.elements.text.value.trim()}});ticketDrafts.delete(form.dataset.id);form.elements.text.value='';await openTicket(form.dataset.id);toast('تم إرسال الرد');await refresh();}catch(error){form.querySelector('.form-error').textContent=friendly(error);}finally{button.disabled=false;}});
window.addEventListener('unhandledrejection',event=>{event.preventDefault();toast(friendly(event.reason),true);});

document.addEventListener('submit',async event=>{if(event.target.id!=='accountModerationForm')return;event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]'),mode=form.dataset.mode;button.disabled=true;form.querySelector('.form-error').textContent='';try{const result=await api('/admin/users/'+encodeURIComponent(form.dataset.id)+(mode==='deleteUser'?'':mode==='banUser'?'/ban':'/unban'),{method:mode==='deleteUser'?'DELETE':'PUT',data:{reason:form.elements.reason.value,confirmationEmail:form.elements.confirmationEmail?.value}});$('detailDialog').close();toast(result.message);await refresh();}catch(error){form.querySelector('.form-error').textContent=friendly(error);}finally{button.disabled=false;}});
$('platformResetDialog').addEventListener('close',()=>{resetChallenge=null;$('platformResetForm').reset();});
$('platformResetForm').onsubmit=async event=>{event.preventDefault();const form=event.target,button=$('resetSubmit');button.disabled=true;$('resetError').textContent='';try{if(!resetChallenge){const result=await api('/admin/security/reset/request',{method:'POST'});resetChallenge=result.challengeToken;$('resetVerification').hidden=false;form.elements.code.required=true;form.elements.confirmation.required=true;$('resetStepMessage').textContent='الكود أُرسل إلى '+result.recipient+' وصالح لمدة ٥ دقائق. لا تشاركه مع أي شخص.';button.textContent='حذف جميع بيانات التشغيل';form.elements.code.focus();}else{const result=await api('/admin/security/reset/confirm',{method:'POST',timeoutMs:120000,data:{challengeToken:resetChallenge,code:form.elements.code.value,confirmation:form.elements.confirmation.value}});resetSession();toast(result.message);}}catch(error){$('resetError').textContent=friendly(error);}finally{button.disabled=false;}};



document.addEventListener('submit',async event=>{if(event.target.id!=='ticketNote')return;event.preventDefault();const form=event.target,button=form.querySelector('button');button.disabled=true;try{await api('/support/tickets/'+encodeURIComponent(form.dataset.id)+'/notes',{method:'POST',data:{text:form.elements.text.value.trim()}});ticketDrafts.delete(form.dataset.id+':note');form.elements.text.value='';toast('تم حفظ الملاحظة الداخلية');await openTicket(form.dataset.id);}catch(error){form.querySelector('.form-error').textContent=friendly(error);}finally{button.disabled=false;}});

async function openAdminSession(data){const form=$('loginForm');if(data.role!=='admin'){
 const response=await fetch(devBase+'/admin/access',{headers:{Authorization:'Bearer '+data.token},cache:'no-store',redirect:'error'});
 if(!response.ok||!(await response.json()).support)throw new Error('الحساب ده مش ضمن فريق الإدارة أو الدعم');
 data.role='support';
}
$('appShell').classList.toggle('support-only',data.role==='support');
$('adminRole').textContent=data.role==='support'?'فريق الدعم':'حساب إدارة';
adminToken=data.token;adminUser={uid:data.uid,name:data.name,email:data.email,role:data.role};form.password.value='';$('loginScreen').hidden=true;$('appShell').hidden=false;$('adminName').textContent=data.name||'مدير المنصة';$('adminInitial').textContent=$('topbarInitial').textContent=(data.name||'م').trim().slice(0,1);$('sessionEmail').textContent=data.email;$('sessionName').textContent=data.name||'مدير المنصة';$('sessionInitial').textContent=(data.name||'م').trim().slice(0,1);$('serverAddress').textContent=devBase;await switchTab(Object.hasOwn(labels,location.hash.slice(1))?location.hash.slice(1):'dashboard');await pollAlerts();}
(() => {
  const callback = new URL('/admin/', location.origin).href;
  const key = 'sb_publishable_HYvFenywcLJu6tq4ieFk3A_Xk65gEBS';
  const auth = new URL(devBase).origin + '/auth/v1/';
  const button = $('googleAdmin');
  const error = $('loginError');
  const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
  const storageKey = 'makanak.prod.oauth';
  button.onclick = async () => {
    try {
      button.disabled = true;
      const verifier = encode(crypto.getRandomValues(new Uint8Array(48)));
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      sessionStorage.setItem(storageKey, JSON.stringify({verifier, time:Date.now()}));
      const params = new URLSearchParams({provider:'google',redirect_to:callback,code_challenge_method:'s256',
        code_challenge:encode(new Uint8Array(hash)),scopes:'email profile',prompt:'select_account'});
      location.assign(auth+'authorize?'+params);
    } catch {
      button.disabled=false;
      error.textContent='تعذر بدء تسجيل جوجل. حاول مرة أخرى.';
    }
  };
  async function finish() {
    const query = new URLSearchParams(location.search);
    if (!query.has('code') && !query.has('error') && !location.hash.includes('error=')) return;
    history.replaceState(null,'','/admin/');
    button.disabled=true;
    const submit=$('loginForm').querySelector('[type=submit]');
    submit.disabled=true;
    let token;
    try {
      const pending=JSON.parse(sessionStorage.getItem(storageKey));
      sessionStorage.removeItem(storageKey);
      if(!pending || Date.now()-pending.time>600000 || !query.get('code')) throw Error();
      const r=await fetch(auth+'token?grant_type=pkce',{method:'POST',redirect:'error',cache:'no-store',
        headers:{apikey:key,'Content-Type':'application/json'},
        body:JSON.stringify({auth_code:query.get('code'),code_verifier:pending.verifier})});
      if(!r.ok)throw Error();
      token=(await r.json()).access_token;
      if(!token)throw Error();
      const profile=await fetch(devBase+'/auth/social',{method:'POST',redirect:'error',cache:'no-store',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}'});
      if(!profile.ok)throw Error();
      const data=await profile.json();
      await openAdminSession({...data,token});
      token=null;
    } catch {
      error.textContent='تعذر تسجيل الدخول بجوجل. جرّب مرة تانية.';
    } finally {
      if(token) await fetch(devBase+'/auth/logout',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token}}).catch(()=>{});
      button.disabled=false;
      submit.disabled=false;
    }
  }
  finish();
})();

let checkingListing=false;
function monthlyDetails(b){
 if(b.periodType!=='شهري')return '';
 const start=new Date(b.startDate),end=new Date(b.endDate);
 const months=(end.getUTCFullYear()-start.getUTCFullYear())*12+end.getUTCMonth()-start.getUTCMonth();
 const last=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate();
 if(!(months>0)||end.getUTCDate()!==Math.min(last,start.getUTCDate()))return '';
 const rent=Number(b.totalAmount)/months;
 return detail('الشهور',num(months))+detail('إيجار كل شهر',money(rent))+detail('عند الاستلام شامل التأمين',money(rent+Number(b.securityDeposit||0)));
}
async function inspectListingImages(a){
 if(checkingListing)return false;
 checkingListing=true;
 let worker;
 try{
  if(!a.images?.length)return false;
  toast('جاري فحص الصور على جهاز الإدارة بحثًا عن وسائل تواصل…');
  const path=location.origin+'/admin/scan/';
  worker=await Tesseract.createWorker(['ara','eng'],1,{
    workerPath:path+'worker.min.js',corePath:path+'tesseract-core-lstm.wasm.js',langPath:path,
    workerBlobURL:false,cacheMethod:'none'
  });
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  for(const [index,url] of a.images.entries()){
   if(!safeImage(url))throw Error('Invalid media');
   const image=new Image();
   image.crossOrigin='anonymous';
   image.src=url;
   await image.decode();
   const scale=Math.min(1,1440/Math.max(image.width,image.height));
   canvas.width=Math.round(image.width*scale);
   canvas.height=Math.round(image.height*scale);
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
   const qr=jsQR(pixels.data,pixels.width,pixels.height);
   const text=qr?'':(await worker.recognize(canvas)).data.text;
   if(qr||/(?:[0-9٠-٩۰-۹][ .()+\-\s]*){8}|wa\.me|https?:|واتس|whatsapp|t\.me/i.test(text)){
    toast('راجع الصورة رقم '+(index+1)+'، فيها رمز أو بيانات تواصل محتملة. اطلب من المالك تغييرها قبل الاعتماد.',true);
    return false;
   }
  }
  return true;
 }catch{
  return await ask('تعذر فحص الصور تلقائيًا','راجع كل الصور والفيديو يدويًا. هل تأكدت إنها خالية من بيانات التواصل ورموز QR؟');
 }finally{
  checkingListing=false;
  if(worker)await worker.terminate();
 }
}
