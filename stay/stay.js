'use strict';
const root=document.getElementById('details');
function add(tag,text){
 const e=document.createElement(tag);
 e.textContent=text;
 root.append(e);
 return e;
}
async function show(){
 const id=new URLSearchParams(location.search).get('id');
 if(!/^[0-9a-f-]{36}$/i.test(id||'')){root.textContent='رابط السكن غير صحيح';return;}
 const base='https://ovpdlufldilameaoponb.supabase.co';
 const response=await fetch(base+'/functions/v1/makanak/apartments/'+id,{signal:AbortSignal.timeout(15000),cache:'no-store'});
 if(response.status===404){root.textContent='السكن مش متاح حاليًا';return;}
 if(!response.ok)throw Error();
 const data=await response.json();
 root.replaceChildren();
 const gallery=add('section','');
 for(const src of data.images||[]){
 if(typeof src!=='string'||!src.startsWith(base+'/storage/v1/object/public/makanak-media/'))continue;
 const image=new Image();
 image.alt='صورة السكن';image.loading='lazy';image.src=src;gallery.append(image);
 }
 add('h1',data.title);
 add('p',[data.city,data.university].filter(Boolean).join(' · '));
 for(const [key,label] of Object.entries({dailyPrice:'يوم',monthlyPrice:'شهر',yearlyPrice:'سنة',semesterPrice:'ترم',academicYearPrice:'سنة دراسية'})){
 if(Number(data[key])>0)add('b',Number(data[key]).toLocaleString('ar-EG')+' ج.م / '+label);
 }
 if(data.trustedOwner)add('b','#مالك موثوق');
 if(data.founder)add('b','#مالك مؤسّس');
 if(data.description)add('p',data.description);
 add('small','رقم العقار · '+id);
}
show().catch(()=>{root.textContent='تعذّر تحميل السكن. اتأكد من الإنترنت وجرب تاني.'});