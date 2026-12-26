const {Buffer}=require('node:buffer');
const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {drawRite,riteBeamCue}=require(process.argv[2]+'/empyrea.js');
const {height}=require(process.argv[2]+'/island.js');
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(g.x,g.z);g.face=0;g.yaw=0;
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 const variants=()=>g.fxEvents.filter(e=>e.rite?.type==='beam').map(e=>e.rite.beat);
 for(let i=0;i<4;i++){g.attack();g.attack();tick(.30);}
 assert.deepEqual(variants(),[0,1,2,0]);assert.equal(g.rite.gauge,4);assert.equal(g.charge,3);
 tick(.85);g.attack();tick(.30);assert.equal(variants().at(-1),0);
 assert(g.riteSkill(0));tick(.30);g.attack();assert.equal(variants().at(-1),0);tick(.30);
 g.dash();tick(.40);g.attack();assert.equal(variants().at(-1),0);tick(.30);
 assert(g.switchHero());assert(g.switchHero());g.attack();assert.equal(variants().at(-1),0);
}
const e={id:1,x:0,y:1,z:0,angle:.2,rite:{type:'beam',strength:1,beat:0}};
const hashes=[];
for(const i of [0,1,2]){
 e.rite.beat=i;let peak=0;
 for(let f=0;f<=100;f++){const m=new Mesh();drawRite(m,e,f/100);const a=m.finish();assert(a.every(Number.isFinite));peak=Math.max(peak,a.length/7);const cue=riteBeamCue(f/100,i);assert(cue.weight>=0&&cue.weight<=1);if(f===25)hashes.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'))}
 assert(peak>0&&peak<5000);
}
assert.equal(new Set(hashes).size,3);
console.log('PASS three distinct world-space normal beam styles, exact input/gauge count and reset at four rates, finite geometry and pose');
