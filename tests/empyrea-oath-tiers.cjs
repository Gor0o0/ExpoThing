const assert=require('node:assert/strict');
const base=process.argv[2],{Game}=require(base+'/play.js'),{height}=require(base+'/island.js');
const {Mesh}=require(base+'/mesh.js'),{drawRite,riteSkyBeat}=require(base+'/empyrea.js');
const foe=(x,z)=>({x,z,homeX:x,homeZ:z,hp:30,stun:30,windup:0,cooldown:20,flash:-5,face:0});
function start(range){
 const g=new Game();g.hero=1;g.riteEnabled=true;g.x=10;g.z=-32;g.face=Math.PI/2;g.y=g.supportY=height(g.x,g.z);
 g.enemies=range?[foe(10+range,-32)]:[];g.charge=3;g.ultimate();return g;
}
const tick=(g,s,fps)=>{for(let i=0;i<Math.ceil(s*fps);i++)g.update(1/fps);};
for(const fps of [20,30,60,120])for(const n of [1,2,3])for(const range of [8,0]){
 const g=start(range);const x=range?18:16.5;
 assert.equal(g.rite.origin[0],x);g.ultimate();assert.equal(g.rite.until,8);
 assert(g.riteSkill(0));tick(g,.21,fps);
 for(let i=1;i<n;i++){tick(g,.31,fps);assert(g.riteSkill(i));}
 const gate=g.rite.next;
 if(n<3){g.ultimate();g.ultimate();assert.equal(g.rite.until,gate);assert(!g.riteSkill(2));}
 tick(g,.14,fps);assert.equal(g.rite.phase,'domain');
 tick(g,.21,fps);assert.equal(g.rite.phase,'finish');
 const o=g.fxEvents.filter(e=>e.rite?.type==='oath');
 assert.equal(o.length,1);assert.equal(o[0].rite.strength,n);assert.equal(o[0].x,x);assert.equal(o[0].z,-32);
 if(range)assert.equal(g.enemies[0].hp,30-n-(3+n));
 tick(g,2.45,fps);assert.equal(g.rite.phase,'idle');
 assert(!g.fxEvents.some(e=>e.rite?.type==='domain'));
 const end=g.time-o[0].time;
 assert(end>2.3);assert.equal(riteSkyBeat('oath',end).strength,0);
 const retired=new Mesh();drawRite(retired,o[0],end);assert.equal(retired.finish().length,0);
}
for(const n of [0,1,2]){
 const g=start(8);tick(g,.2,60);
 for(let i=0;i<n;i++){g.riteSkill(i);tick(g,.31,60);}
 tick(g,8.06-g.time,60);assert.equal(g.fxEvents.find(e=>e.rite?.type==='oath').rite.strength,n);
}
const h=start(8);h.riteSkill(0);tick(h,.44,60);assert(h.riteSkill(1));h.ultimate();tick(h,.1,60);
assert.deepEqual(h.rite.picks,[0,1]);assert.equal(h.rite.until,8);
assert.equal(riteSkyBeat('oath',2.3).strength,0);
let prev=0;
for(const n of [1,2,3]){
 const r=7+1.9*n,g=start(8);
 // Test a clear ray that crosses the exact gameplay boundary.
 let found=false;
 for(let i=0;i<72&&!found;i++){
  const at=d=>foe(18+d*Math.cos(i*Math.PI/36),-32+d*Math.sin(i*Math.PI/36));
  const a=at(r-.01),b=at(r+.01);g.enemies=[a,b];g.riteDamage({type:'oath',strength:n},g.rite.origin,0);
  if(a.hp===30)continue;
  assert.equal(a.hp,30-3-n);assert.equal(b.hp,30);found=true;
 }
 assert(found);
 const m=new Mesh();drawRite(m,{id:3,x:0,y:0,z:0,angle:0,rite:{type:'oath',strength:n}},.46);
 const v=m.finish();let radius=0;
 for(let i=0;i<v.length;i+=7)radius=Math.max(radius,Math.hypot(v[i],v[i+2]));
 assert(radius>prev+1&&Math.abs(radius-r)<.3,radius);prev=radius;
 console.log('PASS picks',n,'damage',3+n,'radius',r,'visual outer edge',radius);
}
console.log('PASS manual tiers, 3 automatic, prior timeout, queued input, fixed target and fallback, world restore');
