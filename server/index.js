import http from 'node:http';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {randomBytes,createHash} from 'node:crypto';
import path from 'node:path';
import {db,DATA,DEFAULTS,getSetting,setSetting,checkPassword,hashPassword,seedMenu} from './db.js';
import {validateReservation,zonedNow,STATUSES} from './validate.js';

const PROD=process.env.APP_MODE==='production';
const PUB=path.resolve(import.meta.dirname,'../public');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const sha=s=>createHash('sha256').update(s).digest('hex');
const hits=new Map();
const DUMMY=hashPassword(randomBytes(16).toString('hex')); // equal login timing for unknown emails
const clientIp=req=>(process.env.TRUST_PROXY&&req.headers['x-forwarded-for']?.split(',').at(-1).trim())||req.socket.remoteAddress;
const sameHost=(o,h)=>{try{return new URL(o).host===h}catch{return false}};
function limited(key,max,ms){const now=Date.now();if(hits.size>10_000)hits.clear();const a=(hits.get(key)||[]).filter(t=>now-t<ms);a.push(now);hits.set(key,a);return a.length>max}
const send=(res,code,obj,headers={})=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...headers});res.end(JSON.stringify(obj))};
async function body(req,max=100_000){const c=[];let n=0;for await(const x of req){n+=x.length;if(n>max)throw Object.assign(new Error('too large'),{status:413});c.push(x)}
 try{const v=JSON.parse(Buffer.concat(c).toString()||'{}');if(v&&typeof v==='object')return v}catch{}throw Object.assign(new Error('bad json'),{status:400})}
function session(req){const t=/(?:^|; )sid=([a-f0-9]{64})/.exec(req.headers.cookie||'')?.[1];if(!t)return null;
 return db.prepare('SELECT a.id,a.email FROM sessions s JOIN admins a ON a.id=s.admin_id WHERE s.token=? AND s.expires>?').get(sha(t),Date.now())||null}
const cookie=(v,age)=>`sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${PROD?'; Secure':''}`;
const MENUS=['dinner','lunch','drink'];
const url_ok=v=>!v||/^https:\/\//.test(v);
const TABLES={
 menu:{table:'menu_items',cols:['menu','category','category_ja','category_ko','name_en','name_ja','name_ko','desc_en','desc_ja','desc_ko','price','image','available','published','featured','veg','limited','raw','position']},
 gallery:{table:'gallery',cols:['image','caption','hero','published','position']}};
const imageOk=v=>!v||/^\/(uploads|assets)\/[\w.-]+$/.test(v);

function publicData(preview){
 const where=preview?'':'WHERE published=1';
 const {policy,enabled,interval,open,close,minParty,maxParty,maxTables,advanceDays,timezone}=getSetting('booking');
 return {demo:!PROD,general:getSetting('general'),hours:getSetting('hours'),booking:{policy,enabled,interval,open,close,minParty,maxParty,maxTables,advanceDays,timezone},
  languages:getSetting('languages'),translations:getSetting('translations'),photos:getSetting('photos'),
  menu:db.prepare(`SELECT * FROM menu_items ${where} ORDER BY position,id`).all(),gallery:db.prepare(`SELECT * FROM gallery ${where} ORDER BY position,id`).all()};
}

