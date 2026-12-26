const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteOathInvocation,riteOathInvocationLeg,riteOathCue,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js'),{Game}=require(now+'/play.js'),{height}=require(now+'/island.js'),old=prev&&require(prev+'/empyrea.js');
for(let i=-20;i<=230;i++){
 const age=i/100,p=riteOathInvocation(age),q=riteOathInvocation(age+.01),still=riteOathInvocation(age,0);assert(Object.values(p).every(Number.isFinite));
 assert(p.weight>=0&&p.weight<=1&&p.hover>=0&&p.hover<=.43&&p.spread>=0&&p.spread<=.56&&p.wispLift<=.51);
 for(const k of ['weight','hover','spread','wispLift','wispBack','head','yaw','roll']){assert(Math.abs(q[k]-p[k])<.17,[age,k]);assert(Math.abs(still[k])===0);if(age<=0||age>=1.05)assert(Math.abs(p[k])===0);}
 for(const s of [-1,1]){const l=riteOathInvocationLeg(age,s);assert.equal(l.weight,p.weight);assert(Object.values(l).every(Number.isFinite));}
 if(p.weight>.5)assert.notDeepEqual(riteOathInvocationLeg(age,-1),riteOathInvocationLeg(age,1));
 if(old){assert.deepEqual(riteOathCue(age),old.riteOathCue(age));if(i>=0){const e={id:1,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'oath',strength:3}},a=new Mesh(),b=new (require(prev+'/mesh.js').Mesh)();drawRite(a,e,age);old.drawRite(b,e,age);assert.deepEqual(a.finish(),b.finish());}}
}
assert(riteOathInvocation(.48).hover>.30&&riteOathInvocation(.48).spread>.45);
const make=C=>{const g=new C();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.charge=3;g.face=0;g.enemies=[{x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];return g;};
for(const rate of [20,30,60,120]){
 const a=make(Game),b=prev&&make(require(prev+'/play.js').Game),all=b?[a,b]:[a];for(const g of all){
  const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};g.ultimate();assert(g.riteSkill(0));tick(.21);tick(.31);assert(g.riteSkill(1));tick(.31);assert(g.riteSkill(2));tick(.35);assert.equal(g.enemies[0].hp,11);const o=g.fxEvents.find(e=>e.rite?.type==='oath');assert(o.x===22&&o.z===28);assert.equal(g.x,14);assert.equal(g.z,28);tick(2.4);assert.equal(g.rite.phase,'idle');}
 if(b)assert.equal(JSON.stringify(a),JSON.stringify(b));
}
console.log('PASS distinct full-body hovering invocation, paired crystal spread, bounded and stationary local cue, original Oath camera/remote mesh byte-exact and fixed hit/target at four rates');
