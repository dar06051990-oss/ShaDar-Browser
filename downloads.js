'use strict';
const fs=require('node:fs');const path=require('node:path');const {randomUUID}=require('node:crypto');
const active=d=>['progressing','paused','waiting'].includes(d.state)||d.resumable;
class Downloads{
 constructor(file,notify,now=Date.now){this.file=file;this.notify=notify;this.now=now;this.rows=[];this.live=new Map();this.timer=null;try{const data=JSON.parse(fs.readFileSync(file,'utf8'));if(Array.isArray(data))this.rows=data.slice(0,300).filter(x=>typeof x.id==='string'&&typeof x.name==='string'&&typeof x.path==='string').map(x=>({...x,state:active(x)?'interrupted':x.state,resumable:false,speed:0}))}catch{}}
 save(){try{fs.writeFileSync(this.file+'.tmp',JSON.stringify(this.rows.filter(d=>!active(d)).slice(0,300)));fs.renameSync(this.file+'.tmp',this.file)}catch(e){console.error('Downloads:',e.message)}}
 snapshot(){return this.rows.map(d=>({...d,exists:d.state==='completed'&&!!d.path&&fs.existsSync(d.path),eta:d.speed>0&&d.total>d.received?Math.ceil((d.total-d.received)/d.speed):null}))}
 emit(){this.notify(this.snapshot())}
 schedule(){if(this.timer)return;this.timer=setTimeout(()=>{this.timer=null;this.emit()},250);this.timer.unref?.()}
 add(item){const d={id:randomUUID(),name:item.getFilename(),state:'waiting',received:0,total:item.getTotalBytes(),path:'',speed:0,resumable:false,started:this.now()};this.rows.unshift(d);this.live.set(d.id,item);let last=this.now(),bytes=0;
 const update=(state,done=false)=>{const now=this.now(),received=item.getReceivedBytes();d.path=item.getSavePath()||d.path;d.total=item.getTotalBytes();d.received=received;d.state=done?state:item.isPaused()?'paused':state;d.resumable=!done&&state==='interrupted'&&item.canResume();if(d.state==='progressing'&&now-last>=500){const rate=Math.max(0,(received-bytes)*1000/(now-last));d.speed=d.speed?Math.round(.65*d.speed+.35*rate):Math.round(rate);last=now;bytes=received}else if(d.state!=='progressing'){d.speed=0;last=now;bytes=received}if(done){d.speed=0;d.resumable=false;this.live.delete(d.id);this.rows=this.rows.filter((x,i)=>i<300||active(x));this.save();this.emit()}else this.schedule()};
 item.on('updated',(_,state)=>update(state));item.once('done',(_,state)=>update(state,true));this.emit();return d.id}
 control(id,action){const d=this.rows.find(x=>x.id===id),item=this.live.get(id);if(!d||!item)return false;if(action==='pause'&&d.state==='progressing'){item.pause();d.state='paused';d.speed=0}else if(action==='resume'&&(d.state==='paused'||d.resumable)){item.resume();d.state='progressing';d.resumable=false}else if(action==='cancel'){item.cancel()}else return false;this.emit();return true}
 clear(){this.rows=this.rows.filter(d=>this.live.has(d.id));this.save();this.emit()}
 completed(id){const d=this.rows.find(x=>x.id===id);if(!d||d.state!=='completed'||!d.path||!path.isAbsolute(d.path))return null;try{return fs.statSync(d.path).isFile()?d:null}catch{return null}}
 shutdown(){clearTimeout(this.timer);for(const d of this.rows)if(this.live.has(d.id)){d.state='interrupted';d.resumable=false;d.speed=0}this.save()}
}
module.exports={Downloads};
