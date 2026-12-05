import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
process.env.DATA_DIR=mkdtempSync(tmpdir()+'/son-');
const {server}=await import('../server/index.js');
const {db,hashPassword}=await import('../server/db.js');
const {STRINGS,KEYS}=await import('../public/i18n.js');

test('translations are complete',()=>{for(const l of ['en','ja','ko'])for(const k of KEYS)assert.ok(STRINGS[l][k],l+':'+k)});

test('api',async t=>{
 await new Promise(r=>server.listen(0,r));t.after(()=>server.close());
 const base='http://localhost:'+server.address().port;
 const call=(p,body,cookie,method=body?'POST':'GET')=>fetch(base+p,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{})},body:body&&JSON.stringify(body)});
 for(const p of ['reservations','menu','settings/general','preview'])assert.equal((await call('/api/admin/'+p)).status,401);
 const booking={name:'Test',dial:'+1',phone:'2135550100',date:new Date(Date.now()+864e5).toISOString().slice(0,10),time:'19:00',guests:2,tables:1};
 assert.equal((await call('/api/reservations',{})).status,422);
 assert.deepEqual(await (await call('/api/reservations',booking)).json(),{demo:true,stored:false});
 assert.equal(db.prepare('SELECT COUNT(*) n FROM reservations').get().n,0);
 db.prepare('INSERT INTO admins(email,hash) VALUES(?,?)').run('a@b.co',hashPassword('correct-horse-battery'));
 assert.equal((await call('/api/login',{email:'a@b.co',password:'wrong'})).status,401);
 const login=await call('/api/login',{email:'a@b.co',password:'correct-horse-battery'});
 const c=login.headers.get('set-cookie').split(';')[0];
 await call('/api/admin/menu',{menu:'dinner',name_en:'Draft'},c);
 assert.equal((await (await call('/api/public')).json()).menu.length,0);
 await call('/api/admin/menu/1',{published:true},c);
 assert.equal((await (await call('/api/public')).json()).menu.length,1);
 assert.equal((await call('/api/admin/reservations',booking,c)).status,200);
 assert.equal((await call('/api/admin/reservations/1',{status:'CONFIRMED'},c)).status,200);
 assert.equal((await call('/api/admin/settings/general',{website:'javascript:alert(1)'},c)).status,422);
 assert.equal((await call('/api/admin/upload',{data:Buffer.from('<svg/>').toString('base64')},c)).status,422);
 assert.equal((await fetch(base+'/..%2fserver%2findex.js')).status,404);
 await call('/api/admin/logout',{},c);
 assert.equal((await call('/api/admin/me',null,c)).status,401);
});
