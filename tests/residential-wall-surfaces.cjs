const assert=require('node:assert/strict');
const d=process.argv[2],{Game}=require(d+'/play.js'),{height,hubInn,travelHamlet,hubInnPosts,wayfarerPosts}=require(d+'/island.js'),{wallContact,wallApproachHint,WALL_RADIUS,WALL_DRAIN,WALL_DROP}=require(d+'/wall-run.js');
const homes=[{...hubInn,id:'tea-house',zone:'mainland',base:height(hubInn.x-hubInn.rx,hubInn.z)+.09,h:3.68},...travelHamlet.map((p,i)=>({...p,id:'coastal-house-'+i,zone:'islet',base:Math.max(...[-1,1].flatMap(a=>[-1,1].map(b=>height(p.x+a*p.rx,p.z+b*p.rz))))+.035,h:p.height}))];
let count=0,minRun=Infinity;const names=new Set();
const faces=[['south',0],['north',Math.PI],['east',Math.PI/2],['west',-Math.PI/2]];
for(const p of homes)for(const [label,a] of faces){
 const id=p.id+'-'+label,x=p.x+Math.sin(a)*(p.rx+.82),z=p.z+Math.cos(a)*(p.rz+.82),y=height(x,z),wx=p.x+Math.sin(a)*(p.rx+WALL_RADIUS),wz=p.z+Math.cos(a)*(p.rz+WALL_RADIUS);
 assert(wallApproachHint(x,y,z),id);assert(wallContact(wx,p.base+.75,wz,id));
 assert(!wallContact(wx,p.base+p.h,wz,id),'roof ineligible');assert(!wallContact(wx,p.base-.01,wz,id),'foundation ineligible');
 const cornerX=wx+Math.cos(a)*(a===0||a===Math.PI?p.rx:0),cornerZ=wz-Math.sin(a)*(a===Math.PI/2||a===-Math.PI/2?p.rz:0);
 assert(!wallContact(cornerX,p.base+.75,cornerZ,id),'actual corner excluded');
 assert(!wallContact(wx+Math.sin(a)*.5,p.base+.75,wz+Math.cos(a)*.5,id),'no invisible extended face');
 for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1])for(const control of ['auto','directional']){
  const g=new Game();g.riteEnabled=true;g.hero=hero;g.enemies=[];g.travelZone=p.zone;g.x=x;g.z=z;g.y=y;g.supportY=y;g.yaw=.75;g.setWallRunControl(control);
  const steer=angle=>{g.stickX=Math.sin(angle+g.yaw);g.stickY=Math.cos(angle+g.yaw);};
  g.jump();steer(a+Math.PI);
  if(control==='directional'){
   for(let n=0;n<Math.ceil(.55/dt)&&!(g.wallJumpReady&&g.vy<=1);n++)g.update(dt);
   assert(g.wallJumpReady&&!g.wallRunning,[id,dt,hero,'directional must reach wall']);steer(a+Math.PI/2);
  }
  for(let n=0;n<Math.ceil(.9/dt)&&!g.wallRunning;n++)g.update(dt);
  const c=wallContact(g.x,g.y,g.z,id);assert(g.wallRunning&&c&&g.wallJumpReady&&!g.wallJumpUsed,[id,dt,hero,control,g.x,g.y,g.z]);assert.equal(g.vy,-WALL_DROP);
  assert(Math.abs(Math.atan2(Math.sin(g.wallNormalAngle-a),Math.cos(g.wallNormalAngle-a)))<1e-8);
  let begin={x:g.x,z:g.z,y:g.y,s:g.stamina};const steps=Math.max(2,Math.floor(.20/dt));steer(a+g.wallDirection*Math.PI/2);
  for(let n=0;n<steps;n++)g.update(dt);
  assert(g.wallRunning&&wallContact(g.x,g.y,g.z,id),[id,dt,hero,control,'continues']);assert(g.y<begin.y);
  assert(Math.abs(begin.s-g.stamina-WALL_DRAIN*steps*dt)<1e-6);
  const travel=Math.hypot(g.x-begin.x,g.z-begin.z);assert(travel>.65,[id,dt,hero,control,travel]);minRun=Math.min(minRun,travel);
  const previous=g.wallDirection;g.stickX=g.stickY=0;g.update(dt);assert(!g.wallRunning);
  steer(a-previous*Math.PI/2);g.update(dt);assert(g.wallRunning&&g.wallDirection===-previous,[id,dt,hero,control,'reverse']);
  const before={x:g.x,z:g.z};g.jump();const at=g.wallJumpAt;assert(g.wallJumpUsed&&!g.wallRunning&&g.vy>9);g.jump();assert.equal(g.wallJumpAt,at);g.stickX=g.stickY=0;g.update(dt);
  const out=(g.x-before.x)*Math.sin(a)+(g.z-before.z)*Math.cos(a);assert(out>0.001,[id,dt,hero,control,'outward kick',out]);assert(!g.wallRunning);
  count++;names.add(id);
 }
}
for(const [x,z,r] of [...hubInnPosts,...wayfarerPosts])assert(!wallContact(x+r+.32,height(x,z)+1,z),'porch and shelter posts not eligible');
assert.equal(names.size,12);assert.equal(count,192);
console.log('PASS 192 actual residential wall entries, 12 flat faces, both heroes/both control modes/four update rates; finite corners, horizontal drop, stamina drain, reverse, one outward kick; minimum continuous run',minRun.toFixed(3));