async function api(req,res,url){
 const p=url.pathname.slice(5).split('/'),m=req.method,ip=clientIp(req);
 if(m!=='GET'){ // CSRF: JSON only, same origin
  if(!(req.headers['content-type']||'').startsWith('application/json'))return send(res,415,{error:'json only'});
  if(req.headers.origin&&!sameHost(req.headers.origin,req.headers.host))return send(res,403,{error:'origin'});
 }
 if(p[0]==='public'&&m==='GET')return send(res,200,publicData(false));
 if(p[0]==='reservations'&&m==='POST'){
  if(limited('r'+ip,10,600_000))return send(res,429,{error:'rate'});
  const rules=getSetting('booking');if(!rules.enabled)return send(res,403,{error:'disabled'});
  const {data,errors}=validateReservation(await body(req),rules);
  const h=getSetting('hours');
  if(!errors.date&&(h.holidays.includes(data.date)||h.week[new Date(data.date+'T00:00:00Z').getUTCDay()].closed))errors.date='closed';
  if(Object.keys(errors).length)return send(res,422,{errors});
  if(!PROD)return send(res,200,{demo:true,stored:false}); // demo: visitor data is never saved
  // No await between check and insert, so two requests cannot both take the last place (single server process).
  const used=db.prepare("SELECT COALESCE(SUM(guests),0) g,COALESCE(SUM(tables),0) t,COALESCE(SUM(dial=? AND phone=?),0) dup FROM reservations WHERE date=? AND time=? AND status IN('PENDING','CONFIRMED')").get(data.dial,data.phone,data.date,data.time);
  if(used.dup)return send(res,422,{errors:{time:'duplicate'}});
  if(used.g+data.guests>rules.maxGuestsPerSlot||used.t+data.tables>rules.maxTablesPerSlot)return send(res,422,{errors:{time:'full'}});
  insert('reservations',data);return send(res,201,{demo:false,stored:true,status:'PENDING'});
 }
 if(p[0]==='login'&&m==='POST'){
  if(limited('l'+ip,8,900_000))return send(res,429,{error:'Too many attempts. Try again later.'});
  const {email,password}=await body(req);
  const a=db.prepare('SELECT * FROM admins WHERE email=?').get(String(email||'').toLowerCase());
  const ok=checkPassword(String(password||'').slice(0,200),a?.hash||DUMMY);
  if(!a||!ok)return send(res,401,{error:'Invalid email or password.'});
  const t=randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(t),a.id,Date.now()+8*36e5);
  return send(res,200,{ok:true},{'Set-Cookie':cookie(t,8*3600)});
 }
 if(p[0]!=='admin')return send(res,404,{error:'not found'});
 const user=session(req);if(!user)return send(res,401,{error:'unauthorized'});
 const [,what,id]=p;
 if(what==='me')return send(res,200,{email:user.email,demo:!PROD,today:zonedNow(getSetting('booking').timezone).date});
 if(what==='logout'&&m==='POST'){db.prepare('DELETE FROM sessions WHERE admin_id=?').run(user.id);return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)})}
 if(what==='preview')return send(res,200,publicData(true));
 if(what==='reservations'){
  if(m==='GET')return send(res,200,db.prepare('SELECT * FROM reservations ORDER BY date,time').all());
  if(m==='DELETE'){const r=db.prepare('DELETE FROM reservations WHERE id=?').run(Number(id));return send(res,r.changes?200:404,{ok:!!r.changes})}
  const b=await body(req);
  const old=id?db.prepare('SELECT * FROM reservations WHERE id=?').get(Number(id)):{status:'PENDING'};
  if(!old)return send(res,404,{error:'not found'});
  const status=b.status??old.status;
  if(!STATUSES.includes(status))return send(res,422,{errors:{status:'invalid'}});
  const {data,errors}=validateReservation({...old,...b},getSetting('booking'),false);
  if(Object.keys(errors).length)return send(res,422,{errors});
  if(id)update('reservations',Number(id),{...data,status});else insert('reservations',{...data,status,demo:PROD?0:1});
  return send(res,200,{ok:true});
 }
 if(TABLES[what]){
  const {table,cols}=TABLES[what];
  if(m==='GET')return send(res,200,db.prepare(`SELECT * FROM ${table} ORDER BY position,id`).all());
  if(m==='DELETE'){db.prepare(`DELETE FROM ${table} WHERE id=?`).run(Number(id));return send(res,200,{ok:true})}
  const b=await body(req),row={};
  for(const c of cols)if(c in b)row[c]=typeof b[c]==='number'||typeof b[c]==='boolean'?Number(b[c]):String(b[c]).slice(0,1000);
  if(!imageOk(row.image))return send(res,422,{error:'invalid image path'});
  if(what==='menu'&&((!id&&!row.name_en)||('menu' in row&&!MENUS.includes(row.menu))||(!id&&!row.menu)))return send(res,422,{error:'menu and English name are required'});
  if(what==='gallery'&&!id&&!row.image)return send(res,422,{error:'image required'});
  if(what==='gallery'&&row.hero)db.exec('UPDATE gallery SET hero=0');
  if(!Object.keys(row).length)return send(res,422,{error:'nothing to save'});
  if(id)update(table,Number(id),row);else insert(table,row);
  return send(res,200,{ok:true});
 }
 if(what==='settings'){
  if(!(id in DEFAULTS))return send(res,404,{error:'not found'});
  if(m==='GET')return send(res,200,getSetting(id));
  const b=await body(req),next={...DEFAULTS[id],...getSetting(id),...b};
  if(id==='general'&&!['instagram','maps','website'].every(k=>url_ok(next[k])))return send(res,422,{error:'links must start with https://'});
  if(id==='photos'&&!['hero','story','banner'].every(k=>imageOk(next[k])))return send(res,422,{error:'invalid image path'});
  if(id==='languages'&&(!Array.isArray(next.enabled)||!next.enabled.includes(next.default)||!next.enabled.every(l=>['en','ja','ko'].includes(l))))return send(res,422,{error:'default language must be enabled'});
  if(id==='hours'&&(next.week?.length!==7||!Array.isArray(next.holidays)))return send(res,422,{error:'invalid hours'});
  if(id==='booking'){
   const int=(k,min,max)=>Number.isInteger(next[k])&&next[k]>=min&&next[k]<=max,hm=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
   try{zonedNow(next.timezone)}catch{return send(res,422,{error:'unknown time zone (use e.g. Europe/Paris)'})}
   if(!(int('interval',5,240)&&int('minParty',1,100)&&int('maxParty',next.minParty,100)&&int('maxTables',1,20)&&int('maxGuestsPerSlot',1,1000)&&int('maxTablesPerSlot',1,500)&&int('advanceDays',0,730)&&hm(next.open)&&hm(next.close)&&next.open<=next.close))return send(res,422,{error:'invalid reservation settings'});
  }
  setSetting(id,next);return send(res,200,{ok:true});
 }
 if(what==='upload'&&m==='POST'){
  const {data}=await body(req,7_000_000),buf=Buffer.from(String(data||''),'base64');
  const ext=buf.subarray(0,3).toString('hex')==='ffd8ff'?'.jpg':buf.subarray(0,4).toString('hex')==='89504e47'?'.png':buf.subarray(8,12).toString()==='WEBP'?'.webp':null;
  if(!ext||buf.length>5_000_000)return send(res,422,{error:'JPG, PNG or WEBP up to 5 MB'});
  const name=randomBytes(12).toString('hex')+ext;await writeFile(`${DATA}/uploads/${name}`,buf);
  return send(res,200,{path:'/uploads/'+name});
 }
 send(res,404,{error:'not found'});
}
function insert(t,row){const k=Object.keys(row);db.prepare(`INSERT INTO ${t}(${k}) VALUES(${k.map(()=>'?')})`).run(...Object.values(row))}
function update(t,id,row){db.prepare(`UPDATE ${t} SET ${Object.keys(row).map(k=>k+'=?')} WHERE id=?`).run(...Object.values(row),id)}

