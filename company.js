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
 el('joinOwner').onclick=()=>el('start').click();
 el('studentWait').onclick=()=>el('waitType').value='students';
 if(sessionStorage.ownerAccess||new URLSearchParams(location.search).has('code'))return;
 read('site').then(data=>{
  el('headline').textContent=data.headline;
  el('aboutSite').textContent=data.intro;
  const count=Number(data.founders);
  if(!Number.isInteger(count)||count<0||count>100)return;
  const line=count.toLocaleString('ar-EG')+' من ١٠٠ مالك مؤسس';
  el('ownerCount').textContent=line+' ←';
  el('founderText').textContent=count===100?'اكتمل عدد المؤسسين. تسجيل الملاك العادي متاح.':line;
  el('progress60').value=count;
  el('progress60').hidden=false;
 }).catch(()=>{ /* Static introduction stays available offline. */ });
 const list=el('listing60'), more=el('more60'), choices=el('choices');
 let listings=[], filter='all',limit=6;
 function draw(){
  const matches=listings.filter(item=>filter==='all'||(item.housingCategory==='students'?'students':'general')===filter);
  list.replaceChildren();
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
   const empty=document.createElement('a');empty.href='#wait';
   empty.textContent='مفيش عروض متاحة في القسم ده حاليًا. سجّل اهتمامك بالإطلاق ←';
   empty.onclick=()=>el('waitType').value=filter==='students'?'students':'general';
   list.append(empty);
  }
  more.hidden=matches.length<=limit;
 }
 choices.onclick=event=>{
  if(!event.target.dataset.type)return;
  filter=event.target.dataset.type;
  for(const button of choices.children)button.setAttribute('aria-pressed',String(button===event.target));
  limit=6;draw();
 };
 more.onclick=()=>{limit+=6;draw();};
 async function load(){
  choices.hidden=true;
  list.textContent='بنحمّل الإعلانات…';
  try{
   const data=await read('apartments');
   listings=data.filter(x=>x.isAvailable&&x.reviewStatus==='approved');
   choices.hidden=false;draw();
  }catch{
   list.innerHTML='<button class="outline">تعذّر تحميل السكن · حاول تاني</button>';
   list.firstChild.onclick=load;
  }
 }
 load();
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
