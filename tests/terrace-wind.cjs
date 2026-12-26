const assert=require('node:assert/strict'),path=process.argv[2];
const A=require(path+'/island.js'),T=require(path+'/travel.js'),R=require(path+'/terrace-wind.js'),M=require(path+'/exploration-map.js'),W=require(path+'/waypoint.js'),O=require(path+'/exploration-overview.js'),{Game}=require(path+'/play.js');
const {TERRACE_CURRENTS:C,TERRACE_WIND_ROUTES:P}=R;
const trails=[A.eastRangeTrail,A.eastRangeLoop,A.northTerraceTrail,A.northTerraceLoop];
function trailDist(x,z){let d=Infinity;for(const trail of trails)for(let i=1;i<trail.length;i++){
 const [a,b]=trail[i-1],[c,e]=trail[i],u=c-a,v=e-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
 d=Math.min(d,Math.hypot(x-a-u*t,z-b-v*t));}return d;}
for(const [i,p] of P.entries()){
 const c=C[i],ground=A.height(p.x,p.z),dest=p.landing;
 assert(c.top===ground+p.gain&&c.base<ground);
 assert(trailDist(p.x,p.z)>p.r+.40,'walking route cannot enter accidentally');
 assert(A.obstacles.every(([x,z,r])=>Math.hypot(p.x-x,p.z-z)>p.r+r+.32),'vent clear of physical obstacles');
 assert(A.height(dest.x,dest.z)>2.5&&T.travelDryGround('mainland',dest.x,dest.z));
 assert(C.every(q=>Math.hypot(dest.x-q.x,dest.z-q.z)>q.r+.60),'actual landing outside both vents and recovery exclusions');
 for(let k=0;k<32;k++){
  const a=k*Math.PI/16,x=p.x+p.r*Math.sin(a),z=p.z+p.r*Math.cos(a);
  assert(A.height(x,z)>1&&c.base<A.height(x,z)&&T.travelBounds('mainland',x,z));
 }
 for(let k=0;k<=100;k++){
  const t=k/100,x=p.x+(dest.x-p.x)*t,z=p.z+(dest.z-p.z)*t;
  assert(T.travelBounds('mainland',x,z),'unobstructed continuous air route');
 }
 const mesh=R.terraceWindMarkerMesh(i).finish();
 assert(mesh.length%21===0&&mesh.length/7<180&&mesh.every(Number.isFinite));
 for(let k=0;k<mesh.length;k+=7)assert(Math.abs(mesh[k+1]-(A.height(p.x+mesh[k],p.z+mesh[k+2])-ground+.065))<1e-5);
 assert.equal(R.terraceWindNearby(p.x,ground,p.z),i);
}
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1,12),...A.eastRangeTrail.slice(0,10),[61.1,-23.6]];
function walk(g,x,z,hz){
 g.run=true;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);assert(!g.inCurrent,'normal walking path entered vent');}
 assert.fail('blocked walk '+[g.x,g.z,x,z,g.hp,g.air]);
}
function enter(g,p,hz){
 assert(!g.air&&!g.inCurrent);
 for(let i=0;i<4*hz;i++){
  const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);
  if(d<.16){g.stickX=g.stickY=0;break;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);
 }
 g.stickX=g.stickY=0;assert(g.inCurrent&&g.air&&Math.hypot(g.x-p.x,g.z-p.z)<.2,'deliberate vent entry from existing terrain');
}
function fly(g,p,c,hz){
 const x=g.x,z=g.z,initial=g.stamina;
 for(let i=0;i<4*hz&&g.y<c.top;i++)g.update(1/hz);
 assert(g.y>=c.top&&g.stamina===initial&&Math.hypot(g.x-x,g.z-z)<1e-6,'wind rises vertically without consuming stamina or steering');
 let minStamina=initial,glideFrames=0,maxY=g.y,steered=false;
 g.jump();g.jumpHeld=true;
 for(let i=0;i<9*hz;i++){
  const dx=p.landing.x-g.x,dz=p.landing.z-g.z,d=Math.hypot(dx,dz);
  if(d<.40){g.stickX=g.stickY=0;g.jumpHeld=false;if(!g.air)break;}
  else{g.stickX=dx/d;g.stickY=dz/d;steered=true;}
  g.update(1/hz);maxY=Math.max(maxY,g.y);minStamina=Math.min(minStamina,g.stamina);if(g.gliding)glideFrames++;
  assert(g.hp>0&&!g.shoreRecoveryCount);
 }
 assert(steered&&glideFrames>hz&&minStamina<initial-12&&minStamina>0,'real held glider consumes shared stamina');
 assert(!g.air&&!g.gliding&&!g.inCurrent&&Math.hypot(g.x-p.landing.x,g.z-p.landing.z)<.42,'landed at optional suggested spot');
 assert(maxY<c.top+2.2,'bounded column rises no higher than ordinary launch');
 return minStamina;
}
let min=100;
for(const hero of [0,1])for(const hz of [20,30,60,120]){
 const g=new Game();g.hero=hero;
 for(const p of road)walk(g,...p,hz);
 const coins=g.coins,crystals=g.collected,main=g.mainComplete,lights=g.eastLanterns.lit;
 enter(g,P[0],hz);min=Math.min(min,fly(g,P[0],C[0],hz));
 // Recharge shared stamina naturally, not by refilling it in tests.
 for(let i=0;i<hz*4;i++)g.update(1/hz);
 assert.equal(g.stamina,100);
 // Same familiar walking trail remains available after landing.
 walk(g,61.4,-43.1,hz);walk(g,61.0,-43.5,hz);
 enter(g,P[1],hz);min=Math.min(min,fly(g,P[1],C[1],hz));
 assert(g.hp>0&&g.travelZone==='mainland'&&!g.travelCount&&!g.shoreRecoveryCount);
 assert.equal(g.coins,coins);assert.equal(g.collected,crystals);assert.equal(g.mainComplete,main);assert.equal(g.eastLanterns.lit,lights);
}
// No autopilot or unlimited climb: idle inside the current, then simply
// move away without deploying the sail. Original shore recovery remains.
for(const [i,p] of P.entries()){
 const g=new Game();g.enemies=[];g.x=p.x;g.z=p.z;g.y=A.height(p.x,p.z);let max=g.y;
 for(let n=0;n<12*60;n++){g.update(1/60);max=Math.max(max,g.y);}
 assert(max<C[i].top+2.2&&g.stamina===100&&Math.hypot(g.x-p.x,g.z-p.z)<1e-6);
 const x=p.landing.x-g.x,z=p.landing.z-g.z,d=Math.hypot(x,z);
 g.stickX=x/d;g.stickY=z/d;for(let n=0;n<25;n++)g.update(1/60);
 g.stickX=g.stickY=0;for(let n=0;n<180;n++)g.update(1/60);
 assert(!g.air&&!g.gliding&&!g.shoreRecoveryCount,'ordinary departure is optional and safe');
}
const g=new Game();
const view={...g,mainComplete:g.mainComplete,enemyMarkers:[]};
const markers=M.explorationMarkers(view,M.defaultMapFilters()).filter(m=>m.kind==='terrace-wind');
assert.equal(markers.length,2);
assert(markers.every(m=>W.waypointEligible(m)&&O.markerZone(m)==='mainland'));
assert.equal(W.waypointLabel(markers[0]),P[0].name);assert.equal(W.waypointLabel(markers[1]),P[1].name);
assert(!O.knownActivities(view,'mainland').some(a=>a.id.includes('terrace-wind')),'free route not a mandatory or counted activity');
console.log('PASS deliberate paired terrace vents from actual spawn, both heroes four rates, 16 flights, min stamina '+min.toFixed(1)+'%, dry landing and optional ordinary exit, bounded rise, no progression/reward and no forced autopilot.');
