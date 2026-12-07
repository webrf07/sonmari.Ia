import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {MENU} from './menu-data.js';
import {scryptSync,randomBytes,timingSafeEqual} from 'node:crypto';
export const DATA=process.env.DATA_DIR||'data';
mkdirSync(DATA+'/uploads',{recursive:true});
export const db=new DatabaseSync(DATA+'/sonmari.db');
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS admins(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,admin_id INTEGER NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reservations(id INTEGER PRIMARY KEY,name TEXT,dial TEXT,phone TEXT,email TEXT,date TEXT,time TEXT,guests INTEGER,tables INTEGER,seating TEXT,occasion TEXT,requests TEXT,message TEXT,status TEXT DEFAULT 'PENDING',demo INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS menu_items(id INTEGER PRIMARY KEY,menu TEXT,category TEXT,name_en TEXT,name_ja TEXT,name_ko TEXT,desc_en TEXT,desc_ja TEXT,desc_ko TEXT,price TEXT,image TEXT,available INTEGER DEFAULT 1,published INTEGER DEFAULT 0,position INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS gallery(id INTEGER PRIMARY KEY,image TEXT,caption TEXT,hero INTEGER DEFAULT 0,published INTEGER DEFAULT 0,position INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);`);
// Migrations: additive only, never drop or reset data.
const cols=db.prepare('PRAGMA table_info(menu_items)').all().map(c=>c.name);
for(const c of ['category_ja','category_ko'])if(!cols.includes(c))db.exec(`ALTER TABLE menu_items ADD COLUMN ${c} TEXT`);
for(const c of ['featured','veg','limited','raw'])if(!db.prepare('PRAGMA table_info(menu_items)').all().some(x=>x.name===c))db.exec(`ALTER TABLE menu_items ADD COLUMN ${c} INTEGER DEFAULT 0`);
export const DEFAULTS={
 general:{name:'SONMARI',phone:'',email:'',address:'',instagram:'https://www.instagram.com/sonmari.la',maps:'https://maps.app.goo.gl/tKunfLewHd99Ets87',website:''},
 hours:{week:Array.from({length:7},()=>({closed:false,lunch:'',dinner:''})),holidays:[]},
 booking:{enabled:true,interval:30,open:'11:30',close:'21:30',minParty:1,maxParty:10,maxTables:3,maxGuestsPerSlot:40,maxTablesPerSlot:12,timezone:'UTC',advanceDays:60,policy:''},
 languages:{default:'en',enabled:['en','ja','ko']},
 translations:{en:{},ja:{},ko:{}},
 photos:{hero:'',story:'',banner:''},
 notifications:{newReservation:false,confirmation:false,cancellation:false,email:''}
};
export function getSetting(k){const r=db.prepare('SELECT value FROM settings WHERE key=?').get(k);if(!r)return structuredClone(DEFAULTS[k]);
 return {...structuredClone(DEFAULTS[k]),...JSON.parse(r.value)}}
export function setSetting(k,v){db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k,JSON.stringify(v))}
export function hashPassword(p){const s=randomBytes(16);return s.toString('hex')+':'+scryptSync(p,s,64).toString('hex')}
export function checkPassword(p,h){const [s,k]=h.split(':');return timingSafeEqual(scryptSync(p,Buffer.from(s,'hex'),64),Buffer.from(k,'hex'))}

/** Loads the transcribed menu once (never again after the owner has edited it). force=true replaces all dishes. */
export function seedMenu(force=false){
 if(!force&&db.prepare("SELECT 1 FROM settings WHERE key='menuSeeded'").get())return 0;
 const had=db.prepare('SELECT COUNT(*) n FROM menu_items').get().n;
 setSetting('menuSeeded',true);if(had&&!force)return 0;
 const k=Object.keys(MENU[0]),ins=db.prepare(`INSERT INTO menu_items(${k}) VALUES(${k.map(()=>'?')})`);
 db.exec('BEGIN');try{if(force)db.exec('DELETE FROM menu_items');for(const r of MENU)ins.run(...k.map(x=>r[x]));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 return MENU.length;
}
