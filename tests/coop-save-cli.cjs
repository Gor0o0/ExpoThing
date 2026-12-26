'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-v14-cli-'));
async function main(){
 for(const [mode,signal] of [['--create','SIGKILL'],['--resume','SIGTERM']]){
  const p=spawn(process.execPath,['scripts/coop/host.cjs','--slot','3',mode],{env:{...process.env,COOP_SAVE_DIR:dir,COOP_PORT:'0'}});
  await new Promise((ok,err)=>{p.stdout.on('data',d=>{if(String(d).includes('Local room:'))ok()});p.stderr.on('data',d=>err(Error(String(d))));p.once('error',err);p.once('exit',c=>err(Error('Exited '+c)));});
  const stop=new Promise(ok=>p.once('exit',(c,s)=>ok({c,s})));p.kill(signal);
  const end=await stop;if(signal==='SIGTERM')assert.equal(end.c,0);else assert.equal(end.s,signal);
 }
 const {desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
 assert.deepEqual(listCoopSaves(desktopStorage(dir)).map(v=>v.status),['empty','empty','ready']);
 console.log('PASS cross-shell CLI create/resume flags, actual separate host processes, abrupt stop retains slot and stale process lock recovered');
}
main().finally(()=>fs.rmSync(dir,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1;});
