import {STRINGS} from './i18n.js?v=70edcf7e';
import {zonedNow} from './validate.js?v=70edcf7e';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const store={get(){try{return localStorage.getItem('lang')}catch{return null}},set(v){try{localStorage.setItem('lang',v)}catch{}}};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Static GitHub Pages build adds this tag: no backend, data comes from a local file.
const isStatic=!!document.querySelector('meta[name="static-demo"]');
const preview=new URLSearchParams(location.search).has('preview');
const P={fish:'<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0z"/><path d="M17 12l4-4v8z"/><circle cx="8" cy="11" r=".6"/>',chef:'<path d="M7 14v5h10v-5"/><path d="M7 14a4 4 0 1 1 1.5-7.7A4 4 0 0 1 16 6.3 4 4 0 1 1 17 14"/>',knife:'<path d="M4 20L16 8c2-2 4-2 4-2s0 2-2 4L6 22z"/>',bowl:'<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M8 8c0-2 2-2 2-4M12 8c0-2 2-2 2-4M16 8c0-2 2-2 2-4"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',insta:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',chev:'<path d="M9 5l7 7-7 7"/>',chevl:'<path d="M15 5l-7 7 7 7"/>',
 flower:'<circle cx="12" cy="12" r="2"/><path d="M12 10c-2-3-1-6 0-7 1 1 2 4 0 7zM14 12c3-2 6-1 7 0-1 1-4 2-7 0zM12 14c2 3 1 6 0 7-1-1-2-4 0-7zM10 12c-3 2-6 1-7 0 1-1 4-2 7 0z"/>'};
const svg=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const ic=n=>{const s=el('span',{className:'ic'});s.innerHTML=svg(n);return s};
$$('[data-i]').forEach(n=>n.innerHTML=svg(n.dataset.i));

async function load(){
 try{
  let res=await fetch(isStatic?'demo-data.json?v=70edcf7e':preview?'api/admin/preview':'api/public');
  if(!res.ok&&preview&&!isStatic)res=await fetch('api/public');
  if(!res.ok)throw new Error(res.status);
  return await res.json();
 }catch(err){
  let saved;try{saved=localStorage.getItem('lang')}catch{}
  $('#state').textContent=(STRINGS[saved]||STRINGS.en).loadError;document.body.classList.add('failed');throw err;
 }
}
const D=await load();
$('#state').remove();
const FALLBACK='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#101214"/><circle cx="200" cy="150" r="50" fill="none" stroke="#C69A4B"/></svg>');
addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.src!==FALLBACK)i.src=FALLBACK},true);
let lang=store.get();if(!D.languages.enabled.includes(lang))lang=D.languages.default;
let list=[],index=0,zoom=1,cur='dinner',cat='',detailsOpen=false;
const t=k=>D.translations[lang]?.[k]||STRINGS[lang][k]||k;
const field=(i,base)=>i[`${base}_${lang}`]||i[`${base}_en`]||(base==='category'?i.category:'')||'';
const box=$('#box'),big=$('#big');

