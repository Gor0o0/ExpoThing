const assert=require('node:assert/strict');
const {riteOathCorona,drawRite}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
assert.equal(riteOathCorona(0).alpha,0);assert(riteOathCorona(.5).alpha>.99);assert.equal(riteOathCorona(2.3).alpha,0);
for(const n of [0,1,2,3]){
 const e={id:1,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'oath',strength:n}},r=7+n*1.9;
 let peak=0;for(let i=0;i<=230;i++){
  const age=i/100,m=new Mesh();drawRite(m,e,age);const a=m.finish();assert(a.every(Number.isFinite));peak=Math.max(peak,a.length/7);
  assert.equal(a.length%21,0);if(i===230)assert.equal(a.length,0);
  if(i===65){let dark=0,bright=0;
   for(let j=0;j<a.length;j+=7){const h=a[j+1]-e.y,s=Math.hypot(a[j]-e.x,a[j+2]-e.z);assert(s<r+1.5);
    if(h>5.5&&s<r*.22&&a[j+3]<.26&&a[j+4]<.25&&a[j+5]<.26&&a[j+6]>.5)dark++;
    if(h>6&&s>r*.17&&s<r*.27&&a[j+3]>.95&&a[j+4]>.8&&a[j+5]>.7&&a[j+6]>.4)bright++;
   }assert(dark>=120,'filled dark eclipse center');assert(bright>=120,'bright inner corona');
  }
 }
 assert(peak<11100,peak);
}
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.charge=3;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.ultimate();tick(.21);g.riteSkill(0);tick(.35);g.riteSkill(1);tick(.35);g.riteSkill(2);tick(.35);
 assert.equal(target.hp,11);const o=g.fxEvents.find(x=>x.rite?.type==='oath');assert(o&&o.x===22&&o.z===28);assert.equal(g.charge,0);
 tick(2.4);const m=new Mesh();drawRite(m,o,g.time-o.time);assert.equal(m.finish().length,0);assert.equal(g.rite.phase,'idle');assert.equal(target.hp,11);
}
console.log('PASS Oath shaded center, luminous annular perimeter, existing budget, remote three-pick resolution and exact visual expiry at four rates');
