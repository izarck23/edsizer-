import { cp, mkdir, rm, access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const run=spawnSync(process.execPath,[path.join(root,'scripts/lint.mjs')],{stdio:'inherit'});
if(run.status!==0) process.exit(run.status||1);
const dist=path.join(root,'dist');
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
for(const name of ['index.html','manifest.json','sw.js','robots.txt','sitemap.xml','_headers','_redirects','.nojekyll','assets','licenses','DEVICE-MOCKUP-SOURCES.md','TEMPLATE-LICENSE-REVIEW.md']){
  const source=path.join(root,name);
  try{await access(source);await cp(source,path.join(dist,name),{recursive:true});}catch(error){if(error.code!=='ENOENT')throw error;}
}
const siteUrl=(process.env.EDSIZER_SITE_URL||'https://izarck23.github.io/edsizer-').replace(/\/+$/,'')+'/';
const defaultUrl='https://izarck23.github.io/edsizer-/';
for(const name of ['index.html','sitemap.xml','robots.txt']){const target=path.join(dist,name);try{const source=await readFile(target,'utf8');const updated=source.split(defaultUrl).join(siteUrl);await writeFile(target,updated);}catch(error){if(error.code!=='ENOENT')throw error;}}
const html=await readFile(path.join(dist,'index.html'),'utf8');
if(!html.includes('assets/js/app.js?')) throw new Error('Production entry module reference is missing.');
console.log('Static production build created in ./dist');
