const assert=require('node:assert/strict');
const {RouteTrail,routeTrailPath,TRAIL_MAX_POINTS}=require(process.argv[2]+'/route-trail.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height,hubTravelGate,isletTravelGate}=require(process.argv[2]+'/island.js');
const p=(x,z=0,routeEpoch=0,travelZone='mainland')=>({x,z,routeEpoch,travelZone});
const t=new RouteTrail();
assert.deepEqual(t.snapshot(),{recording:false,visible:true,points:[]});
t.sample(p(0));assert.equal(t.snapshot().points.length,0);
t.toggleRecording(p(0));t.sample(p(.8));t.sample(p(1.7));assert.equal(t.snapshot().points.length,2);
assert.match(routeTrailPath(t.snapshot().points),/^M.* L/);
t.toggleVisibility();assert(!t.snapshot().visible&&t.snapshot().recording);t.sample(p(3.4));
assert.equal(t.snapshot().points.length,3);t.toggleRecording(p(3.6));const stopped=t.snapshot();
t.sample(p(5));assert.deepEqual(t.snapshot(),stopped);
t.toggleRecording(p(5));assert(t.snapshot().visible);
assert.equal((routeTrailPath(t.snapshot().points).match(/M/g)||[]).length,2);
t.sample(p(5,0,1));t.sample(p(5,0,1,'islet'));t.sample(p(10,0,1,'islet'));
t.sample(p(NaN));t.sample(p(10.1,0,1,'islet'));
assert.equal((routeTrailPath(t.snapshot().points).match(/M/g)||[]).length,6);
assert.equal(stopped.points.length,4,'published snapshot remains immutable across samples');
t.clear();assert.deepEqual(t.snapshot(),{recording:false,visible:true,points:[]});
t.toggleRecording(p(0));for(let i=0;i<600;i++)t.sample(p(i%2?2:0));
assert.equal(t.snapshot().points.length,TRAIL_MAX_POINTS);
assert(routeTrailPath(t.snapshot().points).startsWith('M'));
for(const hz of [20,30,60,120])for(const hero of [0,1]){
 const g=new Game(),other=new Game(),tr=new RouteTrail();g.hero=other.hero=hero;
 tr.toggleRecording(g);
 for(let i=0;i<2*hz;i++){
  for(const a of [g,other]){a.stickX=1;a.update(1/hz);}
  tr.sample(g);
 }
 assert.deepEqual(g,other,'recording observes, never mutates simulation');
 assert(tr.snapshot().points.length>=2);
 const relocate=fn=>{let segment=tr.snapshot().points.at(-1).segment,epoch=g.routeEpoch;fn();tr.sample(g);assert.equal(g.routeEpoch,epoch+1);assert(tr.snapshot().points.at(-1).segment>segment);};
 g.stickX=g.stickY=0;g.x=0;g.z=20;g.y=height(0,20);g.supportY=g.y;g.air=false;g.paused=true;g.partyPauseBlock=null;g.clear();
 tr.sample(g);relocate(()=>assert(g.returnToVillage()));
 g.paused=false;g.mainComplete=true;g.x=hubTravelGate.x;g.z=hubTravelGate.z;g.y=height(g.x,g.z);g.supportY=g.y;
 tr.sample(g);relocate(()=>assert(g.travel()));assert.equal(g.travelZone,'islet');
 g.time+=2;g.x=isletTravelGate.x;g.z=isletTravelGate.z;g.y=height(g.x,g.z);g.supportY=g.y;
 tr.sample(g);relocate(()=>assert(g.travel()));assert.equal(g.travelZone,'mainland');
 g.x=0;g.z=85;g.y=0;g.supportY=0;g.air=false;
 relocate(()=>g.update(1/hz));assert.equal(g.shoreRecoveryCount,1);
 relocate(()=>g.respawn());
}
console.log('PASS route trail opt-in, sample spacing/cap, pause and visibility, discontinuous relocations, snapshots, ledger/simulation noninterference; Game return, gates, shore and respawn for two heroes/four rates');
