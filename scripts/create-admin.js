// Create an admin or reset a password:  ADMIN_PASSWORD='...' npm run admin -- you@example.com
import {db,hashPassword} from '../server/db.js';
const email=process.argv[2]?.toLowerCase(),pw=process.env.ADMIN_PASSWORD;
if(!email||!pw||pw.length<12){console.error("Usage: ADMIN_PASSWORD='12+ characters' npm run admin -- email");process.exit(1)}
db.prepare('INSERT INTO admins(email,hash) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET hash=excluded.hash').run(email,hashPassword(pw));
db.prepare('DELETE FROM sessions WHERE admin_id=(SELECT id FROM admins WHERE email=?)').run(email);
console.log('Admin saved:',email);
