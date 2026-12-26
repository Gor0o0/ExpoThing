const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {drawRite}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const build=(type,beat,age,len=8,rise=0)=>{const a=Math.PI/2,e={id:5,x:14+len,y:3+rise,z:28,angle:a,rite:{type,strength:1,beat,caster:[14,3,28]}};const m=new Mesh();drawRite(m,e,age);return m.finish()};
let peak=0;
for(const len of [.75,6.5,8,10])for(const rise of [-1,0,1.5])for(let i=0;i<=85;i++){
 const geom=build('beam',2,i/100,len,rise);assert(geom.every(Number.isFinite));peak=Math.max(peak,geom.length/7);if(i===85)assert.equal(geom.length,0);
 for(let j=0;j<geom.length;j+=7)assert(geom[j]>=13.1&&geom[j]<=14+len+.81&&Math.abs(geom[j+2]-28)<1.9);
}
assert(peak<1998,peak);
for(const rate of [20,30,60,120]){const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;const target={x:22,z:28,homeX:22,homeZ:28,hp:8,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];for(let k=0;k<3;k++){g.attack();const f=g.fxEvents.findLast(x=>x.rite?.type==='beam');assert.equal(f.rite.beat,k);assert.equal(f.x,22);assert.equal(f.z,28);assert.equal(target.hp,7-k);for(let i=0;i<Math.ceil(.36*rate);i++)g.update(1/rate);assert.equal(target.hp,7-k);}}
console.log('PASS third normal pressure crescent finite, bounded, lower peak, original medium-range target and exact three-attack damage at four simulation rates');
