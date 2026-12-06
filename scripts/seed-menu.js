// Loads the transcribed menu. Use --force to REPLACE every dish with the original transcription.
import {seedMenu} from '../server/db.js';
console.log('Dishes loaded:',seedMenu(process.argv.includes('--force')));