function render(){
 document.documentElement.lang=lang;
 $$('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
 const h=t('h1');$('#h1').setAttribute('aria-label',h);
 $('#h1').replaceChildren(...h.split(' ').flatMap((w,i)=>[el('span',{textContent:w,ariaHidden:'true',style:`animation-delay:${.5+i*.14}s`}),' ']));
 $('#langs').replaceChildren(...D.languages.enabled.map(l=>el('button',{type:'button',textContent:{en:'EN',ja:'日本語',ko:'한국어'}[l],ariaPressed:String(l===lang),onclick(){lang=l;store.set(l);render();if(!calm)$('main').animate([{opacity:.3},{opacity:1}],500)}})));
 $('#demo').hidden=$('#ribbon').hidden=!D.demo;
 const name=D.general.name||'SONMARI';$$('.brand span').forEach(n=>n.textContent=name);
 for(const b of box.querySelectorAll('[data-a]'))b.ariaLabel=t({prev:'prev',next:'next',in:'zoomIn',out:'zoomOut',full:'full',close:'close'}[b.dataset.a]);
 cat='';menuUI();highlights();gallery();form();footer();
}
function menuUI(){
 $('#tabs').replaceChildren(...['dinner','lunch','drink'].map(m=>el('button',{type:'button',className:'tab',ariaPressed:String(cur===m),textContent:t(m),onclick(){cur=m;cat='';menuUI()}})));
 const all=D.menu.filter(i=>i.menu===cur),cats=[...new Set(all.map(i=>field(i,'category')))];
 $('#chips').replaceChildren(...['',...cats].map(c=>el('button',{type:'button',className:'chip',ariaPressed:String(cat===c),textContent:c||t('all'),onclick(){cat=c;menuUI()}})));
 const q=$('#q');q.placeholder=q.ariaLabel=t('search');const term=q.value.trim().toLowerCase();
 const items=all.filter(i=>(!cat||field(i,'category')===cat)&&(!term||['name_en','name_ja','name_ko','desc_en','desc_ja','desc_ko'].some(k=>(i[k]||'').toLowerCase().includes(term))));
 const groups=items.reduce((m,i)=>{const k=field(i,'category');return m.set(k,[...(m.get(k)||[]),i])},new Map());
 const out=$('#menuList');
 out.replaceChildren(...(items.length?[...groups].map(([c,g])=>el('div',{className:'group'},el('h3',{textContent:c}),...g.map(dish))):[el('p',{textContent:t(all.length?'noResults':'menuEmpty')})]));
 if(!calm&&!$('#menu').hidden)out.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});
}
$('#q').oninput=()=>menuUI();
const dish=i=>el('div',{className:'dish'+(i.available?'':' off')},
 el('div',{},el('strong',{textContent:field(i,'name')+(i.raw?' *':'')}),...(i.veg?[el('span',{className:'badge',textContent:'V',title:t('vegT')})]:[]),...(i.limited?[el('span',{className:'badge',textContent:t('limitedT')})]:[]),...(i.available?[]:[el('span',{className:'badge',textContent:t('soldOut')})]),
  ...(field(i,'desc')?[el('p',{textContent:field(i,'desc')})]:[])),el('span',{className:'price',textContent:i.price||''}));
