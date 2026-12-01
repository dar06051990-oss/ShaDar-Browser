'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const {spawnSync}=require('node:child_process');const {Model}=require('./model');const {SessionStore,encode,decode}=require('./session-store');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'pb-session-'));
const location=n=>path.join(root,n,'browser-state.json');
const snapshot=n=>{const m=new Model();const t=m.add('https://example.com/'+n);m.add('https://example.com/other',{opener:t.id,activate:false});m.toggle(m.groups[0].id);return m.snapshot();};
try{
 const file=location('normal'),s=new SessionStore(file);assert.deepEqual(s.start(),{state:null,unclean:false,recovered:false,source:null});const states=Array.from({length:5},(_,i)=>snapshot(i));for(const state of states)s.save(state);
 assert.equal(s.save(states[4]),false);assert.deepEqual(decode(fs.readFileSync(file,'utf8')).state,states[4]);for(let i=0;i<3;i++)assert.deepEqual(decode(fs.readFileSync(s.backups[i],'utf8')).state,states[3-i]);
 s.finish();const clean=new SessionStore(file);assert.equal(clean.start().unclean,false);clean.finish();
 const damaged=JSON.parse(fs.readFileSync(file));damaged.tabs[0].title='changed without hash';fs.writeFileSync(file,JSON.stringify(damaged));const recovered=new SessionStore(file);const result=recovered.start();assert.equal(result.recovered,true);assert.equal(result.source,s.backups[0]);assert.deepEqual(result.state,states[3]);assert.deepEqual(decode(fs.readFileSync(file,'utf8')).state,states[3]);assert.deepEqual(decode(fs.readFileSync(s.backups[1],'utf8')).state,states[2]);recovered.finish();
 fs.writeFileSync(file,'broken');fs.writeFileSync(s.backups[0],'broken');const second=new SessionStore(file);assert.deepEqual(second.start().state,states[2]);second.finish();
 const legacy=location('legacy');fs.mkdirSync(path.dirname(legacy));fs.writeFileSync(legacy,JSON.stringify(states[0]));const old=new SessionStore(legacy);assert.deepEqual(old.start().state,states[0]);old.save(states[0]);assert.equal(decode(fs.readFileSync(legacy,'utf8')).verified,true);old.finish();
 const tmp=location('temp');fs.mkdirSync(path.dirname(tmp));fs.writeFileSync(tmp+'.tmp',encode(states[1]));const temp=new SessionStore(tmp);assert.equal(temp.start().recovered,true);assert.deepEqual(decode(fs.readFileSync(tmp,'utf8')).state,states[1]);temp.finish();
 const bad=location('bad');fs.mkdirSync(path.dirname(bad));fs.writeFileSync(bad,'{"tabs":[]}');fs.writeFileSync(bad+'.bak1','bad backup');assert.throws(()=>new SessionStore(bad).start(),/повреждены/);assert.equal(fs.readFileSync(bad,'utf8'),'{"tabs":[]}');assert.equal(fs.readFileSync(bad+'.bak1','utf8'),'bad backup');
 // A process killed without graceful cleanup leaves its durable session and marker.
 const crash=location('crash');const child=spawnSync(process.execPath,['-e',`const {SessionStore}=require('./session-store');const s=new SessionStore(process.argv[1]);s.start();s.save(JSON.parse(process.argv[2]));process.kill(process.pid,'SIGKILL');`,crash,JSON.stringify(states[4])],{cwd:__dirname});assert.ok(child.signal||child.status!==0);const next=new SessionStore(crash);const restored=next.start();assert.equal(restored.unclean,true);assert.deepEqual(restored.state,states[4]);next.finish();
 // Simulate failed replacement of primary; old committed file and backup survive.
 const failed=location('failed');const f=new SessionStore(failed);f.start();f.save(states[0]);const rename=fs.renameSync;try{fs.renameSync=(a,b)=>{if(b===failed)throw Object.assign(Error('simulated write failure'),{code:'EIO'});return rename(a,b)};assert.throws(()=>f.save(states[1]),/simulated/);}finally{fs.renameSync=rename;}assert.deepEqual(decode(fs.readFileSync(failed,'utf8')).state,states[0]);assert.deepEqual(decode(fs.readFileSync(f.backups[0],'utf8')).state,states[0]);f.save(states[1]);f.finish();
 assert.throws(()=>decode('{}'));assert.throws(()=>decode(JSON.stringify({...states[0],active:'missing'})));
 console.log('Session store tests passed');
}finally{fs.rmSync(root,{recursive:true,force:true});}
