import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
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
export const DEFAULTS={
 general:{name:'SONMARI',phone:'',email:'',address:'',instagram:'https://www.instagram.com/sonmari.la',maps:'https://maps.app.goo.gl/tKunfLewHd99Ets87',website:''},
 hours:{week:Array.from({length:7},()=>({closed:false,lunch:'',dinner:''})),holidays:[]},
 booking:{enabled:true,interval:30,open:'11:30',close:'21:30',minParty:1,maxParty:10,maxTables:3,maxGuestsPerSlot:40,advanceDays:60,policy:''},
 languages:{default:'en',enabled:['en','ja','ko']},
 translations:{en:{},ja:{},ko:{}},
 menuImages:{dinner:'/assets/menu-dinner.jpg',lunch:'/assets/menu-lunch.jpg',drink:'/assets/menu-drink.jpg'},
 notifications:{newReservation:false,confirmation:false,cancellation:false,email:''}
};
export function getSetting(k){const r=db.prepare('SELECT value FROM settings WHERE key=?').get(k);return r?JSON.parse(r.value):structuredClone(DEFAULTS[k])}
export function setSetting(k,v){db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k,JSON.stringify(v))}
export function hashPassword(p){const s=randomBytes(16);return s.toString('hex')+':'+scryptSync(p,s,64).toString('hex')}
export function checkPassword(p,h){const [s,k]=h.split(':');return timingSafeEqual(scryptSync(p,Buffer.from(s,'hex'),64),Buffer.from(k,'hex'))}
