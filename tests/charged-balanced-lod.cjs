const assert=require('node:assert/strict');
const {WindGeometry}=require(process.argv[2]+'/effects.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
let totals=[0,0],peaks=[0,0],changed=0;
for(const angle of [0,.83,Math.PI,4.7])for(const elevated of [0,5]){
 const g=new Game();g.enemies=[];g.x=12;g.z=-28;g.y=height(g.x,g.z);g.supportY=g.y;g.face=angle;g.heavyAttack();
 const a=new WindGeometry(),b=new WindGeometry(),c=new WindGeometry();
 for(let i=0;i<120;i++){
  g.update(1/60);
  const events=g.fxEvents.map(e=>({...e,y:e.y+elevated}));
  const q=[a.build(g.time,events),b.build(g.time,events,1,undefined,undefined,undefined,undefined,undefined,undefined,false),c.build(g.time,events,1,undefined,undefined,undefined,undefined,undefined,undefined,true)];
  assert.deepEqual(q[0],q[1]);assert.deepEqual(a.solidData(),b.solidData());assert.deepEqual(a.solidData(),c.solidData());assert(q[2].length<=q[1].length);assert(q[2].every(Number.isFinite));
  if(q[2].length<q[1].length)changed++;
  for(let j=0;j<2;j++){const v=q[j+1].length/7;peaks[j]=Math.max(peaks[j],v);totals[j]+=v;}
 }
 const e={id:73,kind:'counterstrike',time:0,x:3,z:8,y:height(3,8)+elevated,angle,combo:0};
 for(let i=0;i<65;i++)assert.deepEqual(a.build(i/60,[e]),c.build(i/60,[e],1,undefined,undefined,undefined,undefined,undefined,undefined,true));
}
console.log('charged peak/total/changed',peaks,totals,changed);
assert(changed>100&&peaks[1]<peaks[0]*.85&&totals[1]<totals[0]*.85);
console.log('PASS default/high identical, balanced charged tessellation decreases, counter exact; 8 headings/elevations 120 frames each');
