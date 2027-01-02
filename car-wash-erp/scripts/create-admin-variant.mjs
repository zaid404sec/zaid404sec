import { cp, mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'.admin-build');
if(output===root||!output.startsWith(root+path.sep))throw new Error('Unsafe Admin output path.');
await rm(output,{recursive:true,force:true});
await mkdir(path.dirname(output),{recursive:true});
const excluded=new Set(['.git','node_modules','android','release','www','data','backups','logs','.gradle','.admin-build']);
await cp(root,output,{recursive:true,filter(source){
 const rel=path.relative(root,source);
 if(!rel)return true;
 if(rel.split(path.sep).some(p=>excluded.has(p)))return false;
 return !/\.(apk|aab|exe|jks|keystore|p12|pfx)$/i.test(path.basename(source));
}});
execFileSync(process.execPath,[path.join(output,'scripts','apply-admin-variant.mjs')],{cwd:output,stdio:'inherit'});
console.log('PASS: separate Admin variant generated at '+output);
