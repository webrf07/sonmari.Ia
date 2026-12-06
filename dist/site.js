import {STRINGS} from './i18n.js?v=41581b58';
import {zonedNow} from './validate.js?v=41581b58';
const $=s=>document.querySelector(s);
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const store={get(){try{return localStorage.getItem('lang')}catch{return null}},set(v){try{localStorage.setItem('lang',v)}catch{}}};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
// The GitHub Pages build adds this tag: no backend, data comes from a local file.
const isStatic=!!document.querySelector('meta[name="static-demo"]');
const preview=new URLSearchParams(location.search).has('preview');
async function load(){
 try{
  let res=await fetch(isStatic?'demo-data.json?v=41581b58':preview?'api/admin/preview':'api/public');
  if(!res.ok&&preview&&!isStatic)res=await fetch('api/public');
  if(!res.ok)throw new Error(res.status);
  return await res.json();
 }catch(err){
  let saved;try{saved=localStorage.getItem('lang')}catch{}
  const s=STRINGS[saved]||STRINGS.en;document.querySelector('#state').textContent=s.loadError;document.body.classList.add('failed');throw err;
 }
}
const D=await load();
document.querySelector('#state').remove();
// Broken image: show a neutral placeholder instead.
const FALLBACK='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#241014"/><circle cx="200" cy="150" r="50" fill="none" stroke="#B89A62"/></svg>');
addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.src!==FALLBACK)i.src=FALLBACK},true);
let lang=store.get();if(!D.languages.enabled.includes(lang))lang=D.languages.default;
let list=[],index=0,zoom=1;
const t=k=>D.translations[lang]?.[k]||STRINGS[lang][k]||k;
const field=(i,base)=>i[`${base}_${lang}`]||i[`${base}_en`]||(base==='category'?i.category:'')||'';

function render(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
 const h=t('h1');$('#h1').setAttribute('aria-label',h);
 $('#h1').replaceChildren(...h.split(' ').flatMap((w,i)=>[el('span',{textContent:w,ariaHidden:'true',style:`animation-delay:${.6+i*.15}s`}),' ']));
 $('#langs').replaceChildren(...D.languages.enabled.map(l=>el('button',{type:'button',textContent:{en:'EN',ja:'日本語',ko:'한국어'}[l],ariaPressed:String(l===lang),onclick(){lang=l;store.set(l);render();if(!calm)document.querySelector('main').animate([{opacity:.2},{opacity:1}],500)}})));
 $('#demo').hidden=$('#ribbon').hidden=!D.demo;
 const name=D.general.name||'SONMARI';document.querySelectorAll('.logo,.mark').forEach(n=>n.textContent=name);
 for(const b of box.querySelectorAll('[data-a]'))b.ariaLabel=t({prev:'prev',next:'next',in:'zoomIn',out:'zoomOut',full:'full',close:'close'}[b.dataset.a]);
 cat='';menuUI();featured();gallery();form();info();
}
let cur='dinner',cat='';
function menuUI(){
 $('#tabs').replaceChildren(...['dinner','lunch','drink'].map(m=>el('button',{type:'button',className:'tab',ariaPressed:String(cur===m),textContent:t(m),onclick(){cur=m;cat='';menuUI()}})));
 const all=D.menu.filter(i=>i.menu===cur),cats=[...new Set(all.map(i=>field(i,'category')))];
 $('#chips').replaceChildren(...['',...cats].map(c=>el('button',{type:'button',className:'chip',ariaPressed:String(cat===c),textContent:c||t('all'),onclick(){cat=c;menuUI()}})));
 const q=$('#q');q.placeholder=q.ariaLabel=t('search');const term=q.value.trim().toLowerCase();
 const items=all.filter(i=>(!cat||field(i,'category')===cat)&&(!term||['name_en','name_ja','name_ko','desc_en','desc_ja','desc_ko'].some(k=>(i[k]||'').toLowerCase().includes(term))));
 const groups=items.reduce((m,i)=>{const k=field(i,'category');return m.set(k,[...(m.get(k)||[]),i])},new Map());
 const out=$('#menuList');
 out.replaceChildren(...(items.length?[...groups].map(([c,g])=>el('div',{className:'group'},el('h3',{textContent:c}),...g.map(dish))):[el('p',{textContent:t(all.length?'noResults':'menuEmpty')})]));
 if(!calm)out.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});
}
$('#q').oninput=()=>menuUI();
const dish=i=>el('div',{className:'dish'+(i.available?'':' off')},...(i.image?[el('img',{src:i.image,alt:field(i,'name'),loading:'lazy'})]:[]),
 el('div',{},el('strong',{textContent:field(i,'name')+(i.raw?' *':'')}),...(i.veg?[el('span',{className:'badge',textContent:'V',title:t('vegT')})]:[]),...(i.limited?[el('span',{className:'badge',textContent:t('limitedT')})]:[]),...(i.available?[]:[el('span',{className:'badge',textContent:t('soldOut')})]),
  ...(field(i,'desc')?[el('p',{textContent:field(i,'desc')})]:[])),el('span',{className:'price',textContent:i.price||''}));
