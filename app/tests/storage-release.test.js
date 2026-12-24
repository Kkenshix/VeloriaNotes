'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {migrateDesktopRoot,ROOT_NAME,OLD_NAME,rewritePaths}=require('../storage-root');
const {newer,releaseInfo,expectedHash,checkRelease,downloadRelease}=require('../release-updater');
test('root migration retains exact file bytes and rewrites saved links, including inline HTML and file tabs',t=>{
 const desktop=fs.mkdtempSync(path.join(os.tmpdir(),'vn-migrate-'));t.after(()=>fs.rmSync(desktop,{recursive:true,force:true}));
 const old=path.join(desktop,OLD_NAME),next=path.join(desktop,ROOT_NAME),system=path.join(old,'_Veloria'),local=path.join(system,'local-data');
 fs.mkdirSync(local,{recursive:true});const file=path.join(old,'Stok.xlsx'),bytes=Buffer.from([1,2,3]);fs.writeFileSync(file,bytes);
 fs.writeFileSync(path.join(local,'veloria-state.json'),JSON.stringify({nativePath:file,html:'<span data-native-path="'+file+'">test</span>'}));
 fs.writeFileSync(path.join(local,'ui-state.json'),JSON.stringify({tabs:[{path:file}],scroll:{['file:'+file.replace(/\\/g,'/')]:1}}));
 assert.equal(migrateDesktopRoot(desktop),next);assert.equal(fs.existsSync(old),false);assert.deepEqual(fs.readFileSync(path.join(next,'Stok.xlsx')),bytes);
 const state=JSON.parse(fs.readFileSync(path.join(next,'_Veloria','local-data','veloria-state.json')));assert.equal(state.nativePath,path.join(next,'Stok.xlsx'));assert.ok(state.html.includes(path.join(next,'Stok.xlsx')));
 const ui=JSON.parse(fs.readFileSync(path.join(next,'_Veloria','local-data','ui-state.json')));assert.equal(ui.tabs[0].path,path.join(next,'Stok.xlsx'));assert.ok(Object.keys(ui.scroll)[0].includes(ROOT_NAME));assert.equal(migrateDesktopRoot(desktop),next);
});
test('root migration refuses to overwrite two populated workspaces',t=>{
 const desktop=fs.mkdtempSync(path.join(os.tmpdir(),'vn-conflict-'));t.after(()=>fs.rmSync(desktop,{recursive:true,force:true}));
 for(const n of [ROOT_NAME,OLD_NAME]){fs.mkdirSync(path.join(desktop,n));fs.writeFileSync(path.join(desktop,n,'file'),n)}
 assert.throws(()=>migrateDesktopRoot(desktop),/ezmemek/);for(const n of [ROOT_NAME,OLD_NAME])assert.equal(fs.readFileSync(path.join(desktop,n,'file'),'utf8'),n);
});
test('release checks only accept newer stable versions with exact repository assets',()=>{
 assert.equal(newer('1.9.9','1.10.0'),true);assert.equal(newer('1.2.0','1.2.0'),false);assert.equal(newer('1.2.0','2.0.0-beta'),false);
 const base='https://github.com/Kkenshix/VeloriaNotes/releases/download/v1.3.0/',name='Veloria-Notes-Setup-1.3.0.exe',release={tag_name:'v1.3.0',assets:[{name,size:3,browser_download_url:base+name},{name:'SHA256SUMS.txt',browser_download_url:base+'SHA256SUMS.txt'}]};
 assert.equal(releaseInfo(release,'1.2.0').version,'1.3.0');assert.equal(releaseInfo(release,'1.3.0'),null);assert.equal(releaseInfo({...release,prerelease:true},'1.2.0'),null);assert.equal(releaseInfo({...release,assets:[{...release.assets[0],browser_download_url:'https://example.com/a'},release.assets[1]]},'1.2.0'),null);
 assert.equal(expectedHash('a'.repeat(64)+'  '+name,name),'a'.repeat(64));assert.throws(()=>expectedHash('bad',name));
});
test('release download checks length and SHA-256 before returning executable',async t=>{
 const bytes=Buffer.from('abc'),sha=require('node:crypto').createHash('sha256').update(bytes).digest('hex'),base='https://github.com/Kkenshix/VeloriaNotes/releases/download/v1.3.0/',name='Veloria-Notes-Setup-1.3.0.exe',info={name,size:3,url:base+name,sums:base+'SHA256SUMS.txt',digest:sha};
 const mock=async url=>new Response(url===info.sums?sha+'  '+name:bytes);
 const file=await downloadRelease(info,mock);t.after(()=>fs.rmSync(path.dirname(file),{recursive:true,force:true}));assert.deepEqual(fs.readFileSync(file),bytes);
 await assert.rejects(downloadRelease(info,async url=>new Response(url===info.sums?sha+'  '+name:'xyz')),/doğrulaması/);
 await assert.rejects(downloadRelease({...info,digest:'b'.repeat(64)},mock),/uyuşmuyor/);
});
