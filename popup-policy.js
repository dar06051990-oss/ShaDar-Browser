'use strict';
const {valid}=require('./model');
function urlKey(url){try{const u=new URL(url);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}}
class PopupPolicy{
 constructor({now=Date.now}={}){this.now=now;this.hover='';this.gesture=null;this.pressed=false}
 target(url){this.hover=urlKey(url)}
 clear(){this.hover='';this.gesture=null;this.pressed=false}
 mouse(input){if(input.type==='mouseLeave'){this.clear();return}if(!['left','middle'].includes(input.button))return;if(input.type==='mouseDown'){this.pressed=true;this.gesture={time:this.now(),target:this.hover,used:false}}else if(input.type==='mouseUp'&&this.pressed){this.pressed=false;if(this.gesture&&!this.gesture.used)this.gesture.time=this.now()}}
 key(input){if(input.type==='keyDown'&&!input.isAutoRepeat&&['Enter',' '].includes(input.key))this.gesture={time:this.now(),target:this.hover,used:false}}
 // Strict mode allows only the actual link indicated by Chromium and a recent native input.
 // Script-created windows (including ones triggered by an unrelated click) require a site exception.
 allow(details,{enabled=true,active=true}={}){if(!valid(details.url)||details.postBody)return false;if(!enabled)return true;const g=this.gesture;if(!active||!g||g.used||this.now()-g.time>1500||!g.target||g.target!==urlKey(details.url))return false;g.used=true;return true}
}
module.exports={PopupPolicy};
