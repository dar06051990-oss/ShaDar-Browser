'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {savedLinkTabIds,duplicateTabIds}=require('./link-hover');
const {cleanPrefs}=require('./model');
const u='https://www.youtube.com/watch?v=abcdefghijk';
const state={active:'home',prefs:cleanPrefs(),tabs:[{id:'home',url:''},{id:'a',url:u},{id:'b',url:'https://youtu.be/abcdefghijk',group:'g'},{id:'c',url:'https://example.com/a'},{id:'d',url:'https://example.com/b'}],groups:[{id:'g',collapsed:true}]};
assert.deepEqual(savedLinkTabIds(state,u+'&si=tracking'),['a','b']);assert.deepEqual(savedLinkTabIds(state,'https://example.com/a'),['c']);assert.deepEqual(savedLinkTabIds(state,'javascript:alert(1)'),[]);assert.deepEqual(savedLinkTabIds(state,''),[]);
state.prefs.highlightLinks=false;assert.deepEqual(savedLinkTabIds(state,u),[]);state.prefs=cleanPrefs();
const element=dataset=>({dataset,classList:{toggle(_,v){this.matched=v}},closest(){return this.dataset.savedUrl?this:null}});
const a=element({tabId:'a'}),c=element({tabId:'c'}),mark=element({groupId:'g'}),tile=element({savedUrl:u}),bookmark=element({savedUrl:'https://example.com/a'}),folder=element({});
function root(nodes){return {hooks:{},contains:n=>nodes.includes(n),addEventListener(k,f){this.hooks[k]=f}}}
const grid=root([tile,folder]),sidebar=root([bookmark]);const docHooks={},windowHooks={};let hit=tile;
const roots={tiles:grid,panelbody:sidebar,dial:{hidden:false},panel:{hidden:false},tabs:{querySelectorAll:s=>s==='.tab'?[a,c]:[mark]}};
const ui={state,drag:null,panel:'',hoveredTabId:null,hoveredSavedUrl:'',savedPointer:null,hoveredLinks:new Set(),savedLinkTabIds,duplicateTabIds,$:k=>roots[k],document:{elementFromPoint:()=>hit,addEventListener:(k,f)=>docHooks[k]=f},window:{addEventListener:(k,f)=>windowHooks[k]=f}};
vm.createContext(ui);const src=fs.readFileSync('renderer.js','utf8');vm.runInContext(src.slice(src.indexOf('function paintLinkHover()'),src.indexOf('window.browser.onLinkHover'))+src.slice(src.indexOf('function setSavedHover('),src.indexOf('function renderTabs()')),ui);
const event={pointerType:'mouse',clientX:10,clientY:20};grid.hooks.pointerover(event);assert(a.classList.matched&&mark.classList.matched&&!c.classList.matched);
// Re-rendered nodes and scroll must not leave the old highlight behind.
hit=folder;ui.refreshSavedHover();assert(!a.classList.matched&&!mark.classList.matched);hit=tile;grid.hooks.pointermove(event);assert(a.classList.matched);hit=null;docHooks.scroll();assert(!a.classList.matched);
hit=tile;grid.hooks.pointerover(event);grid.hooks.pointerleave();assert(!a.classList.matched&&!mark.classList.matched);
grid.hooks.pointerover(event);grid.hooks.dragstart();assert(!a.classList.matched);
grid.hooks.pointerover(event);windowHooks.blur();assert(!a.classList.matched);
grid.hooks.pointerover(event);state.prefs.highlightLinks=false;ui.paintLinkHover();assert(!a.classList.matched);state.prefs.highlightLinks=true;ui.paintLinkHover();assert(a.classList.matched);
roots.dial.hidden=true;ui.refreshSavedHover();assert(!a.classList.matched);grid.hooks.pointerleave();
ui.panel='bookmarks';hit=bookmark;sidebar.hooks.pointerover(event);assert(c.classList.matched&&!a.classList.matched);ui.panel='history';ui.refreshSavedHover();assert(!c.classList.matched);
assert.equal(state.active,'home');assert.equal(state.tabs.length,5);
assert(src.includes("if(x.type==='site')t.dataset.savedUrl=x.url"));assert(src.includes('entry(x.title,x.url,true)'));
console.log('PASS: saved tiles and bookmarks, YouTube aliases, deferred copies, collapsed island, scrolling, rebuild, leave, drag, blur and opt-out (mock DOM)');