export const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','same-origin');
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
 try{
  const url=new URL(req.url,'http://x');
  if(url.pathname.startsWith('/api/'))return await api(req,res,url);
  if(url.pathname==='/validate.js'){res.writeHead(200,{'Content-Type':TYPES['.js']});return res.end(await readFile(path.resolve(import.meta.dirname,'validate.js')))}
  let rel=decodeURIComponent(url.pathname),root=PUB;
  if(rel==='/')rel='/index.html';
  else if(rel==='/admin/login'||/^\/admin(\/(reservations|menu|gallery|hours|languages|settings))?\/?$/.test(rel))rel='/admin.html';
  else if(rel.startsWith('/uploads/'))root=path.resolve(DATA);
  const file=path.join(root,path.normalize(rel));
  if(!file.startsWith(root+path.sep)||!TYPES[path.extname(file)])throw 0;
  const buf=await readFile(file);res.writeHead(200,{'Content-Type':TYPES[path.extname(file)]});res.end(buf);
 }catch(e){if(e?.status)return send(res,e.status,{error:e.message});if(req.url.startsWith('/api/')){console.error(e);return send(res,500,{error:'server error'})}res.writeHead(404);res.end('Not found')}
});
if(process.argv[1]===import.meta.filename){
 seedMenu();
 if(PROD&&!process.env.DATA_DIR){console.error('Set DATA_DIR to persistent storage before running in production.');process.exit(1)}
 const port=process.env.PORT||3000;server.listen(port,()=>console.log(`SONMARI ${PROD?'PRODUCTION':'DEMO'} http://localhost:${port}`))}
