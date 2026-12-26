const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {RegionArrival,REGION_DWELL,REGION_NOTICE_SECONDS,REGION_NOTICE_COOLDOWN}=require(path+'/region-arrival.js');
const {regionForPosition,worldDryGround}=require(path+'/world-regions.js');
const {height}=require(path+'/island.js');
const base={x:47,z:-22.75,travelZone:'mainland',air:false,routeEpoch:0,time:0},east={...base,x:52,z:-22.4};
assert(worldDryGround(base.travelZone,base.x,base.z)&&worldDryGround(east.travelZone,east.x,east.z));
assert.equal(regionForPosition(base.travelZone,base.x,base.z).id,'wind-island');assert.equal(regionForPosition(east.travelZone,east.x,east.z).id,'east-range');
const a=new RegionArrival(),observe=(p,time)=>a.observe({...p,time});
assert.equal(observe(base,0),null);assert.equal(observe(east,.1),null);assert.equal(observe(base,.4),null);
assert.equal(observe(east,.5),null);assert.equal(observe({...east,air:true},1.2),null);assert.equal(observe(east,1.3),null);
assert.equal(observe(east,1.3+REGION_DWELL-.01),null);
const entered=1.3+REGION_DWELL+.01;
assert.deepEqual(observe(east,entered),{id:'east-range',name:'Восточное нагорье'});
assert(observe(east,entered+REGION_NOTICE_SECONDS-.01));assert.equal(observe(east,entered+REGION_NOTICE_SECONDS+.01),null);
assert.equal(observe(base,entered+REGION_NOTICE_COOLDOWN+.1),null);
assert.equal(observe(base,entered+REGION_NOTICE_COOLDOWN+REGION_DWELL+.2).id,'wind-island');
assert.equal(observe({...east,routeEpoch:1},8),null);assert.equal(observe({...east,routeEpoch:1},9),null,'portal/recovery/respawn suppressed');
assert.equal(observe(base,0),null,'restart/time rewind suppressed');
assert.equal(observe({...base,x:NaN},1),null);assert.equal(observe(base,2),null);
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.riteEnabled=true;g.hero=hero;
 g.x=47;g.z=-22.75;g.y=height(g.x,g.z);g.supportY=g.y;g.yaw=0;g.air=false;
 const before=JSON.stringify(g),watch=new RegionArrival();assert.equal(watch.observe(g),null);assert.equal(JSON.stringify(g),before);
 g.stickX=1;let noticed=null;
 for(let i=0;i<Math.ceil(1.7/dt);i++){g.update(dt);const snap=JSON.stringify(g);noticed=watch.observe(g)??noticed;assert.equal(JSON.stringify(g),snap);}
 g.stickX=0;g.stickY=0;
 for(let i=0;i<Math.ceil(.9/dt);i++){g.update(dt);noticed=watch.observe(g)??noticed;}
 assert.equal(regionForPosition(g.travelZone,g.x,g.z).id,'east-range',[g.x,g.z,g.y,g.air]);
 assert.equal(noticed?.id,'east-range',[g.x,g.z,g.y,g.air,dt,hero]);assert.equal(g.partyBlocked,null);
}
console.log('PASS stable connected-region dwell, border/air jitter, expiry/revisit/reset/teleport, actual East Range walking both heroes four rates, no Game mutation');
