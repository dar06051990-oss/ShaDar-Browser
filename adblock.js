'use strict';
const fs=require('node:fs');const path=require('node:path');
const LISTS={ads:['https://easylist.to/easylist/easylist.txt','https://easylist-downloads.adblockplus.org/advblock.txt'],trackers:['https://easylist.to/easylist/easyprivacy.txt']};
const DAY=86400000;
function host(u){try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.hostname.toLowerCase():''}catch{return ''}}
class AdBlock{
 constructor(dir,{fetcher=globalThis.fetch,library}={}){this.dir=dir;this.fetcher=fetcher;this.lib=library;this.prefs={ads:true,trackers:true,popups:true,popupExceptions:[],exceptions:[]};this.engines={};this.counts=new Map();this.popupCounts=new Map();this.pages=new Map();this.status='loading';this.errors=[];try{const p=JSON.parse(fs.readFileSync(path.join(dir,'adblock-settings.json'),'utf8'));this.prefs={ads:p.ads!==false,trackers:p.trackers!==false,popups:p.popups!==false,popupExceptions:Array.isArray(p.popupExceptions)?p.popupExceptions.filter(x=>typeof x==='string').slice(0,2000):[],exceptions:Array.isArray(p.exceptions)?p.exceptions.filter(x=>typeof x==='string').slice(0,2000):[]}}catch{}}
 save(){try{fs.mkdirSync(this.dir,{recursive:true});fs.writeFileSync(path.join(this.dir,'adblock-settings.json'),JSON.stringify(this.prefs,null,2))}catch(e){console.error('Adblock settings:',e.message)}}
 except(url){const h=host(url);return !!h&&this.prefs.exceptions.includes(h)}
 toggleSite(url){const h=host(url);if(!h)return;this.prefs.exceptions=this.except(url)?this.prefs.exceptions.filter(x=>x!==h):[...this.prefs.exceptions,h];this.save()}
 set(k,v){if(['ads','trackers','popups'].includes(k)){this.prefs[k]=!!v;this.save()}}
 popupEnabled(url){return this.prefs.popups&&!this.except(url)&&!this.prefs.popupExceptions.includes(host(url))}
 popupExcept(url){return this.prefs.popupExceptions.includes(host(url))}
 togglePopupSite(url){const h=host(url);if(!h)return;this.prefs.popupExceptions=this.popupExcept(url)?this.prefs.popupExceptions.filter(x=>x!==h):[...this.prefs.popupExceptions,h];this.save()}
 blockedPopup(id){this.popupCounts.set(id,this.popupCount(id)+1)}
 popupCount(id){return this.popupCounts.get(id)||0}
 reset(id,url){this.popupCounts.set(id,0);this.counts.set(id,0);this.pages.set(id,url)}
 forget(id){this.popupCounts.delete(id);this.counts.delete(id);this.pages.delete(id)}
 count(id){return this.counts.get(id)||0}
 async readList(url,force){const name=path.join(this.dir,encodeURIComponent(url)+'.txt');let cached='';let fresh=false;try{cached=fs.readFileSync(name,'utf8');fresh=Date.now()-fs.statSync(name).mtimeMs<DAY}catch{}if(cached&&fresh&&!force)return cached;try{const r=await this.fetcher(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);const s=await r.text();if(s.length<1000||s.length>30*1024*1024||!/^\s*(?:\[Adblock|!)/i.test(s))throw Error('Invalid list');fs.mkdirSync(this.dir,{recursive:true});fs.writeFileSync(name+'.tmp',s);fs.renameSync(name+'.tmp',name);return s}catch(e){this.errors.push(url+': '+e.message);return cached}}
 async refresh(force=false){if(this.pending)return this.pending;this.pending=this._refresh(force).finally(()=>{this.pending=null});return this.pending}
 async _refresh(force){this.errors=[];try{this.lib=this.lib||require('@ghostery/adblocker');const results=await Promise.all(Object.entries(LISTS).map(async ([k,urls])=>[k,(await Promise.all(urls.map(u=>this.readList(u,force)))).filter(Boolean).join('\n')]));for(const [k,s] of results){if(s)this.engines[k]=this.lib.FiltersEngine.parse(s)}this.status=Object.keys(this.engines).length===2?(this.errors.length?'cached':'ready'):Object.keys(this.engines).length?'partial':'error'}catch(e){this.errors.push(e.message);this.status=Object.keys(this.engines).length?'partial':'error'}return this.status}
 enabled(url){return !this.except(url)&&(this.prefs.ads||this.prefs.trackers)}
 intercept(details,callback){let cancel=false;try{const {resourceType,type,url,webContentsId:id,referrer}=details;const kind=resourceType||type||'other';if(kind==='mainFrame'||kind==='main_frame'){this.reset(id,url)}else if(this.lib&&/^https?:/.test(url)){const page=this.pages.get(id)||referrer||'';if(this.enabled(page)){const req=this.lib.Request.fromRawDetails({url,sourceUrl:referrer||page,type:kind,tabId:id});for(const k of ['ads','trackers']){if(this.prefs[k]&&this.engines[k]?.match(req).match){cancel=true;break}}if(cancel)this.counts.set(id,this.count(id)+1)}}}catch(e){/* fail open on unsupported requests */}callback({cancel})}
 attach(ses){ses.webRequest.onBeforeRequest({urls:['<all_urls>']},(d,cb)=>this.intercept(d,cb))}
 async cosmetics(wc){const url=wc.getURL();if(!this.lib||!this.enabled(url)||!host(url))return;try{const req=this.lib.Request.fromRawDetails({url,type:'main_frame'});const css=['ads','trackers'].filter(k=>this.prefs[k]&&this.engines[k]).map(k=>this.engines[k].getCosmeticsFilters({url,hostname:req.hostname,domain:req.domain}).styles).filter(s=>typeof s==='string'&&s.trim()).join('\n');if(css&&wc.getURL()===url&&!wc.isDestroyed())await wc.insertCSS(css,{cssOrigin:'user'})}catch{}}
}
module.exports={AdBlock,host};
