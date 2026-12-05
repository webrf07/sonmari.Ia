// Builds the static GitHub Pages demo into dist/. The Node app is not modified.
import {createHash} from 'node:crypto';
import {rmSync,mkdirSync,cpSync,readFileSync,writeFileSync} from 'node:fs';
const root=new URL('..',import.meta.url),at=p=>new URL(p,root);
rmSync(at('dist'),{recursive:true,force:true});mkdirSync(at('dist'));
// Explicit allow-list: no admin pages, server code or database.
for(const f of ['site.js','site.css','i18n.js','assets'])cpSync(at('public/'+f),at('dist/'+f),{recursive:true});
cpSync(at('server/validate.js'),at('dist/validate.js'));
cpSync(at('demo/demo-data.json'),at('dist/demo-data.json'));
cpSync(at('demo/gallery'),at('dist/gallery'),{recursive:true});
const html=readFileSync(at('public/index.html'),'utf8').replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="static-demo">');
// Cache busting: a content hash on every script, style and data URL.
const v=createHash('sha256').update(['public/site.js','public/site.css','public/i18n.js','server/validate.js','demo/demo-data.json'].map(f=>readFileSync(at(f),'utf8')).join('')).digest('hex').slice(0,8);
const js=readFileSync(at('dist/site.js'),'utf8').replace(/'(\.\/(?:i18n|validate)\.js|demo-data\.json)'/g,`'$1?v=${v}'`);
writeFileSync(at('dist/site.js'),js);
writeFileSync(at('dist/index.html'),html.replace(/"(site\.(?:css|js))"/g,`"$1?v=${v}"`));
writeFileSync(at('dist/.nojekyll'),'');
console.log('Built dist/');
