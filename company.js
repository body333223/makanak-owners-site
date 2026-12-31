'use strict';
(() => {
 const el=id=>document.getElementById(id);
 const api='https://ovpdlufldilameaoponb.supabase.co/functions/v1/makanak/';
 async function read(path,body){
  const result=await fetch(api+path,{cache:'no-store',signal:AbortSignal.timeout(15000),
    ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  if(!result.ok)throw Error(String(result.status));
  return result.json();
 }
 const page=document.body.dataset.page, query=new URLSearchParams(location.search);
 const source=query.get('utm_source');
 if(source&&/^[\w-]{1,35}$/.test(source)) sessionStorage.campaign=source;
 const routes={wait:'waitlist',discover:'discover',students:'students',help:'help',about:'about',founders:'founders',renters:'renters',faq:'faq',how:'how',owners:'owners'};
 const hash=location.hash.slice(1);
 if(!page&&Object.hasOwn(routes,hash)&&!query.has('code')&&!query.has('error')){
   location.replace('/'+routes[hash]+'/'+location.search);return;
 }
 const menu=el('menu'),toggle=el('toggle'),extra=el('extra');
 function openMenu(open){
  menu.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'إغلاق القائمة':'القائمة');
  if(open)menu.scrollTop=0;
  else extra.open=false;
 }
 toggle.onclick=()=>openMenu(!menu.classList.contains('open'));
 window.addEventListener('pageshow',()=>openMenu(false));
 const compact=matchMedia('(max-width:1150px)');
 compact.addEventListener('change',()=>openMenu(false));
 extra.addEventListener('toggle',()=>{
  if(!compact.matches || !menu.classList.contains('open'))return;
  menu.scrollTop=0;
 });
 document.addEventListener('click',event=>{
  if(!event.target.closest('#extra'))extra.open=false;
  if(!event.target.closest('.top')||event.target.closest('#menu a'))openMenu(false);
 });
 document.addEventListener('pointerup',event=>{
  if(event.isPrimary && !event.target.closest('input,textarea,select,label,button,a,summary') &&
     document.activeElement?.matches('input,textarea'))document.activeElement.blur();
 });
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(extra.open){extra.open=false;extra.querySelector('summary').focus();}
  else if(menu.classList.contains('open')){openMenu(false);toggle.focus();}
 });
 document.addEventListener('focusin',event=>{
  if(!event.target.closest('#extra'))extra.open=false;
  if(!event.target.closest('.top'))openMenu(false);
 });
 if(el('start'))el('start').addEventListener('click',()=>openMenu(false));
 menu.querySelectorAll('a:not(.plain)').forEach(a=>{if(a.pathname===location.pathname)a.setAttribute('aria-current','page');});
 if(el('login'))el('login').addEventListener('click',()=>openMenu(false));
 if(el('register')){
  el('register').onclick=()=>el('start').click();
  el('signIn').onclick=()=>el('login').click();
 }
 if(sessionStorage.ownerAccess&&page&&page!=='owners'){
  menu.querySelector('.plain').textContent='حسابي';
  document.querySelector('.top .cta').textContent='إدارة عقاراتي';
 }
 if(!page||page==='founders')read('site').then(data=>{
  if(!page){
   el('headline').textContent=data.headline;
   el('aboutSite').textContent=data.intro;
   return;
  }
  const count=Number(data.founders);
  if(!Number.isInteger(count)||count<0||count>100)return;
  el('founderText').textContent=count===100?'اكتمل عدد المؤسسين. تسجيل الملاك العادي متاح.':count.toLocaleString('ar-EG')+' من ١٠٠ مالك مؤسّس';
  el('progress60').value=count;el('progress60').hidden=false;
 }).catch(()=>{});
 if(page&&el('headline'))read('pages').then(data=>{
  const copy=data.pages[page];
  if(!copy)return;
  el('headline').textContent=copy.title;
  el('aboutSite').textContent=copy.intro;
  if(copy.note){el('notice').textContent=copy.note;el('notice').hidden=false;}
  if(page==='download'){
   const stores=[];
   for(const [url,host,label] of [[copy.ios,'apps.apple.com','App Store'],[copy.android,'play.google.com','Google Play']]){
    if(!url||new URL(url).origin!=='https://'+host)continue;
    const a=document.createElement('a');a.href=url;a.className='cta';a.textContent=label;stores.push(a);
   }
   if(stores.length)el('storeLinks').replaceChildren(...stores);
  }
 }).catch(()=>{ /* Keep the published static text when offline. */ });
 if(page==='contact'){
  const topic=el('topic');
  if(Array.from(topic.options).some(x=>x.value===query.get('topic')))topic.value=query.get('topic');
  el('contactForm').onsubmit=async event=>{
   event.preventDefault();
   const form=event.target,button=form.querySelector('button'),status=el('result');
   if(button.disabled)return;
   button.disabled=true;status.textContent='بنرسل الرسالة…';
   try{
    await read('contact',{email:el('mail').value.trim(),sender:el('sender').value.trim(),topic:topic.value,message:el('message').value.trim(),company:el('company').value,consent:el('optin').checked});
    form.reset();status.textContent='وصلت رسالتك لفريق مكانك. شكرًا لتواصلك معانا.';
   }catch(error){
    status.textContent=error.message==='429'?'انتظر شوية قبل إرسال رسالة تانية.':error.message==='400'?'راجع الاسم والبريد ونص الرسالة.':'تعذّر الإرسال. حاول تاني أو راسلنا على البريد.';
   }finally{button.disabled=false;}
  };
 }
 if(page==='discover'){
 const list=el('listing60'), more=el('more60'), choices=el('choices');
 let listings=[], filter=['students','general'].includes(query.get('type'))?query.get('type'):'all',limit=6;
 const normalize=value=>value.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[ًٌٍَُِّْـ]/g,'').trim();
 function updateFilters(){
  const target=new URL(location.href);
  if(search.value.trim())target.searchParams.set('q',search.value.trim());else target.searchParams.delete('q');
  if(filter==='all')target.searchParams.delete('type');else target.searchParams.set('type',filter);
  history.replaceState(null,'',target);
  limit=6;draw();
 }
 const search=el('search');
 search.value=(query.get('q')||'').slice(0,70);
 search.disabled=true;
 search.oninput=updateFilters;
 search.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.isComposing)search.blur();
 });
 function draw(){
  for(const button of choices.children)button.setAttribute('aria-pressed',String(button.dataset.type===filter));
   const word=normalize(search.value);
   const matches=listings.filter(item=>normalize([item.city,item.title,item.university].join(' ')).includes(word)).filter(item=>filter==='all'||(item.housingCategory==='students'?'students':'general')===filter);
  list.replaceChildren();
  el('matches').textContent=matches.length?'نتائج البحث ('+matches.length.toLocaleString('ar-EG')+')':'';
  for(const home of matches.slice(0,limit)){
   const card=document.createElement('a');
   card.href='/stay/?id='+encodeURIComponent(home.id);
   const src=home.images?.[0];
   if(typeof src==='string' && src.startsWith('https://ovpdlufldilameaoponb.supabase.co/storage/v1/object/public/makanak-media/')){
    const photo=new Image();
    photo.alt='';photo.loading='lazy';photo.src=src;photo.onerror=()=>photo.remove();card.append(photo);
   }
   const title=document.createElement('strong'), place=document.createElement('small'),cost=document.createElement('span');
   title.textContent=home.title;
   place.textContent=[home.city,home.university,home.listingType==='bed'?'سرير':'شقة'].filter(Boolean).join(' · ');
   const price=Object.entries({monthlyPrice:'الشهر',dailyPrice:'اليوم',semesterPrice:'الترم',academicYearPrice:'السنة الدراسية',yearlyPrice:'السنة'}).find(([k])=>Number(home[k])>0);
   cost.textContent=price?Number(home[price[0]]).toLocaleString('ar-EG')+' ج.م / '+price[1]+' ←':'عرض التفاصيل ←';
   card.append(place,title,cost);list.append(card);
  }
  if(!matches.length){
   const empty=document.createElement('a');empty.className='empty';empty.href='/waitlist/?type='+filter;
   const label=document.createElement('strong'),hint=document.createElement('p'),cta=document.createElement('b');
   label.textContent=word?'مفيش نتائج مطابقة حاليًا':'مفيش إعلانات متاحة هنا حاليًا';
   hint.textContent=word?'جرّب اسم منطقة تانية أو سجّل اهتمامك هنا.':'سيب بريدك ومدينتك عشان نبلّغك وقت إطلاق التطبيق.';
   cta.textContent='سجّل اهتمامك';
   empty.append(label,hint,cta);

   list.append(empty);
  }
  more.hidden=matches.length<=limit;
 }
 choices.onclick=event=>{
  if(!event.target.dataset.type)return;
  filter=event.target.dataset.type;
  updateFilters();
 };
 more.onclick=()=>{limit+=6;draw();};
 async function load(){
  choices.hidden=true;
  list.textContent='بنحمّل الإعلانات…';
  try{
   const data=await read('apartments');
   listings=data.filter(x=>x.isAvailable&&x.reviewStatus==='approved');
   search.disabled=false;choices.hidden=false;draw();
  }catch{
   list.innerHTML='<button class="outline">تعذّر تحميل السكن · حاول تاني</button>';
   list.firstChild.onclick=load;
  }
 }
 load();
 }
 if(page!=='waitlist')return;
 if(query.get('type')==='students')el('waitType').value='students';
 el('waitForm').onsubmit=async event=>{
  event.preventDefault();
  const form=event.target,button=form.querySelector('button'),status=el('waitMsg');
  if(button.disabled)return;
  button.disabled=true;status.textContent='جاري التسجيل…';
  try{
   await read('waitlist',{email:el('waitMail').value.trim(),city:el('waitCity').value.trim(),category:el('waitType').value,company:el('company').value,consent:el('optin').checked});
   form.reset();status.textContent='بريدك في قائمة الانتظار. شكرًا لاهتمامك بمكانك.';
  }catch(error){
   status.textContent=error.message==='429'?'حاول بعد دقيقة.':error.message==='400'?'راجع البريد والمدينة وحاول تاني.':'تعذر التسجيل. جرّب تاني بعد شوية.';
  }finally{button.disabled=false;}
 };
})();
