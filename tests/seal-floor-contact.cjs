const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const {sealFloorContact,sealFloorSurface,sealFloorPulse}=require(process.argv[2]+'/effects.js');
assert.equal(sealFloorContact(.028),0);assert(sealFloorContact(.08)>.99);assert.equal(sealFloorContact(.215),0);
let peak=0,bright=0;
for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<70;i++){
 const age=i/100,e={id:882,kind:'skillburst',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
 const m=new Mesh();sealFloorSurface(m,e,age);const d=m.finish();assert(d.every(Number.isFinite));
 if(i<=2||i>=58||elevation)assert.equal(d.length,0);
 if(d.length)assert.equal(d.length,600*7);
 for(let j=0;j<d.length;j+=7){assert(Math.abs(d[j+1]-height(d[j],d[j+2])-.16)<.001);assert(d[j+6]>=0&&d[j+6]<=.385+1e-8);peak=Math.max(peak,d[j+6]);if(age>.07&&age<.10&&d[j+3]>.65&&d[j+4]>.75&&d[j+6]>.20)bright++;}
 assert(sealFloorPulse(age).power>=0&&sealFloorContact(age)>=0&&sealFloorContact(age)<=1);
}
assert(bright>100&&peak>.35);
console.log('PASS brief cyan-white square contact, existing transparent bound, original terrain and floor lifetime/600 references, elevated casts skipped');
