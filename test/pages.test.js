import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {validateReservation,zonedNow} from '../server/validate.js';
const root=new URL('..',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),has=p=>existsSync(new URL(p,root));
const snapshot=()=>readdirSync(new URL('dist',root),{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.parentPath.split('dist')[1]+'/'+e.name+':'+readFileSync(e.parentPath+'/'+e.name,'base64')).sort().join('|');

test('committed dist/ matches a fresh build',()=>{const before=snapshot();execFileSync('node',['scripts/build-pages.js'],{cwd:root});assert.equal(snapshot(),before,'run npm run build:pages and commit dist/')});
test('static demo files and asset paths',()=>{
 for(const f of ['index.html','site.js','site.css','i18n.js','validate.js','demo-data.json','assets','hero3d.js'])assert.ok(has('dist/'+f),f);
 for(const f of ['admin.html','admin.js','admin-base.css','server','data','menu-dinner.jpg'])assert.ok(!has('dist/'+f),f+' must not be published');
 const html=read('dist/index.html');assert.ok(html.includes('name="static-demo"'));assert.ok(!/(src|href)="\//.test(html),'root-relative URL');
 const d=JSON.parse(read('dist/demo-data.json'));
 for(const p of d.gallery.map(g=>g.image)){assert.ok(!p.startsWith('/'));assert.ok(has('dist/'+p),p)}
 assert.ok(d.menu.length>100&&d.menu.every(i=>i.name_en&&i.price&&!/placeholder/i.test(i.name_en)));
 assert.ok(!has('dist/assets/menu-dinner.jpg'),'menu photos are reference only');
 assert.ok(['Hikari-Don','Uni Box (250g)','Heiwa "Kid" 300ml'].every(n=>d.menu.some(i=>i.name_en===n)));
});
test('validation uses the restaurant time zone',()=>{
 assert.deepEqual(zonedNow('Asia/Tokyo',new Date('2030-01-01T20:00:00Z')),{date:'2030-01-02',time:'05:00'});
 const rules={timezone:'UTC',interval:30,open:'11:00',close:'21:00',minParty:1,maxParty:8,maxTables:2,advanceDays:30};
 const b={name:'A',dial:'+1',phone:'2135550100',date:new Date(Date.now()+864e5).toISOString().slice(0,10),time:'19:00',guests:2,tables:1};
 assert.deepEqual(validateReservation(b,rules).errors,{});
 assert.equal(validateReservation({...b,time:'19:10'},rules).errors.time,'range');
 assert.equal(validateReservation({...b,guests:9},rules).errors.guests,'range');
});
