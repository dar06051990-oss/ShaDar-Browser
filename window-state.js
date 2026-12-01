'use strict';
const fs=require('node:fs');
const valid=b=>b&&['x','y','width','height'].every(k=>Number.isSafeInteger(b[k]))&&b.width>0&&b.height>0;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function restoreState(raw,areas,primary){
  const saved=valid(raw?.bounds)?raw.bounds:null;
  const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
  const area=(saved&&areas.filter(a=>overlap(a,saved)>0).sort((a,b)=>overlap(b,saved)-overlap(a,saved))[0])||primary;
  const width=clamp(saved?.width||1450,Math.min(750,area.width),area.width),height=clamp(saved?.height||900,Math.min(500,area.height),area.height);
  const visible=saved&&overlap(area,saved)>0;
  const x=visible?clamp(saved.x,area.x,area.x+area.width-width):area.x+Math.floor((area.width-width)/2);
  const y=visible?clamp(saved.y,area.y,area.y+area.height-height):area.y+Math.floor((area.height-height)/2);
  return {bounds:{x,y,width,height},maximized:typeof raw?.maximized==='boolean'?raw.maximized:true};
}
function readState(file,screen){let raw;try{raw=JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){if(e.code!=='ENOENT')console.error('Window state:',e.message)}return restoreState(raw,screen.getAllDisplays().map(d=>d.workArea),screen.getPrimaryDisplay().workArea);}
function trackWindow(win,file,initial,immersive=()=>false){
  let state=initial,timer,ready=false;
  function capture(beforeFullscreen=false){if(!ready||win.isDestroyed()||win.isMinimized()||win.isFullScreen()||(!beforeFullscreen&&immersive()))return;const bounds=win.getNormalBounds();if(valid(bounds))state={bounds,maximized:win.isMaximized()};}
  function write(){clearTimeout(timer);try{fs.writeFileSync(file+'.tmp',JSON.stringify(state));fs.renameSync(file+'.tmp',file)}catch(e){console.error('Window state:',e.message)}}
  function changed(){if(!ready)return;capture();clearTimeout(timer);timer=setTimeout(write,300);}
  for(const event of ['move','resize','maximize','unmaximize','restore','leave-full-screen'])win.on(event,changed);
  win.once('ready-to-show',()=>{if(win.isDestroyed())return;if(initial.maximized)win.maximize();win.show();ready=true;changed();});
  win.on('close',()=>{if(ready){capture();write();}});
  win.on('closed',()=>clearTimeout(timer));
  return {capture,write};
}
module.exports={restoreState,readState,trackWindow};
