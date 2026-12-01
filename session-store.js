'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function validate(x){
  if(!obj(x)||!obj(x.prefs)||!['tabs','groups','items','bookmarks','history'].every(k=>Array.isArray(x[k])))throw Error('Неверная структура сессии');
  const ids=new Set();
  if(!x.tabs.length||!x.tabs.every(t=>{if(!obj(t)||typeof t.id!=='string'||!t.id||ids.has(t.id)||typeof t.url!=='string')return false;ids.add(t.id);return true;})||!ids.has(x.active))throw Error('Неверные вкладки или активная вкладка');
  if(!x.groups.every(g=>obj(g)&&typeof g.id==='string')||!x.history.every(t=>obj(t)&&typeof t.url==='string')||!x.items.every(obj)||!x.bookmarks.every(obj))throw Error('Неверные данные сессии');
  return x;
}
function encode(x){validate(x);const payload=JSON.stringify(x);return JSON.stringify({...x,_sessionIntegrity:{version:1,sha256:hash(payload)}});}
function decode(raw){const parsed=JSON.parse(raw);if(!obj(parsed))throw Error('Неверный формат сессии');const {_sessionIntegrity:integrity,...state}=parsed;
  if(Object.hasOwn(parsed,'_sessionIntegrity')&&(!obj(integrity)||integrity.version!==1||integrity.sha256!==hash(JSON.stringify(state))))throw Error('Контрольная сумма сессии не совпадает');
  return {state:validate(state),verified:!!integrity};
}
// fsync of the file before rename; directory fsync where the OS supports it.
function syncDir(dir){let fd;try{fd=fs.openSync(dir,'r');fs.fsyncSync(fd);}catch(e){if(!['EINVAL','EPERM','EACCES','EBADF','EISDIR','ENOTSUP','ENOSYS'].includes(e.code))throw e;}finally{if(fd!==undefined)fs.closeSync(fd);}}
function atomicWrite(file,data){const tmp=file+'.tmp';let fd;try{fd=fs.openSync(tmp,'w',0o600);fs.writeFileSync(fd,data,'utf8');fs.fsyncSync(fd);}finally{if(fd!==undefined)fs.closeSync(fd);}fs.renameSync(tmp,file);syncDir(path.dirname(file));}
class SessionStore{
  constructor(file){this.file=file;this.backups=[1,2,3].map(n=>file+'.bak'+n);this.marker=file+'.running';this.lastPayload=null;}
  read(file){try{const raw=fs.readFileSync(file,'utf8');return {...decode(raw),raw,file};}catch(e){if(e.code==='ENOENT')return null;return {file,error:e};}}
  start(){fs.mkdirSync(path.dirname(this.file),{recursive:true});const unclean=fs.existsSync(this.marker);const candidates=[this.file,...this.backups,this.file+'.tmp',...this.backups.map(f=>f+'.tmp')].map(f=>this.read(f));const found=candidates.find(x=>x&&!x.error);if(!found&&candidates.some(Boolean))throw Error('Все файлы сессии повреждены или недоступны. Они оставлены без изменений.');
    // Recover from a committed backup before considering incomplete temp files.
    if(found&&found.file!==this.file){
      if(found.file===this.file+'.tmp'){const fd=fs.openSync(found.file,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(found.file,this.file);syncDir(path.dirname(this.file));}
      else atomicWrite(this.file,encode(found.state));
    }
    atomicWrite(this.marker,JSON.stringify({pid:process.pid,started:Date.now()}));
    this.lastPayload=found?.verified?JSON.stringify(found.state):null;
    return {state:found?.state||null,unclean,recovered:!!found&&found.file!==this.file,source:found?.file||null};
  }
  save(state){const payload=JSON.stringify(state);if(payload===this.lastPayload)return false;const raw=encode(state);const current=this.read(this.file);
    if(current&&!current.error){const previous=this.backups.map(f=>this.read(f)).filter(x=>x&&!x.error);const seen=new Set();const list=[current,...previous].map(x=>({...x,digest:hash(JSON.stringify(x.state))})).filter(x=>{if(seen.has(x.digest))return false;seen.add(x.digest);return true;}).slice(0,3);
      // Oldest first: a partial rotation cannot erase the most recent committed state.
      for(let i=list.length-1;i>=0;i--){const target=this.backups[i];const old=this.read(target);if(!old||old.error||hash(JSON.stringify(old.state))!==list[i].digest||!old.verified)atomicWrite(target,encode(list[i].state));}
    }
    atomicWrite(this.file,raw);this.lastPayload=payload;return true;
  }
  finish(){try{fs.unlinkSync(this.marker);}catch(e){if(e.code!=='ENOENT')throw e;}syncDir(path.dirname(this.file));}
}
module.exports={SessionStore,encode,decode,atomicWrite};
