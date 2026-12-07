import {STRINGS,KEYS} from '/i18n.js';
const app=document.querySelector('#app');
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
async function api(path,method='GET',data){
 const r=await fetch('/api/'+path,{method,headers:method==='GET'?{}:{'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(data||{})});
 const j=await r.json().catch(()=>({}));
 if(r.status===401&&path!=='login'){location.href='/admin/login';throw new Error('unauthorized')}
 if(!r.ok)throw new Error(j.error||Object.keys(j.errors||{}).map(k=>'Check: '+k).join(', ')||'Request failed');
 return j;
}
const toastEl=el('div',{id:'toast',role:'status'});document.body.append(toastEl);
let toastTimer;const toast=m=>{toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('on'),5000)};
const btn=(text,fn)=>el('button',{type:'button',textContent:text,onclick:async()=>{try{await fn()}catch(e){toast(e.message)}}});
const table=(head,rows)=>el('div',{className:'scrollx'},el('table',{},el('tr',{},...head.map(h=>el('th',{textContent:h}))),...rows.map(r=>el('tr',{},...r.map(c=>el('td',{},c instanceof Node?c:String(c??'')))))));
/** fields: [key,label,type,options] */
function editor(title,fields,values,save,close){
 const inputs={};
 const f=el('form',{},...fields.map(([k,label,type='text',opts])=>{
  let n;
  if(type==='select'){n=el('select',{},...opts.map(o=>el('option',{value:o,textContent:o})));n.value=values[k]??opts[0]}
  else if(type==='area')n=el('textarea',{value:values[k]??''});
  else if(type==='check')n=el('input',{type:'checkbox',checked:!!values[k],style:'width:22px;height:22px'});
  else if(type==='file'){n=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp'});n.dataset.path=values[k]??''}
  else n=el('input',{type,value:values[k]??''});
  inputs[k]=[n,type];
  return el('label',{},label,n,...(type==='file'&&values[k]?[el('img',{src:values[k],className:'thumb',alt:''})]:[]));
 }),el('button',{textContent:'Save',className:'btn solid'}));
 const msg=el('p',{className:'err',role:'status'});
 f.onsubmit=async e=>{
  e.preventDefault();msg.textContent='';
  try{
   const out={};
   for(const [k,[n,type]] of Object.entries(inputs)){
    if(type==='check')out[k]=n.checked;
    else if(type==='number')out[k]=Number(n.value);
    else if(type==='file')out[k]=n.files[0]?await upload(n.files[0]):n.dataset.path;
    else out[k]=n.value;
   }
   await save(out);msg.textContent='Saved.';
  }catch(err){msg.textContent=err.message}
 };
 return el('div',{className:'panel'},el('h3',{textContent:title}),f,msg,...(close?[btn('Close',close)]:[]));
}
/** Downscales to at most 2000px and re-encodes before upload. */
async function upload(file){
 const bmp=await createImageBitmap(file),s=Math.min(1,2000/Math.max(bmp.width,bmp.height));
 let blob=file;
 if(s<1){const c=el('canvas',{width:bmp.width*s,height:bmp.height*s});c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);blob=await new Promise(r=>c.toBlob(r,'image/webp',.9))}
 const url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});
 return (await api('admin/upload','POST',{data:url.split(',')[1]})).path;
}
const STATUS=['PENDING','CONFIRMED','CANCELLED','COMPLETED','NO-SHOW'];
const RFIELDS=[['name','Name'],['dial','Dialing code'],['phone','Phone'],['email','Email'],['date','Date','date'],['time','Time','time'],['guests','Guests','number'],['tables','Tables','number'],['seating','Seating','select',['any','indoor','outdoor']],['occasion','Occasion','select',['regular','birthday','anniversary','business','other']],['status','Status','select',STATUS],['requests','Requests','area'],['message','Message','area']];
let TODAY=new Date().toLocaleDateString('en-CA');
const today=()=>TODAY;
const shift=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);

