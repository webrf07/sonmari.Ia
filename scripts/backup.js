import {mkdirSync} from 'node:fs';
import {db,DATA} from '../server/db.js';
mkdirSync(DATA+'/backups',{recursive:true});
const file=`${DATA}/backups/sonmari-${new Date().toISOString().replace(/[:.]/g,'-')}.db`;
db.exec(`VACUUM INTO '${file.replaceAll("'","''")}'`);console.log('Backup written',file);
