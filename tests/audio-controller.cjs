const assert=require('node:assert/strict');
const {UltimateAudio}=require(process.argv[2]+'/ultimate-audio.js');
const {ULT_DURATION}=require(process.argv[2]+'/animation.js');
const tick=async()=>{await Promise.resolve();await Promise.resolve();};
async function run(){
  const p={isLoaded:true,currentTime:0,playing:false,volume:0,plays:0,pauses:0,seeks:[],
    play(){this.playing=true;this.plays++;},pause(){this.playing=false;this.pauses++;},
    seekTo(t){this.seeks.push(t);this.currentTime=t;return Promise.resolve();}};
  const c=new UltimateAudio();
  c.update(p,ULT_DURATION,false,1);await tick();assert.equal(p.plays,1);
  assert.equal(p.volume,.72);assert.equal(p.currentTime,0);
  c.update(p,ULT_DURATION-.12,false,1);await tick();assert.equal(p.plays,1);
  c.update(p,ULT_DURATION-.40,false,.5);await tick();assert.equal(p.volume,.36);assert(Math.abs(p.currentTime-.4)<1e-6);
  c.update(p,ULT_DURATION-.42,true,.5);assert(!p.playing);
  c.update(p,ULT_DURATION-.42,false,.5);await tick();assert.equal(p.plays,2);
  assert(Math.abs(p.currentTime-.42)<1e-6);
  c.update(p,ULT_DURATION-.5,false,0);assert(!p.playing);
  c.update(p,0,false,1);assert(!p.playing);
  c.update(p,ULT_DURATION,false,1);await tick();assert.equal(p.plays,3);
  c.stop(p);
  let resolve;
  p.seekTo=(t)=>{p.currentTime=t;return new Promise(r=>resolve=r);};
  c.update(p,ULT_DURATION,false,1);
  c.update(p,ULT_DURATION,true,1);resolve();await tick();
  assert.equal(p.plays,3);assert(!p.playing);
  p.isLoaded=false;c.update(p,ULT_DURATION-1,false,1);assert(!p.playing);
  console.log('PASS: start, drift correction, pause/resume, level, end, reset, stale seek and unloaded source');
}
run().catch(e=>{console.error(e);process.exit(1);});