function openMenu(m,c){
 if(m){cur=m;cat=c||''}
 $('#menu').hidden=false;menuUI();$('#menu').scrollIntoView({behavior:calm?'auto':'smooth'});spy();
}
$('#menuClose').onclick=()=>{$('#menu').hidden=true;$('#specials').scrollIntoView({behavior:calm?'auto':'smooth'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href="#menu"]');if(a){e.preventDefault();openMenu();menuState(false)}});

function highlights(){
 const seen=new Set(),f=D.menu.filter(i=>i.featured&&i.available&&!seen.has(i.name_en)&&seen.add(i.name_en)).slice(0,6);
 $('#specials').hidden=!f.length;
 $('#hlTrack').replaceChildren(...f.map(i=>{
  const thumb=i.image?el('img',{src:i.image,alt:field(i,'name'),loading:'lazy'}):el('div',{className:'ph',title:''},ic(/sushi|sashimi/i.test(i.category)?'fish':'bowl'));
  const card=el('article',{className:'card3d'},el('div',{className:'thumb'},thumb),el('div',{className:'cbody'},el('h3',{textContent:field(i,'name')}),el('p',{textContent:field(i,'desc')}),
   el('div',{className:'crow'},el('span',{className:'price',textContent:i.price}),el('button',{type:'button',className:'plus',ariaLabel:t('viewDish')+': '+field(i,'name'),onclick:()=>openMenu(i.menu,field(i,'category'))},ic('plus')))));
  if(!calm){card.onpointermove=e=>{const r=card.getBoundingClientRect();card.style.transform=`translateY(-4px) rotateY(${((e.clientX-r.left)/r.width-.5)*8}deg) rotateX(${(.5-(e.clientY-r.top)/r.height)*8}deg)`};card.onpointerleave=()=>card.style.transform=''}
  return card;
 }));
}
const track=$('#hlTrack');
$('#hlPrev').onclick=()=>track.scrollBy({left:-track.clientWidth*.8,behavior:'smooth'});$('#hlNext').onclick=()=>track.scrollBy({left:track.clientWidth*.8,behavior:'smooth'});

function gallery(){
 const g=D.gallery;
 $('#gallery').hidden=!g.length;$('#links a[href="#gallery"]').hidden=!g.length;
 $('#grid').replaceChildren(...g.map((x,i)=>el('button',{type:'button',onclick:()=>openBox(g.map(y=>y.image),i)},el('img',{src:x.image,alt:x.caption||'',loading:'lazy'}),x.caption?el('small',{textContent:x.caption}):'')));
}
function paint(){big.src=list[index];big.alt=D.gallery.find(g=>g.image===list[index])?.caption||t('galleryH');big.style.height=zoom===1?'':`${zoom*100}%`;big.style.maxWidth=zoom===1?'':'none';
 for(const a of ['prev','next'])box.querySelector(`[data-a=${a}]`).hidden=list.length<2}
function openBox(l,i){list=l;index=i;zoom=1;paint();box.showModal()}
function act(a){
 if(a==='close')return box.close();
 if(a==='full')return document.fullscreenElement?document.exitFullscreen():box.requestFullscreen?.();
 if(a==='in')zoom=Math.min(zoom+.5,4);if(a==='out')zoom=Math.max(zoom-.5,1);
 if(a==='prev'||a==='next'){index=(index+(a==='next'?1:list.length-1))%list.length;zoom=1}
 paint();
}
box.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
box.onkeydown=e=>{const a={ArrowLeft:'prev',ArrowRight:'next','+':'in','-':'out'}[e.key];if(a&&(list.length>1||!['prev','next'].includes(a)))act(a)};
let x0=null;box.ontouchstart=e=>x0=e.touches.length===1&&zoom===1?e.touches[0].clientX:null;
box.ontouchend=e=>{const d=x0===null?0:e.changedTouches[0].clientX-x0;if(Math.abs(d)>60&&list.length>1)act(d<0?'next':'prev')};

function form(){
 const f=$('#form'),b=D.booking,keep=Object.fromEntries(new FormData(f));
 const mins=s=>+s.slice(0,2)*60+ +s.slice(3),times=[];
 for(let m=mins(b.open);m<=mins(b.close);m+=Math.max(5,+b.interval))times.push(String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0'));
 const today=zonedNow(b.timezone).date,day=n=>new Date(Date.parse(today)+n*864e5).toISOString().slice(0,10);
 const opt=(v,l)=>el('option',{value:v,textContent:l});
 const guest=n=>lang==='en'?`${n} ${n==1?t('guestOne'):t('guestMany')}`:`${n}${t('guestMany')}`;
 const nums=(a,z,fmt=x=>x)=>Array.from({length:z-a+1},(_,i)=>opt(a+i,fmt(a+i)));
 const mk=(name,node,dflt)=>{node.name=node.id=name;node.value=keep[name]??dflt??node.value;return node};
 const ctl=(name,node,icon,key,dflt)=>{node.ariaLabel=t(key);return el('label',{className:'ctl'},mk(name,node,dflt),ic(icon))};
 const lab=(name,node,key,wide='',dflt)=>el('label',{className:wide},t(key),mk(name,node,dflt),el('span',{className:'err',id:'e_'+name}));
 const sel=(os)=>el('select',{},...os);
 const choice=ks=>ks.map(k=>opt(k=== 'any'?'any':k,t(k)));
 f.replaceChildren(
  el('div',{className:'bk-row'},ctl('date',el('input',{type:'date',min:day(0),max:day(+b.advanceDays)}),'calendar','date',day(1)),ctl('time',sel(times.map(v=>opt(v,v))),'clock','time',times.includes('19:00')?'19:00':times[0]),ctl('guests',sel(nums(+b.minParty,+b.maxParty,guest)),'user','guests',String(Math.min(Math.max(2,+b.minParty),+b.maxParty)))),
  el('p',{className:'errs'},...['date','time','guests'].map(n=>el('span',{className:'err',id:'e_'+n}))),
  el('button',{type:'button',id:'findBtn',className:'btn fill',ariaExpanded:String(detailsOpen),onclick:revealDetails},t('findTable'),ic('arrow')),
  el('fieldset',{id:'details',hidden:!detailsOpen},el('legend',{textContent:t('yourDetails')}),
   lab('name',el('input',{type:'text',autocomplete:'name'}),'name'),el('div',{style:'display:grid;grid-template-columns:90px 1fr;gap:.6rem'},lab('dial',sel(['+1','+81','+82','+33','+44','+61','+86','+971','+212','+213','+216'].map(v=>opt(v,v))),'dial'),lab('phone',el('input',{type:'tel',autocomplete:'tel-national'}),'phone')),
   lab('email',el('input',{type:'email',autocomplete:'email'}),'email'),lab('tables',sel(nums(1,+b.maxTables)),'tables'),
   lab('seating',sel(choice(['any','indoor','outdoor'])),'seating'),lab('occasion',sel(choice(['regular','birthday','anniversary','business','other'])),'occasion'),
   lab('requests',el('textarea',{maxLength:1000,rows:2}),'requests','wide'),lab('message',el('textarea',{maxLength:1000,rows:2}),'message','wide'),
   ...(b.policy?[el('p',{textContent:b.policy,className:'muted'})]:[]),
   el('button',{id:'submitBtn',className:'btn fill',disabled:!b.enabled,textContent:b.enabled?t(D.demo?'demoBtn':'submit'):t('disabled')})));
}
function revealDetails(){detailsOpen=true;$('#details').hidden=false;$('#findBtn').ariaExpanded='true';$('#name').focus()}
$('#form').onsubmit=async e=>{
 e.preventDefault();const f=e.target;
 if(!detailsOpen)return revealDetails();
 f.querySelectorAll('.err').forEach(n=>n.textContent='');
 const values=Object.fromEntries(new FormData(f)),send=$('#submitBtn');send.disabled=true;
 let r,j;try{
  if(isStatic){ // validated in the browser only: nothing is sent or stored
   const {validateReservation}=await import('./validate.js?v=70edcf7e');
   const {errors}=validateReservation(values,D.booking);
   if(!errors.date&&(D.hours.holidays.includes(values.date)||D.hours.week[new Date(values.date+'T00:00:00Z').getUTCDay()].closed))errors.date='closed';
   r={ok:!Object.keys(errors).length};j={errors,stored:false};
  }else{r=await fetch('api/reservations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});j=await r.json()}
 }catch{r={ok:false};j={}}
 send.disabled=false;
 if(r.ok){f.reset();f.hidden=true;detailsOpen=false;$('#done').hidden=false;$('#done').textContent=t(j.stored?'sent':'demoDone');return}
 const errs=j.errors||{name:r.status===429?'rate':'required'};
 if(!j.errors&&r.status!==429){$('#e_name').textContent=t('loadError');return}
 for(const [k,v] of Object.entries(errs)){const n=$('#e_'+k);if(n)n.textContent=t('err_'+v)}
 f.querySelector('#'+Object.keys(errs)[0])?.focus();
};
function footer(){
 const g=D.general;
 $('#fLinks').replaceChildren(...[['home','#home'],['about','#story'],['menu','#menu'],['specials','#specials'],...(D.gallery.length?[['gallery','#gallery']]:[]),['reservations','#reservations'],['contact','#contact']].map(([k,h])=>el('li',{},el('a',{href:h,textContent:t(k)}))));
 const days=[...Array(7)].map((_,i)=>new Intl.DateTimeFormat(lang,{weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2023,0,1+i))));
 const hrs=D.hours.week.map((d,i)=>d.closed?[days[i],t('closed')]:(d.lunch||d.dinner)?[days[i],[d.lunch,d.dinner].filter(Boolean).join(' / ')]:null).filter(Boolean);
 $('#fHours').replaceChildren(...(hrs.length?hrs.map(([a,b])=>el('div',{className:'hrow'},el('span',{textContent:a}),el('span',{textContent:b}))):[el('p',{className:'muted',textContent:t('notProvided')})]));
 const row=(i,node)=>el('div',{className:'lrow'},ic(i),node);
 const link=(href,text,ext)=>el('a',{href,textContent:text,...(ext?{target:'_blank',rel:'noopener noreferrer'}:{})});
 const rows=[...(g.address?[row('pin',el('span',{textContent:g.address}))]:[]),...(g.phone?[row('phone',link('tel:'+g.phone,g.phone))]:[]),...(g.email?[row('mail',link('mailto:'+g.email,g.email))]:[])];
 $('#fLoc').replaceChildren(...(rows.length?rows:[el('p',{className:'muted',textContent:t('notProvided')})]),...(g.maps?[el('a',{className:'btn',href:g.maps,target:'_blank',rel:'noopener noreferrer'},ic('pin'),t('directions'))]:[]));
 const soc=(href,icon,label)=>el('a',{href,target:'_blank',rel:'noopener noreferrer',ariaLabel:label,title:label},ic(icon));
 $('#fSocial').replaceChildren(...(g.instagram?[soc(g.instagram,'insta','Instagram')]:[]),...(g.website?[soc(g.website,'globe','Website')]:[]),...(g.maps?[soc(g.maps,'pin','Google Maps')]:[]));
 $('#newsEmail').placeholder=t('newsPh');$('#newsEmail').ariaLabel=t('newsH');
 $('#copy').textContent=`© ${new Date().getFullYear()} ${g.name||'SONMARI'}. ${t('unofficial')}`;
}
$('#news').onsubmit=e=>{e.preventDefault();$('#newsMsg').textContent=t('newsNote')};

// Photographs: real photos when supplied (Admin → Settings), otherwise the WebGL scene / designed panels.
const photo=(sel,url)=>{const n=$(sel);if(url){n.style.backgroundImage=`url("${url}")`;n.classList.add('has')}};
photo('#storyPhoto',D.photos?.story);photo('#bannerPhoto',D.photos?.banner);
const heroUrl=D.photos?.hero||D.gallery.find(g=>g.hero)?.image;
if(heroUrl)$('#heroVisual').prepend(el('img',{src:heroUrl,alt:'',className:'hero-img'}));
else{const cv=el('canvas',{id:'gl',ariaHidden:'true'});$('#heroVisual').prepend(cv);
 import('./hero3d.js?v=70edcf7e').then(m=>{if(!m.startHero(cv,{still:calm||(navigator.hardwareConcurrency||4)<=2,scale:innerWidth<800?.5:.7}))cv.remove()}).catch(()=>cv.remove())}

const ids=['home','story','specials','menu','gallery','reservations','contact'];
function spy(){let c=ids[0];for(const id of ids){const s=document.getElementById(id);if(s&&!s.hidden&&s.getBoundingClientRect().top<innerHeight*.35)c=id}
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)c='contact';
 $$('#links a').forEach(a=>a.getAttribute('href')==='#'+c?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}
addEventListener('scroll',()=>{$('#nav').classList.toggle('solid',scrollY>40);spy();if(!calm&&scrollY<innerHeight)$('#heroVisual').style.transform=`translateY(${scrollY*.06}px)`},{passive:true});
const burger=$('#burger');const menuState=o=>{$('#nav').classList.toggle('open',o);burger.ariaExpanded=String(o)};
burger.onclick=()=>menuState(!$('#nav').classList.contains('open'));$('#links').onclick=()=>menuState(false);
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('on')),{rootMargin:'0px 0px -40px'});
$$('.reveal').forEach(n=>io.observe(n));
render();spy();
if(location.hash==='#menu')openMenu();
