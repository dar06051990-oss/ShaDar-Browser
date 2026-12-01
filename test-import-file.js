'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {readImportFile,IMPORT_LIMIT,PASSWORD_LIMIT}=require('./import-file');
const {htmlBookmarks,importTabs}=require('./migration');
(async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pb-large-import-'));try{
 const file=path.join(dir,'bookmarks.html');
 const icon='A'.repeat(70*1024*1024);
 await fs.writeFile(file,'\uFEFF<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><DT><H3>Opera</H3><DL><DT><A HREF="https://example.com" ICON="data:image/png;base64,'+icon+'">Site</A></DL></DL>');
 const s=await readImportFile(file);assert(!s.startsWith('\uFEFF'));const x=htmlBookmarks(s);assert.equal(x[0].children[0].url,'https://example.com/');assert.equal(importTabs(s).tabs.length,1);
 await assert.rejects(readImportFile(file,PASSWORD_LIMIT),/70\.0 МБ.*16 МБ/);
 const json=path.join(dir,'Preferences');await fs.writeFile(json,JSON.stringify({custom_links:{list:[{title:'Site',url:'https://example.com'}]},padding:icon}));assert.equal(JSON.parse(await readImportFile(json)).custom_links.list.length,1);
 await fs.truncate(file,IMPORT_LIMIT+1);await assert.rejects(readImportFile(file),/256 МБ/);
 console.log('PASS: 70 MiB HTML with embedded icon, tabs, 70 MiB JSON, password cap, oversize cap');
 }finally{await fs.rm(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