const pages={
 async overview(v){
  const all=await api('admin/reservations'),now=today();
  const n=s=>all.filter(r=>r.status===s).length;
  const active=all.filter(r=>!['CANCELLED','NO-SHOW'].includes(r.status));
  const upcoming=active.filter(r=>r.date>=now&&r.status!=='COMPLETED');
  v.append(el('div',{className:'stats'},...[['Total reservations',all.length],["Today's",all.filter(r=>r.date===now).length],['Pending',n('PENDING')],['Confirmed',n('CONFIRMED')],['Cancelled',n('CANCELLED')],['Total guests',active.reduce((a,r)=>a+r.guests,0)],['Upcoming',upcoming.length]].map(([l,x])=>el('div',{className:'stat'},l,el('b',{textContent:x})))));
  const chart=(title,bars)=>{const max=Math.max(1,...bars.map(b=>b[1]));v.append(el('h3',{textContent:title}),el('div',{className:'chart'},...bars.map(([l,x])=>el('div',{},String(x),el('i',{style:`height:${x/max*70}%`}),l))))};
  chart('Daily reservations (7 days)',[...Array(7)].map((_,i)=>{const d=shift(now,i-3);return [d.slice(5),all.filter(r=>r.date===d).length]}));
  chart('Weekly reservations (week starting)',[...Array(6)].map((_,i)=>{const d=shift(now,(i-4)*7);return [d.slice(5),all.filter(r=>r.date>=d&&r.date<shift(d,7)).length]}));
  v.append(el('div',{className:'tools'},el('a',{className:'btn',href:'/admin/reservations',textContent:'Manage reservations'}),el('a',{className:'btn',href:'/admin/menu',textContent:'Edit menu'}),el('a',{className:'btn',href:'/',textContent:'View website'})),
   el('h3',{textContent:'Recent activity'}),table(['Created','Name','Date','Status'],[...all].sort((a,b)=>b.id-a.id).slice(0,6).map(r=>[r.created,r.name,r.date+' '+r.time,r.status])),
   el('h3',{textContent:'Upcoming'}),table(['Date','Time','Name','Guests','Status'],upcoming.slice(0,8).map(r=>[r.date,r.time,r.name,r.guests,r.status])));
 },
 async reservations(v){
  const q=el('input',{placeholder:'Search name or phone',ariaLabel:'Search'}),d=el('input',{type:'date',ariaLabel:'Date'}),s=el('select',{ariaLabel:'Status'},...['',...STATUS].map(x=>el('option',{value:x,textContent:x||'All statuses'})));
  let all=[],calendar=false,month=today().slice(0,7);
  const out=el('div'),panel=el('div');
  const load=async()=>{all=await api('admin/reservations');draw()};
  const set=async(r,status)=>{if(!confirm(`Set reservation for ${r.name} to ${status}?`))return;await api('admin/reservations/'+r.id,'POST',{status});panel.replaceChildren();await load()};
  const detail=r=>{panel.replaceChildren(editor(r.id?`Reservation #${r.id}`:'New reservation',RFIELDS,r,async data=>{await api('admin/reservations'+(r.id?'/'+r.id:''),'POST',data);await load()},()=>panel.replaceChildren()));panel.scrollIntoView()};
  function draw(){
   const term=q.value.toLowerCase();
   const rows=all.filter(r=>(!term||r.name.toLowerCase().includes(term)||(r.dial+r.phone).replace(/\s/g,'').includes(term.replace(/\s/g,'')))&&(!d.value||r.date===d.value)&&(!s.value||r.status===s.value));
   if(calendar){
    const days=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
    out.replaceChildren(el('input',{type:'month',value:month,ariaLabel:'Month',onchange(e){month=e.target.value||month;draw()}}),el('div',{className:'stats'},...[...Array(days)].map((_,i)=>{const date=`${month}-${String(i+1).padStart(2,'0')}`;return el('div',{className:'stat'},date.slice(8),...rows.filter(r=>r.date===date).map(r=>btn(`${r.time} ${r.name} (${r.guests}) ${r.status}`,()=>detail(r))))})));
   }else out.replaceChildren(table(['Date','Time','Name','Contact','Guests','Tables','Seating','Requests','Status','Actions'],rows.map(r=>[r.date,r.time,r.name+(r.demo?' · DEMO DATA':''),`${r.dial} ${r.phone} ${r.email}`,r.guests,r.tables,r.seating,r.requests,r.status,
    el('div',{className:'tools'},btn('Details / edit',()=>detail(r)),btn('Confirm',()=>set(r,'CONFIRMED')),btn('Reject',()=>set(r,'CANCELLED')),btn('Cancel',()=>set(r,'CANCELLED')),btn('Completed',()=>set(r,'COMPLETED')),btn('No-show',()=>set(r,'NO-SHOW')),btn('Delete',async()=>{if(confirm('Permanently delete this reservation?')){await api('admin/reservations/'+r.id,'DELETE');panel.replaceChildren();await load()}}))])));
  }
  q.oninput=d.onchange=s.onchange=draw;
  v.append(el('div',{className:'tools'},q,d,s,btn('Table / calendar',()=>{calendar=!calendar;draw()}),btn('Add reservation',()=>detail({guests:2,tables:1,dial:'+1',date:today(),time:'19:00'}))),panel,out);
  await load();
 },
 async menu(v){
  let menu='dinner';const out=el('div'),panel=el('div');
  const fields=[['menu','Menu','select',['dinner','lunch','drink']],['category','Category (en)'],['category_ja','Category (ja)'],['category_ko','Category (ko)'],...['en','ja','ko'].flatMap(l=>[['name_'+l,`Name (${l})`],['desc_'+l,`Description (${l})`,'area']]),['price','Price'],['image','Photograph','file'],['available','Available','check'],['featured','Featured on homepage','check'],['veg','Vegetarian','check'],['limited','Limited','check'],['raw','Raw / undercooked (*)','check'],['published','Published','check'],['position','Order','number']];
  const edit=item=>panel.replaceChildren(editor(item.id?'Edit item':'New item',fields,item,async data=>{await api('admin/menu'+(item.id?'/'+item.id:''),'POST',data);panel.replaceChildren();await load()},()=>panel.replaceChildren()));
  async function load(){
   const items=(await api('admin/menu')).filter(i=>i.menu===menu);
   const move=async(i,step)=>{const order=[...items],to=i+step;if(to<0||to>=order.length)return;[order[i],order[to]]=[order[to],order[i]];for(const [p,x] of order.entries())await api('admin/menu/'+x.id,'POST',{position:p});await load()};
   out.replaceChildren(el('h3',{textContent:menu.toUpperCase()+' MENU'}),
    table(['Name','Category','Price','Available','Published','Actions'],items.map((x,i)=>[x.name_en,x.category,x.price,x.available?'Yes':'No',x.published?'Yes':'Hidden',el('div',{className:'tools'},btn('↑',()=>move(i,-1)),btn('↓',()=>move(i,1)),btn('Edit',()=>edit(x)),btn(x.published?'Hide':'Publish',async()=>{await api('admin/menu/'+x.id,'POST',{published:!x.published});await load()}),btn('Delete',async()=>{if(confirm('Delete this item?')){await api('admin/menu/'+x.id,'DELETE');await load()}}))])));
  }
  v.append(el('div',{className:'tools'},...['dinner','lunch','drink'].map(m=>btn(m,async()=>{menu=m;panel.replaceChildren();await load()})),btn('Add item',()=>edit({menu,available:1,position:0})),el('a',{className:'btn',href:'/?preview#menu',target:'_blank',textContent:'Preview drafts'})),panel,out);
  await load();
 },
 async gallery(v){
  const out=el('div'),panel=el('div');
  const edit=x=>panel.replaceChildren(editor(x.id?'Edit / replace photograph':'Upload photograph',[['image','Image','file'],['caption','Caption (say if it is concept imagery)'],['hero','Homepage hero image','check'],['published','Published','check'],['position','Order','number']],x,async data=>{await api('admin/gallery'+(x.id?'/'+x.id:''),'POST',data);panel.replaceChildren();await load()},()=>panel.replaceChildren()));
  async function load(){
   const g=await api('admin/gallery');
   out.replaceChildren(table(['Preview','Caption','Order','State','Actions'],g.map(x=>[el('img',{src:x.image,className:'thumb',alt:''}),x.caption,x.position,(x.published?'Published':'Draft')+(x.hero?' · Hero':''),el('div',{className:'tools'},btn('Edit',()=>edit(x)),btn('Delete',async()=>{if(confirm('Delete?')){await api('admin/gallery/'+x.id,'DELETE');await load()}}))])));
  }
  v.append(el('div',{className:'tools'},btn('Upload',()=>edit({position:0})),el('a',{className:'btn',href:'/?preview#gallery',target:'_blank',textContent:'Preview drafts'})),panel,out);
  await load();
 },
 async hours(v){
  const h=await api('admin/settings/hours'),names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const values={holidays:h.holidays.join(', ')},fields=[];
  h.week.forEach((d,i)=>{for(const [k,l,type] of [['closed','closed','check'],['lunch','lunch period','text'],['dinner','dinner period','text']]){values[k+i]=d[k];fields.push([k+i,`${names[i]} ${l}`,type])}});
  fields.push(['holidays','Holiday closures (YYYY-MM-DD, comma separated)','area']);
  v.append(editor('Opening hours',fields,values,data=>api('admin/settings/hours','POST',{week:names.map((_,i)=>({closed:data['closed'+i],lunch:data['lunch'+i],dinner:data['dinner'+i]})),holidays:data.holidays.split(',').map(s=>s.trim()).filter(Boolean)})));
 },
 async languages(v){
  const lg=await api('admin/settings/languages'),tr=await api('admin/settings/translations'),L=['en','ja','ko'];
  v.append(editor('Languages',[['default','Default language','select',L],...L.map(l=>[l,'Enable '+l,'check'])],{default:lg.default,...Object.fromEntries(L.map(l=>[l,lg.enabled.includes(l)]))},d=>api('admin/settings/languages','POST',{default:d.default,enabled:L.filter(l=>d[l])})));
  const pick=el('select',{ariaLabel:'Language'},...L.map(l=>el('option',{value:l,textContent:l}))),panel=el('div');
  const draw=()=>{const l=pick.value;panel.replaceChildren(editor('Translations: '+l,KEYS.map(k=>[k,k,'area']),{...STRINGS[l],...tr[l]},async d=>{tr[l]=Object.fromEntries(KEYS.filter(k=>d[k]&&d[k]!==STRINGS[l][k]).map(k=>[k,d[k]]));await api('admin/settings/translations','POST',{[l]:tr[l]})}))};
  pick.onchange=draw;v.append(el('p',{textContent:'Dish translations are edited in Menu.'}),el('div',{className:'tools'},pick,el('a',{className:'btn',href:'/',target:'_blank',textContent:'Preview site'})),panel);draw();
 },
 async settings(v){
  const section=async(key,title,fields)=>v.append(editor(title,fields,await api('admin/settings/'+key),d=>api('admin/settings/'+key,'POST',d)));
  await section('general','General',[['name','Restaurant name'],['phone','Telephone'],['email','Email'],['address','Address','area'],['instagram','Instagram URL'],['website','Website URL'],['maps','Google Maps URL']]);
  await section('booking','Reservations',[['enabled','Reservations enabled','check'],['interval','Time interval (minutes)','number'],['open','First booking time','time'],['close','Last booking time','time'],['minParty','Minimum party','number'],['maxParty','Maximum party','number'],['maxTables','Maximum tables','number'],['maxGuestsPerSlot','Maximum guests per time slot','number'],['maxTablesPerSlot','Maximum tables per time slot','number'],['timezone','Restaurant time zone (e.g. Europe/Paris)'],['advanceDays','Book up to N days ahead','number'],['policy','Cancellation policy','area']]);
  await section('photos','Page photographs (hero, restaurant interior, reservation banner)',[['hero','Hero photograph','file'],['story','Restaurant interior photograph','file'],['banner','Reservation banner photograph','file']]);
  v.append(el('p',{className:'notice',textContent:'Email is NOT connected. These preferences are saved, but no email is sent.'}));
  await section('notifications','Notifications',[['newReservation','New reservation','check'],['confirmation','Confirmation','check'],['cancellation','Cancellation','check'],['email','Notification email','email']]);
 }
};

