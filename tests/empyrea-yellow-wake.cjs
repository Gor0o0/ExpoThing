const assert=require('node:assert/strict');
const base=process.argv[2],old=process.argv[3],{riteYellowWakeCue,drawRite}=require(base+'/empyrea.js'),{Mesh}=require(base+'/mesh.js'),{Game}=require(base+'/play.js'),{height}=require(base+'/island.js');
const other=old&&require(old+'/empyrea.js'),OldMesh=old&&require(old+'/mesh.js').Mesh;
assert.equal(riteYellowWakeCue(0).alpha,0);assert.equal(riteYellowWakeCue(.72).alpha,0);assert(riteYellowWakeCue(.25).alpha>.8);
let last=0;for(let i=0;i<100;i++){const q=riteYellowWakeCue(i/100);assert(q.start<=q.end&&q.end>=last&&q.end<=1&&q.start>=0);last=q.end;}
let totalOld=0,totalNew=0,peakOld=0,peakNew=0,changed=0,unchangedSuffix=0;
for(const targetAngle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const travelAngle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const len of [6.5,8,10])for(const rise of [-1,0,1.4])for(let i=0;i<=85;i++){
 const t=i/100,e={id:5,x:14+Math.sin(targetAngle)*len,y:3+rise,z:28+Math.cos(targetAngle)*len,angle:targetAngle,rite:{type:'yellow',strength:1,caster:[14,3,28],travelAngle}};
 const m=new Mesh();drawRite(m,e,t);const data=m.finish();assert(data.every(Number.isFinite));peakNew=Math.max(peakNew,data.length/7);totalNew+=data.length/7;
 if(other){const b=new OldMesh();other.drawRite(b,e,t);const oldData=b.finish();peakOld=Math.max(peakOld,oldData.length/7);totalOld+=oldData.length/7;assert(data.length<=oldData.length,`${t} ${data.length} ${oldData.length}`);let k=0;while(k<data.length&&k<oldData.length&&data[data.length-1-k]===oldData[oldData.length-1-k])k++;k-=k%7;unchangedSuffix+=k/7;
  if(k<data.length||k<oldData.length){changed++;assert(riteYellowWakeCue(t).alpha>.003);for(let j=0;j<data.length-k;j+=7){const dx=data[j]-14,dz=data[j+2]-28,f=dx*Math.sin(travelAngle)+dz*Math.cos(travelAngle),side=dx*Math.cos(travelAngle)-dz*Math.sin(travelAngle);assert(f>=-.75&&f<=2.65&&Math.abs(side)<2.75,`${t} ${f}/${side}`);}}
  if(t>=.72)assert.equal(k,data.length);
 }
 if(i===85)assert.equal(data.length,0);
}
if(other){assert(changed>0&&totalNew<totalOld&&peakNew<peakOld);console.log('old/new peak',peakOld,peakNew,'aggregate refs',totalOld,totalNew,'identical downstream refs',unchangedSuffix,'changed wake samples',changed);}
const make=C=>{const g=new C();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.supportY=g.y;g.yaw=0;g.stickX=-1;g.enemies=[{x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];return g;};
for(const rate of [20,30,60,120]){const a=make(Game),b=old?make(require(old+'/play.js').Game):null,all=b?[a,b]:[a];for(const g of all){assert(g.riteSkill(1));assert.equal(g.enemies[0].hp,18);const f=g.fxEvents.find(e=>e.rite?.type==='yellow');assert(f.x===22&&f.z===28);g.stickX=0;for(let i=0;i<Math.ceil(.9*rate);i++)g.update(1/rate);assert.equal(g.enemies[0].hp,18);assert(Math.abs(g.x-11.5)<.001);assert(Math.abs(g.z-28)<.001);}if(b)assert.equal(JSON.stringify(a),JSON.stringify(b));}
console.log('PASS broad Yellow wing wakes bounded to committed travel, no added refs, unchanged downstream remote delivery/crown after wake, exact opposing 2.5m travel and fixed 8m damage at four rates');
