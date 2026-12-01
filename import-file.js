'use strict';
const fs=require('node:fs/promises');
const MiB=1024*1024;
const IMPORT_LIMIT=256*MiB;
const PASSWORD_LIMIT=16*MiB;
async function readImportFile(file,max=IMPORT_LIMIT){
  const handle=await fs.open(file,'r');
  try{
    const stat=await handle.stat();
    const tooBig=size=>new Error(`Файл слишком большой: ${(size/MiB).toFixed(1)} МБ. Допустимо до ${max/MiB} МБ.`);
    if(!stat.isFile())throw Error('Выберите обычный файл.');
    if(stat.size>max)throw tooBig(stat.size);
    // Read a bounded number of bytes, even if the source grows after stat().
    const buffer=Buffer.allocUnsafe(stat.size+1);
    let offset=0;
    while(offset<buffer.length){
      const {bytesRead}=await handle.read(buffer,offset,buffer.length-offset,null);
      if(!bytesRead)break;
      offset+=bytesRead;
    }
    if(offset>max)throw tooBig(offset);
    if(offset>stat.size)throw Error('Файл изменился во время чтения. Повторите импорт.');
    return buffer.toString('utf8',0,offset).replace(/^\uFEFF/,'');
  }finally{await handle.close()}
}
module.exports={readImportFile,IMPORT_LIMIT,PASSWORD_LIMIT};
