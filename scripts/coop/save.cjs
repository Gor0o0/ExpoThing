'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {openCoopSave,listCoopSaves,validCoopSlot}=require('../../src/game/coop-save.ts');
const defaultDir=()=>path.join(os.homedir(),'.wind-island','coop-v1');
function desktopStorage(dir){
 return {
  read(key){try{return fs.readFileSync(path.join(dir,key.replace(/:/g,'-')+'.json'),'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}},
  write(key,value){
   fs.mkdirSync(dir,{recursive:true});
   const file=path.join(dir,key.replace(/:/g,'-')+'.json'),tmp=file+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';
   try{fs.writeFileSync(tmp,value,{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{try{fs.unlinkSync(tmp);}catch(e){if(e.code!=='ENOENT')throw e;}}
  },
 };
}
function desktopSave({dir=defaultDir(),slot,mode}){
 if(!validCoopSlot(slot))throw Error('Choose a co-op slot 1, 2 or 3');
 fs.mkdirSync(dir,{recursive:true});
 const lock=path.join(dir,'host-slot-'+slot+'.lock');
 // Prevent two desktop processes from hosting the same save at the same time.
 // A stale PID lock may be reclaimed after an abrupt stop.
 const acquire=()=>{
  try{const fd=fs.openSync(lock,'wx',0o600);try{fs.writeFileSync(fd,String(process.pid));}finally{fs.closeSync(fd);}return;}
  catch(e){if(e.code!=='EEXIST')throw e;}
  const owner=Number(fs.readFileSync(lock,'utf8'));if(!Number.isSafeInteger(owner)||owner<=0)throw Error('Slot lock is incomplete; check host process before retrying');
  let alive=true;try{process.kill(owner,0);}catch(e){if(e.code==='ESRCH')alive=false;else throw e;}
  if(alive)throw Error('This co-op slot already has a running host');
  fs.unlinkSync(lock);
  const fd=fs.openSync(lock,'wx',0o600);try{fs.writeFileSync(fd,String(process.pid));}finally{fs.closeSync(fd);}
 };
 acquire();
 let session;
 const release=()=>{try{if(fs.readFileSync(lock,'utf8')===String(process.pid))fs.unlinkSync(lock);}catch(e){if(e.code!=='ENOENT')throw e;}};
 try{session=openCoopSave(desktopStorage(dir),slot,mode);}catch(e){release();throw e;}
 let closed=false;
 return {...session,close(){if(closed)return;closed=true;session.close();release();}};
}
module.exports={desktopStorage,desktopSave,defaultDir,listCoopSaves};
