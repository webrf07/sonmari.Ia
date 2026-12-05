import {STRINGS} from './i18n.js';
const $=s=>document.querySelector(s);
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const store={get(){try{return localStorage.getItem('lang')}catch{return null}},set(v){try{localStorage.setItem('lang',v)}catch{}}};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
// The GitHub Pages build adds this tag: no backend, data comes from a local file.
const isStatic=!!document.querySelector('meta[name="static-demo"]');
const preview=new URLSearchParams(location.search).has('preview');
let res=await fetch(isStatic?'demo-data.json':preview?'api/admin/preview':'api/public');
if(!res.ok&&preview)res=await fetch('api/public');
const D=await res.json();
let lang=store.get();if(!D.languages.enabled.includes(lang))lang=D.languages.default;
let current=null,list=[],index=0,zoom=1;
const t=k=>D.translations[lang]?.[k]||STRINGS[lang][k]||k;
const field=(i,base)=>i[`${base}_${lang}`]||i[`${base}_en`]||'';

function render(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
 const h=t('h1');$('#h1').setAttribute('aria-label',h);
 $('#h1').replaceChildren(...h.split(' ').flatMap((w,i)=>[el('span',{textContent:w,ariaHidden:'true',style:`animation-delay:${.6+i*.15}s`}),' ']));
 $('#langs').replaceChildren(...D.languages.enabled.map(l=>el('button',{type:'button',textContent:{en:'EN',ja:'日本語',ko:'한국어'}[l],ariaPressed:String(l===lang),onclick(){lang=l;store.set(l);render();if(!calm)document.querySelector('main').animate([{opacity:.2},{opacity:1}],500)}})));
 $('#demo').hidden=!D.demo;
 cards();showMenu(current);gallery();form();info();
}
function cards(){
 $('#cards').replaceChildren(...['dinner','lunch','drink'].map(m=>{
  const c=el('button',{type:'button',className:'card',ariaPressed:String(current===m),onclick(){current=m;cards();showMenu(m)}},el('span',{textContent:t(m)}));
  c.style.backgroundImage=`url(${D.menuImages[m]})`;
  if(!calm){c.onpointermove=e=>{const r=c.getBoundingClientRect();c.style.transform=`rotateY(${((e.clientX-r.left)/r.width-.5)*10}deg) rotateX(${(.5-(e.clientY-r.top)/r.height)*10}deg)`};c.onpointerleave=()=>c.style.transform=''}
  return c;
 }));
}
function showMenu(m){
 if(!m)return;
 const src=D.menuImages[m],open=()=>openBox([src],0);
 const items=D.menu.filter(i=>i.menu===m);
 $('#menuPanel').replaceChildren(
  el('div',{className:'sheet'},el('img',{src,alt:t(m),onclick:open}),el('button',{type:'button',textContent:t('full'),onclick:open})),
  el('div',{className:'items'},...items.map(i=>el('div',{className:'item'},...(i.image?[el('img',{src:i.image,alt:'',loading:'lazy'})]:[]),
   el('div',{style:'flex:1'},el('strong',{textContent:field(i,'name')}),el('div',{textContent:field(i,'desc')}),el('small',{textContent:[i.category,i.available?'':t('soldOut')].filter(Boolean).join(' · ')})),el('span',{textContent:i.price||''})))));
}
function gallery(){
 const g=D.gallery,hero=g.find(x=>x.hero);
 if(hero)$('#heroBg').style.backgroundImage=`linear-gradient(#080808aa,#080808dd),url(${hero.image})`;
 $('#grid').replaceChildren(...(g.length?g.map((x,i)=>el('button',{type:'button',onclick:()=>openBox(g.map(y=>y.image),i)},el('img',{src:x.image,alt:x.caption||'',loading:'lazy'}),x.caption?el('small',{textContent:x.caption}):'')):[el('p',{textContent:t('galleryEmpty')})]));
}
const box=$('#box'),big=$('#big');
function paint(){big.src=list[index];big.style.transform='';big.style.height=zoom===1?'':`${zoom*100}%`;big.style.maxWidth=zoom===1?'':'none';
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
 const day=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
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
  el('button',{textContent:b.enabled?t('submit'):t('disabled'),disabled:!b.enabled,className:'btn solid'}));
}
$('#form').onsubmit=async e=>{
 e.preventDefault();const f=e.target;f.querySelectorAll('.err').forEach(n=>n.textContent='');
 const values=Object.fromEntries(new FormData(f));
 let r,j;try{
  if(isStatic){ // validated in the browser only: nothing is sent or stored
   const {validateReservation}=await import('./validate.js');
   const {errors}=validateReservation(values,D.booking);
   r={ok:!Object.keys(errors).length};j={errors,stored:false};
  }else{r=await fetch('api/reservations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});j=await r.json()}
 }catch{r={ok:false};j={}}
 if(r.ok){f.reset();f.hidden=true;$('#done').hidden=false;$('#done').textContent=t(j.stored?'sent':'demoDone');return}
 const errs=j.errors||{name:r.status===429?'rate':'required'};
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
render();
