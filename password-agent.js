'use strict';
// Isolated sandbox preload. Never exposes IPC or credentials to page JS.
const {ipcRenderer}=require('electron');
if(process.isMainFrame && location.protocol==='https:'){
 const nonce=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join('-');
 const send=(kind,data={})=>ipcRenderer.send('password-agent',{kind,nonce,...data});
 const selector='input'; const touched=new WeakSet();
 let lastGesture=0,lastFocus=null,previousAuto='',timer,serial=0; const ids=new WeakMap();
 const id=e=>{if(!e)return 0;if(!ids.has(e))ids.set(e,++serial);return ids.get(e)};
 const visible=e=>{if(!e||!e.isConnected||e.disabled||e.readOnly||e.closest('[inert],[hidden],[aria-hidden="true"]')||!e.getClientRects().length)return false;const s=getComputedStyle(e);return s.visibility==='visible'&&s.display!=='none'&&s.opacity!=='0'};
 const token=e=>(e.autocomplete||'').toLowerCase().split(/\s+/);
 const userPattern=/^(?:login|logon|username|user_name|user|email|identifier|account|login_field|loginfmt|userid|user_id|phone|phoneNumber|mail|e-mail)$/i;
 const userLabel=/(?:\b(?:e[ -]?mail|login|log[ -]?in|user[ -]?name|phone(?: number)?)\b|почт[аыуе]|электронн[а-яё]+\s+адрес|логин|телефон)/i;
 const username=e=>visible(e)&&['text','email','tel'].includes(e.type)&&!token(e).some(x=>['one-time-code','new-password','cc-number','cc-csc'].includes(x))&&(token(e).includes('username')||token(e).includes('email')||e.type==='email'||[e.name,e.id].some(x=>userPattern.test(x||'')));
 // Placeholder/label clues only count when a unique password field is present.
 const pairedUsername=e=>username(e)||visible(e)&&['text','email','tel'].includes(e.type)&&!token(e).some(x=>['one-time-code','new-password','cc-number','cc-csc'].includes(x))&&userLabel.test([e.placeholder,e.getAttribute?.('aria-label'),...Array.from(e.labels||[],l=>l.textContent)].filter(Boolean).join(' '));
 const password=e=>visible(e)&&e.type==='password'&&!token(e).some(x=>['new-password','one-time-code'].includes(x));
 function actionSafe(form){try{return !form||new URL(form.action,location.href).origin===location.origin&&form.method.toLowerCase()==='post'&&Array.from(form.querySelectorAll('[formaction],[formmethod]')).every(b=>(!b.hasAttribute('formaction')||new URL(b.formAction,location.href).origin===location.origin)&&(!b.hasAttribute('formmethod')||b.formMethod.toLowerCase()==='post'))}catch{return false}}
 function fields(preferred=document.activeElement){const all=Array.from(document.querySelectorAll(selector)).slice(0,2000);const ps=all.filter(password);let p=ps.includes(preferred)?preferred:null;if(!p){const scoped=preferred?.form?ps.filter(x=>x.form===preferred.form):ps;if(scoped.length===1)p=scoped[0];else if(scoped.length>1)return null}const form=p?.form||preferred?.form||null;const scope=form?all.filter(x=>x.form===form):all.filter(x=>!x.form);if(!actionSafe(form)||p&&scope.filter(e=>visible(e)&&e.type==='password').length!==1)return null;const us=scope.filter(p?pairedUsername:username);const u=us.includes(preferred)?preferred:us.length===1?us[0]:us.filter(e=>token(e).includes('username')).length===1?us.find(e=>token(e).includes('username')):null;if(!u&&!p)return null;if(!p&&!u)return null;return {u,p,form,key:id(u)+':'+id(p)}}
 function scan(kind,preferred){const f=fields(preferred);if(kind==='auto'&&(!f||previousAuto===f.key))return;if(kind==='auto')previousAuto=f.key;send(kind,{key:f?.key||'',hasUser:!!f?.u,hasPassword:!!f?.p,form:!!f?.form,formSafe:!!f,nonemptyUser:!!f?.u?.value});}
 function setValue(e,value){if(!visible(e)||!e.isConnected)return false;const native=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;native.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true}
 ipcRenderer.on('password-scan',()=>scan('manual',lastFocus?.isConnected?lastFocus:document.activeElement));
 ipcRenderer.on('password-rescan',()=>{previousAuto='';scan('auto')});
 ipcRenderer.on('password-fill',(_,d)=>{if(!d||d.nonce!==nonce||d.origin!==location.origin||document.visibilityState==='hidden')return;const f=fields(lastFocus?.isConnected?lastFocus:document.activeElement);if(!f||f.key!==d.key||!actionSafe(f.form)||d.auto&&f.p&&(!f.form||!f.u))return;
  const u=f.u,p=f.p;if(u&&u.value&&u.value!==d.username&&d.auto)return;if(p&&p.value)return;
  if(u&&u.value!==d.username&&(!d.auto||!u.value&&!touched.has(u)))setValue(u,d.username);else if(u&&u.value!==d.username)return;
  if(p&&typeof d.password==='string'&&!p.value&&!touched.has(p)&&actionSafe(f.form)&&fields(lastFocus?.isConnected?lastFocus:document.activeElement)?.p===p)setValue(p,d.password);
 });
 function gesture(e){if(!e.isTrusted)return;lastGesture=Date.now();const t=e.target;if(t instanceof HTMLInputElement&&(username(t)||password(t)||fields(t)?.u===t)){lastFocus=t;if(e.type==='pointerdown'){scan('focus',t)}}}
 document.addEventListener('pointerdown',gesture,true);document.addEventListener('keydown',gesture,true);
 document.addEventListener('input',e=>{if(e.isTrusted&&e.target instanceof HTMLInputElement)touched.add(e.target)},true);
 document.addEventListener('submit',e=>{if(!e.isTrusted||Date.now()-lastGesture>5000)return;const form=e.target;if(!(form instanceof HTMLFormElement)||!actionSafe(form))return;const s=e.submitter;if(s&&((s.hasAttribute('formaction')&&new URL(s.formAction,location.href).origin!==location.origin)||(s.hasAttribute('formmethod')&&s.formMethod.toLowerCase()!=='post')))return;
 const f=fields(Array.from(form.elements).find(password));if(!f||f.form!==form||!f.p||!f.p.value||!touched.has(f.p)||!f.u?.value)return;send('submit',{username:f.u.value.slice(0,4096),password:f.p.value.slice(0,65536)});
 },true);
 function start(){send('ready');scan('auto');new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>scan('auto'),180)}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['type','hidden','disabled','readonly','autocomplete','style','class']});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){previousAuto='';scan('auto')}})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
