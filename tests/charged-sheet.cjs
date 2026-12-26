const assert=require('node:assert/strict');
const {chargedWake}=require(process.argv[2]+'/effects.js');
const {height}=require(process.argv[2]+'/island.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
for(const angle of [0,.7,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:218,kind:'heavystrike',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
  for(const [age,minRadius] of [[.18,4.05],[.24,4.65],[.30,5.2],[.42,5.65]]){
    const m=new Mesh();chargedWake(m,e,age);const d=m.finish();
    let max=0,crest=0;assert.equal(d.length/7,4560);assert(d.every(Number.isFinite));
    for(let i=0;i<d.length;i+=7){const x=d[i],y=d[i+1],z=d[i+2],floor=elevation?e.y:height(x,z);assert(y>=floor-.12);max=Math.max(max,Math.hypot(x-e.x,z-e.z));crest=Math.max(crest,y-floor);}
    assert(max>=minRadius&&max<7,`radius ${max}`);assert(crest>2.3&&crest<3.65,`crest ${crest}`);
  }
  const m=new Mesh();chargedWake(m,e,.72);assert.equal(m.finish().length,0);
}
console.log('PASS: broader charged sheet spans the strike, retains raised rim, fixed geometry budget and expiry across elevations');