function featured(){
 const seen=new Set(),f=D.menu.filter(i=>i.featured&&i.available&&!seen.has(i.name_en)&&seen.add(i.name_en));
 $('#featured').hidden=!f.length;
 $('#featList').replaceChildren(...f.map(i=>el('div',{className:'feat'},el('h3',{textContent:field(i,'name')}),el('p',{textContent:field(i,'desc')}),el('span',{className:'price',textContent:i.price}))));
}
function gallery(){
 const g=D.gallery,hero=g.find(x=>x.hero);
 if(hero)$('#heroBg').style.backgroundImage=`linear-gradient(#080808aa,#080808dd),url(${hero.image})`;
 $('#gallery').hidden=!g.length;document.querySelector('#links a[href="#gallery"]').hidden=!g.length;
 $('#grid').replaceChildren(...(g.length?g.map((x,i)=>el('button',{type:'button',onclick:()=>openBox(g.map(y=>y.image),i)},el('img',{src:x.image,alt:x.caption||'',loading:'lazy'}),x.caption?el('small',{textContent:x.caption}):'')):[el('p',{textContent:t('galleryEmpty')})]));
}
const box=$('#box'),big=$('#big');
function paint(){big.src=list[index];big.alt=D.gallery.find(g=>g.image===list[index])?.caption||t('galleryH');big.style.transform='';big.style.height=zoom===1?'':`${zoom*100}%`;big.style.maxWidth=zoom===1?'':'none';
 for(const a of ['prev','next'])box.querySelector(`[data-a=${a}]`).hidden=list.length<2}
function openBox(l,i){list=l;index=i;zoom=1;paint();box.showModal()}
function act(a){
 if(a==='close')return box.close();
 if(a==='full')return document.fullscreenElement?document.exitFullscreen():box.requestFullscreen?.();
 if(a==='in')zoom=Math.min(zoom+.5,4);if(a==='out')zoom=Math.max(zoom-.5,1);
 if(a==='prev'||a==='next'){index=(index+(a==='next'?1:list.length-1))%list.length;zoom=1}
 paint();
}
box.querySelectorAll('[data-a]').forEach(b=>{b.onclick=()=>act(b.dataset.a);b.ariaLabel={prev:'Previous',next:'Next',in:'Zoom in',out:'Zoom out',full:'Fullscreen',close:'Close'}[b.dataset.a]});
box.onkeydown=e=>{const a={ArrowLeft:'prev',ArrowRight:'next','+':'in','-':'out'}[e.key];if(a&&(list.length>1||!['prev','next'].includes(a)))act(a)};
let x0=null;box.ontouchstart=e=>x0=e.touches.length===1&&zoom===1?e.touches[0].clientX:null;
box.ontouchend=e=>{const d=x0===null?0:e.changedTouches[0].clientX-x0;if(Math.abs(d)>60&&list.length>1)act(d<0?'next':'prev')};

