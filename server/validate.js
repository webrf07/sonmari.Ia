export const STATUSES=['PENDING','CONFIRMED','CANCELLED','COMPLETED','NO-SHOW'];
const str=(v,max)=>String(v??'').trim().slice(0,max);
/** Returns {data, errors}. errors maps field -> translation key. strict=false for admin edits. */
export function validateReservation(body,rules,strict=true){
 const d={name:str(body.name,100),dial:str(body.dial,6),phone:str(body.phone,30),email:str(body.email,150),date:str(body.date,10),time:str(body.time,5),
  guests:Number(body.guests),tables:Number(body.tables),seating:str(body.seating,10)||'any',occasion:str(body.occasion,12)||'regular',requests:str(body.requests,1000),message:str(body.message,1000)};
 const e={};
 if(!d.name)e.name='required';
 if(!/^\+\d{1,4}$/.test(d.dial))e.dial='phone';
 const digits=d.phone.replace(/[\s().-]/g,'');
 if(!/^\d{6,14}$/.test(digits))e.phone='phone';
 if(d.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))e.email='email';
 const day=new Date(d.date+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||isNaN(day)||day.toISOString().slice(0,10)!==d.date)e.date='date';
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time))e.time='required';
 if(!Number.isInteger(d.guests)||d.guests<1||d.guests>100)e.guests='range';
 if(!Number.isInteger(d.tables)||d.tables<1||d.tables>20)e.tables='range';
 if(!['indoor','outdoor','any'].includes(d.seating))e.seating='required';
 if(!['regular','birthday','anniversary','business','other'].includes(d.occasion))e.occasion='required';
 if(strict){
  if(d.guests<rules.minParty||d.guests>rules.maxParty)e.guests='range';
  if(d.tables>rules.maxTables)e.tables='range';
  if(!e.date){const ahead=(day-new Date(new Date().toISOString().slice(0,10)+'T00:00:00Z'))/864e5;if(ahead<0||ahead>rules.advanceDays)e.date='date'}
  if(!e.time&&(d.time<rules.open||d.time>rules.close))e.time='range';
 }
 return {data:d,errors:e};
}
