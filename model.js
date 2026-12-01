'use strict';
const {randomUUID}=require('node:crypto');
const colors=['#8960ff','#ed587c','#ff926e','#c3d95a','#48bdd7','#73b995'];
const id=()=>randomUUID();
const valid=u=>{try{return ['http:','https:'].includes(new URL(u).protocol)}catch{return false}};
function sameSite(a,b){try{return new URL(a).hostname.replace(/^www\./,'')===new URL(b).hostname.replace(/^www\./,'')}catch{return false}}
function address(s,engine='google'){s=String(s||'').trim();if(!s)return '';if(valid(s))return new URL(s).href;if(/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/.*)?$/i.test(s)||/^\d+\.\d+\.\d+\.\d+(?::\d+)?(?:\/.*)?$/.test(s))return 'http://'+s;if(!/\s/.test(s)&&/^[\w.-]+\.[a-z]{2,}(?::\d+)?(?:[/?#].*)?$/i.test(s))return 'https://'+s;return (engine==='yandex'?'https://yandex.com/search/?text=':'https://www.google.com/search?q=')+encodeURIComponent(s)}
function cleanItems(xs,depth=0){if(!Array.isArray(xs)||depth>16)return [];return xs.slice(0,2000).flatMap(x=>{if(!x||typeof x!=='object')return [];const title=String(x.title||x.url||'Папка').slice(0,250);if(x.type==='folder')return [{id:id(),type:'folder',title,children:cleanItems(x.children,depth+1)}];return valid(x.url)?[{id:id(),type:'site',title,url:new URL(x.url).href}]:[]})}
function cleanPrefs(p={}){p=p||{};const n=(k,a,b,d)=>Number.isFinite(p[k])?Math.max(a,Math.min(b,p[k])):d;return {engine:p.engine==='yandex'?'yandex':'google',columns:n('columns',3,12,7),width:n('width',90,220,145),height:n('height',55,150,85),opacity:n('opacity',10,100,24),shade:n('shade',0,80,10),bgColor:/^#[0-9a-f]{6}$/i.test(p.bgColor)?p.bgColor:'#141519',wallpaper:typeof p.wallpaper==='string'&&p.wallpaper.length<30000000&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(p.wallpaper)?p.wallpaper:'',autoGroups:p.autoGroups!==false,deferBackground:p.deferBackground!==false,highlightLinks:p.highlightLinks!==false,highlightDuplicates:p.highlightDuplicates!==false}}
class Model {
 constructor(){this.tabs=[];this.groups=[];this.active=null;this.prefs=cleanPrefs();this.items=cleanItems([['Google','https://google.com'],['YouTube','https://youtube.com'],['GitHub','https://github.com'],['CivitAI','https://civitai.com']].map(([title,url])=>({title,url})));this.bookmarks=[];this.history=[];this.closed=[];this.openers=new Map()}
 tab(k){return this.tabs.find(t=>t.id===k)} group(k){return this.groups.find(g=>g.id===k)}
 add(url='',{activate=true,opener=null,group=null,autoGroup=true}={}){const t={id:id(),url:valid(url)?url:'',title:url||'Экспресс-панель',group:null,icon:'',loading:false};const parent=this.tab(opener);if(!group&&autoGroup&&parent&&parent.url&&sameSite(parent.url,t.url)&&this.prefs.autoGroups){group=parent.group||this.makeGroup('',[parent.id]).id}if(this.group(group))t.group=group;let i=this.tabs.length;
  if(parent&&parent.group===t.group){i=this.tabs.indexOf(parent)+1;while(i<this.tabs.length&&this.tabs[i].group===t.group&&this.descendsFrom(this.tabs[i].id,parent.id))i++}
  else if(t.group){const last=this.tabs.findLastIndex(x=>x.group===t.group);if(last>=0)i=last+1}
  else if(parent){i=parent.group?this.tabs.findLastIndex(x=>x.group===parent.group)+1:this.tabs.indexOf(parent)+1;while(i<this.tabs.length&&!this.tabs[i].group&&this.descendsFrom(this.tabs[i].id,parent.id))i++}
  this.tabs.splice(i,0,t);if(parent)this.openers.set(t.id,parent.id);if(activate||!this.active)this.active=t.id;return t}
 descendsFrom(k,ancestor){const seen=new Set();while(this.openers.has(k)&&!seen.has(k)){seen.add(k);k=this.openers.get(k);if(k===ancestor)return true}return false}
 makeGroup(title='',ids=[]){const g={id:id(),title:String(title).slice(0,80),color:colors[this.groups.length%colors.length],collapsed:false};this.groups.push(g);if(ids.length===1){const t=this.tab(ids[0]);if(t&&!t.group){t.group=g.id;return g}}for(const k of ids)this.move(k,g.id);return g}
 move(k,gid,before=null){const t=this.tab(k);if(!t||before===k)return; if(gid&&!this.group(gid))return;this.openers.delete(k);this.tabs.splice(this.tabs.indexOf(t),1);t.group=gid||null;let i=before?this.tabs.findIndex(x=>x.id===before&&x.group===t.group):-1;if(i<0&&t.group){const last=this.tabs.findLastIndex(x=>x.group===t.group);if(last>=0)i=last+1}if(i<0)i=this.tabs.length;this.tabs.splice(i,0,t);this.prune()}
 prune(){this.groups=this.groups.filter(g=>this.tabs.some(t=>t.group===g.id)||g===this.groups.at(-1)&&!this.tabs.length)}
 toggle(gid){const g=this.group(gid);if(g)g.collapsed=!g.collapsed}
 visible(t){const g=this.group(t.group);return !g?.collapsed||t.id===this.active}
 close(k){const i=this.tabs.findIndex(t=>t.id===k);if(i<0)return;const [t]=this.tabs.splice(i,1);const parent=this.openers.get(k);for(const [child,opener] of this.openers)if(opener===k){if(parent)this.openers.set(child,parent);else this.openers.delete(child)}this.openers.delete(k);if(t.url)this.closed.unshift({url:t.url,title:t.title});this.closed=this.closed.slice(0,30);if(this.active===k)this.active=this.tabs[Math.min(i,this.tabs.length-1)]?.id||null;this.prune();return t}
 snapshot(){return {tabs:this.tabs,groups:this.groups,active:this.active,prefs:this.prefs,items:this.items,bookmarks:this.bookmarks,history:this.history}}
}
module.exports={Model,valid,address,cleanItems,cleanPrefs,colors};
