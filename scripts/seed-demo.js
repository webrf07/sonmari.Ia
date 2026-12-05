import {db} from '../server/db.js';
if(process.env.APP_MODE==='production'){console.error('Refusing to seed demo data in production');process.exit(1)}
db.exec('DELETE FROM reservations WHERE demo=1');
const ins=db.prepare("INSERT INTO reservations(name,dial,phone,email,date,time,guests,tables,seating,occasion,requests,message,status,demo) VALUES(?,'+1',?,'',?,?,?,1,'any','regular','','',?,1)");
const S=['PENDING','CONFIRMED','CONFIRMED','CANCELLED','COMPLETED','NO-SHOW'];
for(let i=0;i<18;i++){const d=new Date(Date.now()+((i%9)-3)*864e5).toISOString().slice(0,10);ins.run('DEMO Guest '+(i+1),'55501'+String(i).padStart(4,'0'),d,`${18+i%3}:00`,2+i%4,S[i%6])}
console.log('Seeded 18 DEMO reservations');
