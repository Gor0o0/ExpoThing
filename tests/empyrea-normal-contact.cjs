const {Buffer}=require('node:buffer');
const assert=require('node:assert/strict');
const base=process.argv[2],old=process.argv[3],{riteNormalContactCue,riteNormalContactShape,drawRite}=require(base+'/empyrea.js'),{Mesh}=require(base+'/mesh.js'),{Game}=require(base+'/play.js'),{height}=require(base+'/island.js');
const other=old&&require(old+'/empyrea.js'),OldMesh=old&&require(old+'/mesh.js').Mesh;
const start=[.19,.26,.27];
for(const beat of [0,1,2]){
 assert.equal(riteNormalContactShape(start[beat]-.01,beat).alpha,0);assert.equal(riteNormalContactShape(start[beat]+.20,beat).alpha,0);
 const q=riteNormalContactShape(start[beat]+.08,beat);assert(q.alpha>.8&&q.spread>.6);assert.equal(q.alpha,riteNormalContactCue(start[beat]+.08,beat));
 let peak=0,oldPeak=0,changed=0,savedRefs=0;
 for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const len of [.75,6.5,8,10])for(const rise of [-1,0,1.5])for(let i=0;i<=85;i++){
  const age=i/100,e={id:1,x:14+Math.sin(angle)*len,y:3+rise,z:28+Math.cos(angle)*len,angle,rite:{type:'beam',strength:1,beat,caster:[14,3,28]}};
  const m=new Mesh();drawRite(m,e,age);const d=m.finish();assert(d.every(Number.isFinite));peak=Math.max(peak,d.length/7);
  for(let j=0;j<d.length;j+=7){const dx=d[j]-14,dz=d[j+2]-28,f=dx*Math.sin(angle)+dz*Math.cos(angle),side=dx*Math.cos(angle)-dz*Math.sin(angle);assert(f>=-.9&&f<=len+.9&&Math.abs(side)<1.9);}
  if(other){const b=new OldMesh();other.drawRite(b,e,age);const oldD=b.finish();oldPeak=Math.max(oldPeak,oldD.length/7);assert(d.length<=oldD.length,`${beat} ${age}`);savedRefs+=(oldD.length-d.length)/7;if(!Buffer.from(d.buffer,d.byteOffset,d.byteLength).equals(Buffer.from(oldD.buffer,oldD.byteOffset,oldD.byteLength))){changed++;assert(riteNormalContactCue(age,beat)>.003,`${beat} ${age}`);}}
 }
 if(other){assert(changed>0&&savedRefs>0,`${changed}/${savedRefs}`);console.log('beat',beat,'peak old→new',oldPeak,peak,'sampled refs saved',savedRefs);}
}
assert(riteNormalContactShape(.35,2).horizontal>riteNormalContactShape(.34,1).horizontal);assert(riteNormalContactShape(.35,2).vertical<riteNormalContactShape(.34,1).vertical);
for(const rate of [20,30,60,120]){const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=10;g.z=-32;g.y=height(10,-32);g.supportY=g.y;const e={x:18,z:-32,homeX:18,homeZ:-32,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[e];for(let i=0;i<3;i++){g.attack();const f=g.fxEvents.findLast(x=>x.rite?.type==='beam');assert.equal(f.rite.beat,i);assert.equal(f.x,18);assert.equal(f.z,-32);assert.equal(e.hp,19-i);for(let n=0;n<Math.ceil(.36*rate);n++)g.update(1/rate);assert.equal(e.hp,19-i);}}
console.log('PASS distinct paired/cross/pressure contact silhouettes at unchanged 8m anchor, lower/equal geometry, unchanged lifetime/cadence and once-only damage at four rates');
