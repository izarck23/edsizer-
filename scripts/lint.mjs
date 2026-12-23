import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function walk(dir) {
  const output=[];
  for (const item of await readdir(dir,{withFileTypes:true})) {
    const full=path.join(dir,item.name);
    if(item.isDirectory()) output.push(...await walk(full));
    else if(item.isFile()&&item.name.endsWith('.js')) output.push(full);
  }
  return output;
}
const files=[...await walk(path.join(root,'assets/js')),path.join(root,'sw.js'),path.join(root,'server.js')];
for(const file of files){
  const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
  if(result.status!==0){process.stderr.write(result.stderr||result.stdout);process.exit(result.status||1);}
}
const html=await readFile(path.join(root,'index.html'),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const duplicates=ids.filter((id,index)=>ids.indexOf(id)!==index);
if(duplicates.length) throw new Error(`Duplicate HTML IDs: ${[...new Set(duplicates)].join(', ')}`);
const js=await readFile(path.join(root,'assets/js/app.js'),'utf8');
const refs=[...js.matchAll(/\$\("([^"\n]+)"\)/g)].map(m=>m[1]);
const missing=[...new Set(refs.filter(id=>!ids.includes(id)))];
if(missing.length) throw new Error(`Missing HTML IDs referenced by app.js: ${missing.join(', ')}`);
for(const file of ['manifest.json','metadata.json','package.json']) JSON.parse(await readFile(path.join(root,file),'utf8'));
console.log(`Lint passed: ${files.length} JavaScript files, ${ids.length} unique HTML IDs, ${new Set(refs).size} DOM references.`);
