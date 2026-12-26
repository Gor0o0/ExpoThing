const assert=require('node:assert/strict');
const {prismDescentPlate,prismBeat,drawStroke}=require(process.argv[2]+'/duel.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const idle={concentration:0,extent:.77,center:.24,rim:.48,face:1,rimHeight:.50,rimBoost:0};
assert.deepEqual(prismDescentPlate(.055),idle);
assert.deepEqual(prismDescentPlate(.4),idle);
const bright=prismDescentPlate(.20);
assert(bright.concentration>.99&&bright.extent>.94&&bright.center>.75&&bright.rim>.85&&bright.face<.64&&bright.rimHeight>1.29&&bright.rimBoost>.57);
assert(prismBeat(.17).fall>prismBeat(.30).fall&&prismDescentPlate(.30).concentration<bright.concentration);
for(let i=0;i<120;i++){
 const p=prismDescentPlate(i/100);assert(Object.values(p).every(v=>Number.isFinite(v)&&v>=0&&v<=1.30));
}
for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<120;i++){
 const age=i/100,m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:4,preparedAt:0,time:.55,x:3,z:8,y:height(3,8)+elevation,angle},age);
 const d=m.finish();assert(d.every(Number.isFinite)&&d.length<250000);if(age>=1.18)assert.equal(d.length,0);
}
console.log('PASS: descending prism fills into a broad luminous moving plate before contact, lifts no extra geometry, original expiry');
