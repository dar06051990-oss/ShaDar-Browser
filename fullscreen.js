'use strict';
// Native window fullscreen and HTML fullscreen have separate ownership.
class Fullscreen {
  constructor({active,eligible,windowMode,relayout,exitDocument,notice=()=>{}}){Object.assign(this,{active,eligible,windowMode,relayout,exitDocument,notice});this.browser=false;this.owner=null;}
  permission(wc,name){return name==='fullscreen'&&!!wc&&wc===this.active()&&this.eligible(wc);}
  apply(){this.windowMode(this.browser||!!this.owner);this.relayout();}
  enter(wc){if(!this.permission(wc,'fullscreen')){this.exitDocument(wc);return false;}if(this.owner===wc)return true;if(this.owner)this.exitDocument(this.owner);this.owner=wc;this.apply();this.notice(wc);return true;}
  leave(wc){if(this.owner!==wc)return false;this.owner=null;this.apply();return true;}
  end(wc=this.owner){if(!wc||wc!==this.owner)return false;this.owner=null;this.exitDocument(wc);this.apply();return true;}
  toggle(){if(this.owner){this.end();return;}this.browser=!this.browser;this.apply();}
  escape(){if(this.owner)return this.end();if(!this.browser)return false;this.browser=false;this.apply();return true;}
  nativeExit(){const old=this.owner;this.owner=null;this.browser=false;if(old)this.exitDocument(old);this.relayout();}
  immersive(wc){return !!wc&&(this.owner===wc||this.browser);}
}
function pageBounds(w,h,{immersive=false,panel=false,find=false}={}){const x=immersive?0:48+(panel?300:0),y=immersive?0:86+(find?38:0);return {x,y,width:Math.max(1,w-x),height:Math.max(1,h-y)};}
module.exports={Fullscreen,pageBounds};
