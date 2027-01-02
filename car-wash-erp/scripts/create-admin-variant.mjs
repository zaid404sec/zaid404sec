import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'.admin-build');
if(output===root||!output.startsWith(root+path.sep))throw new Error('Unsafe Admin output path.');
await rm(output,{recursive:true,force:true});
await mkdir(path.dirname(output),{recursive:true});
const excluded=new Set(['.git','node_modules','android','release','www','data','backups','logs','.gradle','.admin-build']);
const entries=await readdir(root,{withFileTypes:true});
for(const entry of entries){
 if(excluded.has(entry.name)||entry.name.startsWith('.env'))continue;
 const source=path.join(root,entry.name);
 const destination=path.join(output,entry.name);
 await cp(source,destination,{recursive:true,filter(candidate){
   const rel=path.relative(root,candidate);
   const parts=rel.split(path.sep);
   if(parts.some(part=>excluded.has(part)||part.startsWith('.env')))return false;
   return !/\.(apk|aab|exe|jks|keystore|p12|pfx)$/i.test(path.basename(candidate));
 }});
}
execFileSync(process.execPath,[path.join(output,'scripts','apply-admin-variant.mjs')],{cwd:output,stdio:'inherit'});
console.log('PASS: separate Admin variant generated at '+output);