if(location.pathname==='/admin/login'){
 const msg=el('p',{className:'err',role:'alert'});
 const f=el('form',{},el('label',{},'Email',el('input',{name:'email',type:'email',required:true,autocomplete:'username'})),el('label',{},'Password',el('input',{name:'password',type:'password',required:true,autocomplete:'current-password'})),el('button',{textContent:'Sign in',className:'btn solid'}));
 f.onsubmit=async e=>{e.preventDefault();try{await api('login','POST',Object.fromEntries(new FormData(f)));location.href='/admin'}catch(err){msg.textContent=err.message}};
 app.append(el('div',{className:'login'},el('h2',{textContent:'SONMARI Admin'}),f,msg,el('p',{className:'notice',textContent:'Password reset: the server operator runs the "npm run admin" command (see README).'})));
}else{
 const me=await api('admin/me');TODAY=me.today;const name=location.pathname.split('/')[2]||'overview';
 const view=el('div',{className:'page'},...(me.demo?[el('span',{className:'badge',textContent:'DEMO MODE · DEMO DATA'})]:[]),el('h2',{textContent:name[0].toUpperCase()+name.slice(1)}));
 app.append(el('div',{className:'shell'},el('aside',{},el('strong',{textContent:'SONMARI'}),...Object.keys(pages).map(p=>el('a',{href:p==='overview'?'/admin':'/admin/'+p,textContent:p[0].toUpperCase()+p.slice(1),...(p===name?{ariaCurrent:'page'}:{})})),btn('Log out',async()=>{await api('admin/logout','POST');location.href='/admin/login'})),view));
 const wait=el('p',{textContent:'Loading…',role:'status'});view.append(wait);
 try{await pages[name](view);wait.remove()}catch(e){wait.remove();view.append(el('p',{className:'err',textContent:e.message}))}
}
