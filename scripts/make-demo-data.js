// Regenerates demo/demo-data.json (menu comes from server/menu-data.js).
import {readFileSync,writeFileSync} from 'node:fs';
import {MENU} from '../server/menu-data.js';
const p=new URL('../demo/demo-data.json',import.meta.url),d=JSON.parse(readFileSync(p,'utf8'));
delete d.menuImages;d.gallery=[];d.menu=MENU.map((r,i)=>({id:i+1,...r}));
writeFileSync(p,JSON.stringify(d,null,1));console.log('dishes',d.menu.length);
