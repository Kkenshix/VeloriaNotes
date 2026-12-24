'use strict';
const fs=require('node:fs');
const fsp=fs.promises;
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const {Readable,Transform}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const REPO='Kkenshix/VeloriaNotes';
const API='https://api.github.com/repos/'+REPO+'/releases/latest';
function newer(current,next){
 const parse=s=>/^\d+\.\d+\.\d+$/.test(s)?s.split('.').map(Number):null;
 const a=parse(current),b=parse(next);if(!a||!b)return false;
 for(let i=0;i<3;i++)if(a[i]!==b[i])return b[i]>a[i];return false;
}
function releaseInfo(release,current){
 const version=/^v(\d+\.\d+\.\d+)$/.exec(String(release?.tag_name||''))?.[1];
 if(!version||release.draft||release.prerelease||!newer(current,version))return null;
 const name='Veloria-Notes-Setup-'+version+'.exe',base='https://github.com/'+REPO+'/releases/download/v'+version+'/';
 const assets=Array.isArray(release.assets)?release.assets:[];
 const setup=assets.find(a=>a.name===name&&a.browser_download_url===base+name);
 const sums=assets.find(a=>a.name==='SHA256SUMS.txt'&&a.browser_download_url===base+'SHA256SUMS.txt');
 if(!setup||!sums||!Number.isSafeInteger(setup.size)||setup.size<1||setup.size>512*1024*1024)return null;
 return {version,name,url:setup.browser_download_url,size:setup.size,sums:sums.browser_download_url,digest:/^sha256:[0-9a-f]{64}$/i.test(setup.digest||'')?setup.digest.slice(7).toLowerCase():''};
}
function expectedHash(text,name){
 for(const line of String(text).split(/\r?\n/)){const m=/^([a-f0-9]{64})\s+\*?(.+)$/i.exec(line.trim());if(m&&m[2]===name)return m[1].toLowerCase()}
 throw Error('Kurulum dosyası SHA-256 listesinde bulunamadı.');
}
function allowedUrl(url){const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(u.hostname)}
async function get(url,signal,fetcher=fetch){
 for(let n=0;n<6;n++){if(!allowedUrl(url))throw Error('Güvenilmeyen güncelleme adresi.');const r=await fetcher(url,{redirect:'manual',signal,headers:{'User-Agent':'Veloria-Notes-Updater','Accept':'*/*'}});
 if([301,302,303,307,308].includes(r.status)){const next=r.headers.get('location');await r.body?.cancel();if(!next)throw Error('Geçersiz yönlendirme.');url=new URL(next,url).href;continue}
 if(!r.ok)throw Error('GitHub güncelleme isteği: '+r.status);return r}
 throw Error('Çok fazla yönlendirme.');
}
async function smallText(url,max,signal,fetcher){const r=await get(url,signal,fetcher);let n=0;const out=[];for await(const chunk of Readable.fromWeb(r.body)){n+=chunk.length;if(n>max)throw Error('Güncelleme bilgisi çok büyük.');out.push(chunk)}return Buffer.concat(out).toString('utf8')}
async function checkRelease(current,fetcher){return releaseInfo(JSON.parse(await smallText(API,2*1024*1024,AbortSignal.timeout(15000),fetcher)),current)}
async function downloadRelease(info,fetcher){
 const signal=AbortSignal.timeout(10*60*1000);
 const hash=expectedHash(await smallText(info.sums,128*1024,signal,fetcher),info.name);
 if(info.digest&&hash!==info.digest)throw Error('GitHub dosya özeti uyuşmuyor.');
 const dir=await fsp.mkdtemp(path.join(os.tmpdir(),'veloria-release-')),file=path.join(dir,info.name);
 try{const response=await get(info.url,signal,fetcher);const sha=crypto.createHash('sha256');let bytes=0;
 await pipeline(Readable.fromWeb(response.body),new Transform({transform(chunk,_enc,cb){bytes+=chunk.length;if(bytes>info.size)return cb(Error('Güncelleme boyutu uyuşmuyor.'));sha.update(chunk);cb(null,chunk)}}),fs.createWriteStream(file,{flags:'wx'}),{signal});
 if(bytes!==info.size||sha.digest('hex')!==hash)throw Error('Güncelleme bütünlük doğrulaması başarısız.');
 return file;
 }catch(e){await fsp.rm(dir,{recursive:true,force:true}).catch(()=>{});throw e}
}
module.exports={newer,releaseInfo,expectedHash,checkRelease,downloadRelease};
