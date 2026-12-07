// Manual browser check (needs Playwright installed):  node test/browser.mjs
import http from 'node:http';import {readFile} from 'node:fs/promises';import path from 'node:path';
import {createRequire} from 'node:module';import {execSync} from 'node:child_process';import assert from 'node:assert/strict';
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=path.resolve(import.meta.dirname,'..'),PREFIX='/sonmari.Ia/';
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const srv=http.createServer(async(q,r)=>{let p=new URL(q.url,'http://x').pathname;if(!p.startsWith(PREFIX)){r.writeHead(404);return r.end()}p=p.slice(PREFIX.length);if(!p||p.endsWith('/'))p+='index.html';
 try{const b=await readFile(path.join(root,process.env.FROM||'dist',p));r.writeHead(200,{'Content-Type':T[path.extname(p)]});r.end(b)}catch{r.writeHead(404);r.end()}});
await new Promise(o=>srv.listen(0,o));
const base=`http://localhost:${srv.address().port}${PREFIX}`,b=await chromium.launch();
try{
 for(const w of [360,390,768,1024,1440]){
  const p=await b.newPage({viewport:{width:w,height:800},hasTouch:w<800}),bad=[];
  p.on('response',r=>r.status()>=400&&bad.push(r.status()+' '+r.url()));p.on('requestfailed',r=>bad.push(r.url()));p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>m.type()==='error'&&bad.push(m.text()));
  p.on('request',r=>(r.method()!=='GET'||r.url().includes('/api/')||!/^(data:|http:\/\/localhost)/.test(r.url()))&&bad.push('unexpected '+r.url()));
  await p.goto(base);await p.waitForSelector('.card3d');await p.reload();await p.waitForSelector('.card3d');
  const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  for(const l of ['日本語','한국어','EN']){
   await p.getByRole('button',{name:l,exact:true}).click();assert.equal(await overflow(),0,`${w} ${l} overflow`);
   const clipped=await p.evaluate(()=>[...document.querySelectorAll('header>*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length);assert.equal(clipped,0,`${w} ${l} header clipped`);
  }
  await p.getByRole('button',{name:'한국어',exact:true}).click();await p.reload();await p.waitForSelector('.card3d');
  assert.equal(await p.getAttribute('html','lang'),'ko');await p.getByRole('button',{name:'EN',exact:true}).click();
  if(w<=1180){await p.click('#burger')}
  await p.locator('#specials .more').click();await p.waitForSelector('.tab');
  for(const i of [0,1,2]){await p.locator('.tab').nth(i).click();assert.ok(await p.locator('.dish').count()>10,'menu '+i)}
  await p.locator('.tab').first().click();const all=await p.locator('.dish').count();await p.fill('#q','uni');const some=await p.locator('.dish').count();assert.ok(some>0&&some<all,'search');await p.fill('#q','');
  await p.locator('.chip').nth(2).click();assert.ok(await p.locator('.group').count()===1,'category filter');
  assert.equal(await p.locator('#gallery').isHidden(),true,'gallery hidden when empty');assert.equal(await p.locator('.card3d').count(),6);
  assert.equal(await p.locator('#gl').count(),1,'webgl canvas');
  assert.equal(await p.locator('dialog[open]').count(),0);
  await p.click('#findBtn');await p.click('#submitBtn');await p.waitForFunction(()=>document.querySelector('#e_name').textContent);assert.ok(await p.locator('#e_phone').textContent());
  await p.fill('#name','Test');await p.fill('#phone','2135550100');await p.fill('#date',new Date(Date.now()+2*864e5).toISOString().slice(0,10));await p.click('#submitBtn');
  await p.waitForSelector('#done:not([hidden])');assert.match(await p.textContent('#done'),/Nothing was saved or sent/);
  assert.equal(await overflow(),0);assert.deepEqual(bad,[]);
  await p.screenshot({path:`/tmp/shot-${w}.png`});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(3500);await p.screenshot({path:`/tmp/hero-${w}.png`});
  console.log('PASS',w);await p.close();
 }
}finally{await b.close();srv.close()}
