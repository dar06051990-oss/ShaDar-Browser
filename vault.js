'use strict';
const fs=require('node:fs');
class Vault{
 constructor(file,storage,platform=process.platform){this.file=file;this.storage=storage;this.platform=platform;this.queue=Promise.resolve()}
 async ready(){if(this.platform!=='win32')throw Error('Хранилище паролей доступно только в Windows');const s=this.storage;let ok;try{ok=typeof s.isAsyncEncryptionAvailable==='function'?await s.isAsyncEncryptionAvailable():s.isEncryptionAvailable()}catch{throw Error('Не удалось инициализировать шифрование Windows.')}if(!ok)throw Error('Шифрование Windows недоступно. Пароли не сохранены.');return s}
 async read(){const s=await this.ready();let b;try{b=fs.readFileSync(this.file)}catch(e){if(e.code==='ENOENT')return [];throw Error('Не удалось прочитать файл хранилища.')}let result;try{result=typeof s.decryptStringAsync==='function'?await s.decryptStringAsync(b):s.decryptString(b)}catch{throw Error('Не удалось расшифровать хранилище Windows.')}const text=typeof result==='string'?result:result?.result;if(typeof text!=='string')throw Error('Неизвестный формат ответа шифрования Electron.');let x;try{x=JSON.parse(text)}catch{throw Error('Некорректный формат данных хранилища.')}if(!Array.isArray(x))throw Error('Некорректное хранилище');return x}
 async write(x){const s=await this.ready();let b;try{b=typeof s.encryptStringAsync==='function'?await s.encryptStringAsync(JSON.stringify(x)):s.encryptString(JSON.stringify(x))}catch{throw Error('Не удалось зашифровать хранилище Windows.')}if(!Buffer.isBuffer(b)||!b.length)throw Error('Некорректный ответ шифрования Windows.');fs.writeFileSync(this.file+'.tmp',b,{mode:0o600});fs.renameSync(this.file+'.tmp',this.file)}
 change(fn){const run=this.queue.then(async()=>{const x=await this.read();const next=fn(x);await this.write(next);return next.length});this.queue=run.catch(()=>{});return run}
 async merge(rows){return this.change(x=>{const m=new Map(x.map(r=>[JSON.stringify([r.origin,r.username]),r]));for(const r of rows)m.set(JSON.stringify([r.origin,r.username]),r);return [...m.values()]})}
 async list(){return (await this.read()).map(({origin,username})=>({origin,username}))}
 async get(origin,username){return (await this.read()).find(r=>r.origin===origin&&r.username===username)}
 async remove(origin,username){return this.change(x=>x.filter(r=>r.origin!==origin||r.username!==username))}
}
module.exports={Vault};
