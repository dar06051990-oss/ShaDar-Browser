'use strict';
// Matching is local; never activate or load a tab as a consequence of hovering.
function linkKey(value){
  if(typeof value!=='string'||!value||value.length>16384)return '';
  try{
    const u=new URL(value);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';
    // YouTube links often include tracking and playlist parameters or use Shorts/short URLs.
    let video='';
    if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){
      if(u.pathname==='/watch')video=u.searchParams.get('v')||'';
      else video=/^\/(?:shorts|live)\/([\w-]{11})\/?$/.exec(u.pathname)?.[1]||'';
    }else if(u.hostname==='youtu.be')video=/^\/([\w-]{11})\/?$/.exec(u.pathname)?.[1]||'';
    if(/^[\w-]{11}$/.test(video))return 'youtube-video:'+video;
    return u.href;
  }catch{return ''}
}
class LinkHover{
  constructor(send){this.send=send;this.source=null;this.key='';this.last=[]}
  update(source,url,model){if(source!==model.active)return;this.source=source;this.key=linkKey(url);this.sync(model)}
  clear(){this.source=null;this.key='';this.publish([])}
  sync(model){if(this.source!==model.active||!this.key||model.prefs?.highlightLinks===false){this.clear();return}this.publish(model.tabs.filter(t=>linkKey(t.url)===this.key).map(t=>t.id))}
  publish(ids){if(ids.length===this.last.length&&ids.every((id,i)=>id===this.last[i]))return;this.last=ids;this.send(ids)}
}
// Only copies of the hovered tab, never unrelated pages or empty new tabs.
function duplicateTabIds(model,sourceId){
  if(!model||!sourceId||model.prefs?.highlightDuplicates===false)return [];
  const source=model.tabs.find(t=>t.id===sourceId),key=linkKey(source?.url);
  if(!key)return [];
  return model.tabs.filter(t=>t.id!==sourceId&&linkKey(t.url)===key).map(t=>t.id);
}
// Saved items use the same matching rules and preference as web links.
function savedLinkTabIds(model,url){
  if(!model||model.prefs?.highlightLinks===false)return [];
  const key=linkKey(url);if(!key)return [];
  return model.tabs.filter(t=>linkKey(t.url)===key).map(t=>t.id);
}
if(typeof module!=='undefined'&&module.exports)module.exports={linkKey,LinkHover,duplicateTabIds,savedLinkTabIds};
