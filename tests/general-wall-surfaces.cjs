const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js'),{height,windRuin:w,cottagePlots,cottageBlocker,platforms,trees}=require(path+'/island.js'),{wallContact,wallApproachHint,WALL_DROP,WALL_DRAIN,WALL_SPEED}=require(path+'/wall-run.js');
const cases=[
 {id:'ruin-south',x:17.8,z:w.maxZ+.32,a:0,long:true},
 {id:'ruin-north',x:17.8,z:w.minZ-.32,a:Math.PI,long:true},
 {id:'ruin-east',x:w.maxX+.32,z:34.8,a:Math.PI/2},
 {id:'ruin-west',x:w.minX-.32,z:34.8,a:-Math.PI/2},
];
for(const [i,p] of cottagePlots.entries())for(const a of [0,.48,Math.PI/2,Math.PI,-Math.PI/2]){const cx=p.x,cz=p.z,R=cottageBlocker(p.r)+.32;cases.push({id:'cottage-'+i,x:cx+Math.sin(a)*R,z:cz+Math.cos(a)*R,a,long:true,cx,cz});}
let actual=0;const covered=new Set();
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1])for(const c of cases){
 const g=new Game();g.enemies=[];g.hero=hero;g.x=c.x;g.z=c.z;g.y=height(g.x,g.z);g.yaw=.75;
 const set=a=>{g.stickX=Math.sin(a+g.yaw);g.stickY=Math.cos(a+g.yaw)};
 const tick=n=>{for(let i=0;i<n;i++)g.update(dt)};
 // Sample real geometry/contact with ordinary jump from flush position.
 if(c.id.startsWith('ruin-'))assert(wallApproachHint(g.x,g.y,g.z),c.id);
 g.jump();set(c.a+Math.PI);
 if(!c.long){for(let i=0;i<Math.ceil(.2/dt)&&!g.wallJumpReady;i++)tick(1);assert(wallContact(g.x,g.y,g.z,c.id));set(c.a+Math.PI/2);}
 let started=false;
 for(let i=0;i<Math.ceil(.9/dt);i++){
  tick(1);
  if(g.wallRunning){started=true;break;}
 }
 actual++;covered.add(c.id);
 assert(started,c.id+' '+dt);
 const contact=wallContact(g.x,g.y,g.z,c.id);assert(contact,JSON.stringify({id:c.id,dt,a:c.a,gx:g.x,gz:g.z,gy:g.y,normal:g.wallNormalAngle}));
 assert(g.wallJumpReady&&!g.wallJumpUsed&&g.wallJumpAt<0&&g.vy===-WALL_DROP);
 assert(Math.abs(Math.atan2(Math.sin(g.wallNormalAngle-contact.normal),Math.cos(g.wallNormalAngle-contact.normal)))<1e-5);
 if(c.long){
   const initial={x:g.x,z:g.z,y:g.y,s:g.stamina};
   set(g.wallNormalAngle+g.wallDirection*Math.PI/2);tick(1);
   assert(g.wallRunning&&g.y<initial.y&&Math.abs(initial.s-g.stamina-WALL_DRAIN*dt)<1e-6);
   assert(Math.hypot(g.x-initial.x,g.z-initial.z)>WALL_SPEED*dt*.65);
   // curved surfaces rotate the run, but keep the collision margin.
   const next=wallContact(g.x,g.y,g.z,c.id);assert(next&&Math.abs(next.gap)<.075,c.id);
   g.stickX=g.stickY=0;const stamina=g.stamina;tick(1);assert(!g.wallRunning&&g.stamina===stamina);
   set(next.normal-g.wallDirection*Math.PI/2);tick(1);assert(g.wallRunning,JSON.stringify({id:c.id,dt,a:c.a,y:g.y,x:g.x,z:g.z,ground:height(g.x,g.z),base:height(c.cx,c.cz),contact:wallContact(g.x,g.y,g.z,c.id)}));
 }
 const before={x:g.x,z:g.z,a:g.wallNormalAngle};g.jump();
 assert(g.wallJumpUsed&&!g.wallRunning&&g.wallJumpAt===g.time);
 const at=g.wallJumpAt;g.jump();assert.equal(g.wallJumpAt,at);tick(1);
 const outward=(g.x-before.x)*Math.sin(before.a)+(g.z-before.z)*Math.cos(before.a);
 assert(outward>0.001,c.id+' wrong kick direction '+outward);assert(!g.wallRunning);
}
assert.equal(actual,cases.length*4*2);assert.equal(covered.size,12);console.log('actual jump entries',actual,'covered',Array.from(covered));
for(const [i,p] of platforms.entries()){
 const x=p.x+p.r+.30,z=p.z,y=p.y-.22;
 const c=wallContact(x,y,z,'lip-'+i);assert(c&&c.id==='lip-'+i);
 assert(!wallContact(x,p.y-.8,z,'lip-'+i),'tapered lower body not a wall');
 assert(!wallContact(x,p.y+.01,z,'lip-'+i),'top not a wall');
}
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 // Raised platform lip: explicit side input, falling avatar near real rim.
 // Fixture only; actual route remains exercised by wind-game and UI.
 const p=platforms[0],g=new Game();g.enemies=[];g.hero=hero;
 g.x=p.x+p.r+.3;g.z=p.z;g.y=p.y-.16;g.air=true;g.vy=-.4;
 g.stickY=-1;g.update(dt);assert(g.wallRunning&&g.wallJumpReady&&g.vy===-WALL_DROP);
 const x=g.x,z=g.z,a=g.wallNormalAngle;g.jump();g.update(dt);
 assert(g.wallJumpUsed&&(g.x-x)*Math.sin(a)+(g.z-z)*Math.cos(a)>0);
}
// Trees, low decorations, ground and corner gaps remain ineligible.
for(const [x,z,r] of trees.slice(0,2)){const xx=x+.35*r+.32,y=height(xx,z)+1;assert(!wallContact(xx,y,z),'isolated tree cannot become a running wall');}
assert(!wallContact(w.maxX+.32,w.baseY+2,w.maxZ+.32));
console.log('PASS generalized finite faces, curved cottage contacts, upper platform lip only; local outward kick, re-grip, no upward run and nonclimbable taper/corner.');
