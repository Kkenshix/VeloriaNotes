'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const ROOT_NAME='NotesDosyaları',OLD_NAME='Veloria Dosyalar';
const MARKER='root-migration.json';
function exists(p){return fs.existsSync(p)}
function rewritePaths(value,oldRoot,newRoot){
 const oldSlash=oldRoot.replace(/\\/g,'/'),newSlash=newRoot.replace(/\\/g,'/');
 const pairs=[[oldRoot,newRoot],[oldSlash,newSlash],[oldRoot.replace(/\\/g,'\\\\'),newRoot.replace(/\\/g,'\\\\')],[pathToFileURL(oldRoot).href,pathToFileURL(newRoot).href]];
 for(const [a,b] of [...pairs])if(a.includes('&'))pairs.push([a.replace(/&/g,'&amp;'),b.replace(/&/g,'&amp;')]);
 const transform=s=>{let result=s;for(const [a,b] of pairs){const escaped=a.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');result=result.replace(new RegExp(escaped+'(?=$|[\\\\/?"\\x27\\s<>&])',process.platform==='win32'?'gi':'g'),()=>b)}return result};
 function visit(v){if(typeof v==='string')return transform(v);if(Array.isArray(v))return v.map(visit);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[transform(k),visit(x)]));return v}
 return visit(value)
}
function atomicJson(file,value){const temp=file+'.migration-'+crypto.randomBytes(6).toString('hex');try{fs.writeFileSync(temp,JSON.stringify(value),{flag:'wx'});fs.renameSync(temp,file)}finally{try{fs.unlinkSync(temp)}catch{}}}
function migrateDesktopRoot(desktop){
 const root=path.join(desktop,ROOT_NAME),oldRoot=path.join(desktop,OLD_NAME);
 if(exists(oldRoot)){
   if(!fs.lstatSync(oldRoot).isDirectory()||fs.lstatSync(oldRoot).isSymbolicLink())throw Error('Eski veri klasörü güvenli bir dizin değil.');
   if(exists(root)){
     if(!fs.lstatSync(root).isDirectory()||fs.lstatSync(root).isSymbolicLink())throw Error('NotesDosyaları güvenli bir dizin değil.');
     if(fs.readdirSync(root).length)throw Error('Hem NotesDosyaları hem Veloria Dosyalar mevcut. Verileri ezmemek için otomatik taşıma durduruldu. İki klasörü yedekleyip birleştirmeniz gerekiyor.');
     fs.rmdirSync(root);
   }
   const system=path.join(oldRoot,'_Veloria');fs.mkdirSync(system,{recursive:true});
   atomicJson(path.join(system,MARKER),{oldRoot,newRoot:root});
   fs.renameSync(oldRoot,root);
 }
 if(exists(root)&&(!fs.lstatSync(root).isDirectory()||fs.lstatSync(root).isSymbolicLink()))throw Error('NotesDosyaları güvenli bir dizin değil.');
 const system=path.join(root,'_Veloria'),marker=path.join(system,MARKER);
 if(!exists(marker))return root;
 const migration=JSON.parse(fs.readFileSync(marker,'utf8'));
 if(migration.oldRoot!==oldRoot||migration.newRoot!==root)throw Error('Geçersiz veri taşıma kaydı.');
 const local=path.join(system,'local-data');
 const candidates=['veloria-native.json','veloria-file-index.json','veloria-trash-index.json'].map(n=>path.join(system,n));
 candidates.push(path.join(local,'veloria-state.json'),path.join(local,'ui-state.json'));
 for(const dir of [path.join(local,'backups'),path.join(local,'drafts')]){
   if(exists(dir))for(const e of fs.readdirSync(dir,{withFileTypes:true}))if(e.isFile()&&e.name.endsWith('.json'))candidates.push(path.join(dir,e.name));
 }
 for(const file of candidates){
   if(!exists(file))continue;
   if(fs.lstatSync(file).isSymbolicLink())throw Error('Veri taşımasında sembolik bağlantı bulundu: '+file);
   const raw=fs.readFileSync(file,'utf8');let parsed;
   try{parsed=JSON.parse(raw)}catch(e){if(file===path.join(local,'veloria-state.json')||file===path.join(system,'veloria-native.json'))throw e;continue}
   const value=rewritePaths(parsed,oldRoot,root);
   if(JSON.stringify(parsed)!==JSON.stringify(value))atomicJson(file,value);
   if(path.dirname(file)===path.join(local,'drafts')&&typeof value?.key==='string'){
     const next=path.join(path.dirname(file),crypto.createHash('sha256').update(value.key).digest('hex')+'.json');
     if(next!==file&&!exists(next))fs.renameSync(file,next);
   }
 }
 fs.unlinkSync(marker);return root;
}
module.exports={ROOT_NAME,OLD_NAME,rewritePaths,migrateDesktopRoot};