function form(){
 const f=$('#form'),b=D.booking,keep=Object.fromEntries(new FormData(f));
 const wrap=(name,node,label=name,wide='')=>{node.name=name;node.id=name;node.value=keep[name]??node.value;return el('label',{className:wide},t(label),node,el('span',{className:'err',id:'e_'+name}))};
 const input=(type,extra={})=>el('input',{type,...extra});
 const select=(opts,value)=>{const s=el('select',{},...opts.map(([v,l])=>el('option',{value:v,textContent:l})));s.value=value??opts[0][0];return s};
 const mins=s=>+s.slice(0,2)*60+ +s.slice(3),times=[];
 for(let m=mins(b.open);m<=mins(b.close);m+=Math.max(5,+b.interval))times.push(String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0'));
 const today=zonedNow(b.timezone).date,day=n=>new Date(Date.parse(today)+n*864e5).toISOString().slice(0,10);
 const count=(from,to)=>Array.from({length:to-from+1},(_,i)=>[from+i,from+i]);
 const choice=keys=>keys.map(k=>[k,t(k)]);
 f.replaceChildren(
  wrap('name',input('text',{autocomplete:'name'})),
  wrap('dial',select([['+1','+1'],['+81','+81'],['+82','+82'],['+33','+33'],['+44','+44'],['+61','+61'],['+86','+86'],['+971','+971'],['+212','+212'],['+213','+213'],['+216','+216']])),
  wrap('phone',input('tel',{autocomplete:'tel-national'})),wrap('email',input('email',{autocomplete:'email'})),
  wrap('date',input('date',{min:day(0),max:day(+b.advanceDays)})),wrap('time',select(times.map(v=>[v,v]))),
  wrap('guests',select(count(+b.minParty,+b.maxParty))),wrap('tables',select(count(1,+b.maxTables))),
  wrap('seating',select(choice(['any','indoor','outdoor']))),wrap('occasion',select(choice(['regular','birthday','anniversary','business','other']))),
  wrap('requests',el('textarea',{maxLength:1000}),'requests','wide'),wrap('message',el('textarea',{maxLength:1000}),'message','wide'),
  el('p',{textContent:b.policy||'',className:'wide'}),
  el('button',{textContent:b.enabled?t(D.demo?'demoBtn':'submit'):t('disabled'),disabled:!b.enabled,className:'btn solid'}));
}
$('#form').onsubmit=async e=>{
 e.preventDefault();const f=e.target;f.querySelectorAll('.err').forEach(n=>n.textContent='');
 const values=Object.fromEntries(new FormData(f));
 const send=f.querySelector('button');send.disabled=true;
 let r,j;try{
  if(isStatic){ // validated in the browser only: nothing is sent or stored
   const {validateReservation}=await import('./validate.js?v=41581b58');
   const {errors}=validateReservation(values,D.booking);
   if(!errors.date&&(D.hours.holidays.includes(values.date)||D.hours.week[new Date(values.date+'T00:00:00Z').getUTCDay()].closed))errors.date='closed';
   r={ok:!Object.keys(errors).length};j={errors,stored:false};
  }else{r=await fetch('api/reservations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});j=await r.json()}
 }catch{r={ok:false};j={}}
 send.disabled=false;
 if(r.ok){f.reset();f.hidden=true;$('#done').hidden=false;$('#done').textContent=t(j.stored?'sent':'demoDone');return}
 const errs=j.errors||{name:r.status===429?'rate':'required'};
 if(!j.errors&&r.status!==429){const n=$('#e_name');n.textContent=t('loadError');return}
 for(const [k,v] of Object.entries(errs)){const n=$('#e_'+k);if(n)n.textContent=t('err_'+v)}
 f.querySelector('#'+Object.keys(errs)[0])?.focus();
};
function info(){
 const g=D.general,days=[...Array(7)].map((_,i)=>new Intl.DateTimeFormat(lang,{weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2023,0,1+i))));
 const hours=D.hours.week.map((d,i)=>d.closed?`${days[i]}: ${t('closed')}`:(d.lunch||d.dinner)?`${days[i]}: ${[d.lunch,d.dinner].filter(Boolean).join(' / ')}`:null).filter(Boolean);
 const link=(href,text)=>el('a',{href,textContent:text,target:'_blank',rel:'noopener noreferrer',className:'btn'});
 // Only show what has been provided; nothing is invented.
 $('#info').replaceChildren(
  ...(g.address?[el('p',{textContent:`${t('address')}: ${g.address}`})]:[]),
  ...(g.phone?[el('p',{},el('a',{href:'tel:'+g.phone,textContent:g.phone}))]:[]),
  ...(g.email?[el('p',{},el('a',{href:'mailto:'+g.email,textContent:g.email}))]:[]),
  ...(hours.length?[el('h3',{textContent:t('hoursT')}),...hours.map(h=>el('div',{textContent:h}))]:[]),
  el('p',{},...(g.maps?[link(g.maps,'⌖ '+t('directions'))]:[]),...(g.instagram?[link(g.instagram,'◎ Instagram')]:[]),...(g.website?[link(g.website,'🌐 Website')]:[])));
}
addEventListener('scroll',()=>{$('#nav').classList.toggle('solid',scrollY>40);if(!calm&&scrollY<innerHeight)$('#heroBg').style.transform=`translateY(${scrollY*.15}px)`},{passive:true});
const burger=$('#burger');const menuState=o=>{$('#nav').classList.toggle('open',o);burger.ariaExpanded=String(o)};
burger.onclick=()=>menuState(!$('#nav').classList.contains('open'));$('#links').onclick=()=>menuState(false);
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('on')),{rootMargin:'0px 0px -60px'});
document.querySelectorAll('.reveal').forEach(n=>io.observe(n));
// Real-time WebGL hero (lazy, no dependencies). Falls back to the CSS gradient if WebGL is unavailable.
{const cv=el('canvas',{id:'gl',ariaHidden:'true'});$('#home').prepend(cv);
 import('./hero3d.js?v=41581b58').then(m=>{if(!m.startHero(cv,{still:calm||(navigator.hardwareConcurrency||4)<=2,scale:innerWidth<800?.5:.7}))cv.remove()}).catch(()=>cv.remove())}
render();
