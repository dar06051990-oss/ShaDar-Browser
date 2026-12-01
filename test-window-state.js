'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const {EventEmitter}=require('node:events');const {restoreState,readState,trackWindow}=require('./window-state');
const primary={x:0,y:0,width:1920,height:1040},second={x:-1280,y:0,width:1280,height:720};const screen={getAllDisplays:()=>[{workArea:primary},{workArea:second}],getPrimaryDisplay:()=>({workArea:primary})};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-window-'));const file=path.join(dir,'state.json');
class Win extends EventEmitter{constructor(b){super();this.b=b;this.max=false;this.full=false;this.min=false;this.shown=false;}isDestroyed(){return false;}isMaximized(){return this.max;}isMinimized(){return this.min;}isFullScreen(){return this.full;}getNormalBounds(){return this.b;}maximize(){this.max=true;this.emit('maximize')}show(){this.shown=true;}}
try{
 const initial=readState(file,screen);assert.equal(initial.maximized,true);
 const win=new Win(initial.bounds);let immersive=false;trackWindow(win,file,initial,()=>immersive);win.emit('ready-to-show');assert.equal(win.max,true);assert.equal(win.shown,true);win.emit('close');assert.equal(readState(file,screen).maximized,true);
 win.max=false;win.b={x:80,y:100,width:1100,height:700};win.emit('unmaximize');win.emit('close');assert.deepEqual(readState(file,screen),{bounds:win.b,maximized:false});
 win.full=true;win.b={...primary};win.emit('resize');win.emit('close');assert.deepEqual(readState(file,screen),{bounds:{x:80,y:100,width:1100,height:700},maximized:false});
 win.full=false;win.min=true;win.b={x:-32000,y:-32000,width:160,height:28};win.emit('close');assert.equal(readState(file,screen).bounds.x,80);
 win.min=false;immersive=true;win.b={...primary};win.emit('close');assert.equal(readState(file,screen).bounds.x,80);
 const state={bounds:{x:-1200,y:40,width:1000,height:600},maximized:false};assert.deepEqual(restoreState(state,[primary,second],primary),state);const recovered=restoreState(state,[primary],primary);assert.ok(recovered.bounds.x>=0);assert.ok(recovered.bounds.x+recovered.bounds.width<=1920);
 const resized=restoreState({bounds:{x:1700,y:900,width:3000,height:2000},maximized:true},[primary],primary);assert.deepEqual(resized.bounds,primary);
 fs.writeFileSync(file,'{broken');assert.equal(readState(file,screen).maximized,true);win.emit('closed');console.log('Window state tests passed');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
