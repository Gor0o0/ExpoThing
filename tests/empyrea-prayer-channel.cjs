const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{ritePrayerChannel,ritePrayerChannelLeg,ritePrayerChannelWisp,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js'),{Game}=require(now+'/play.js'),{height}=require(now+'/island.js'),old=prev&&require(prev+'/empyrea.js');
for(let i=-20;i<=510;i++){
 const age=i/100,remaining=5-age,c=ritePrayerChannel(age,remaining),next=ritePrayerChannel(age+.01,remaining-.01),off=ritePrayerChannel(age,remaining,0);
 assert(c.weight>=0&&c.weight<=1&&c.hover>=0&&c.hover<=.24&&c.head>=0&&c.head<=.23);
 for(const k of ['weight','hover','head']){assert(Math.abs(next[k]-c[k])<.12);assert(Math.abs(off[k])===0);if(age<=0||age>=5)assert(Math.abs(c[k])===0);}
 for(const s of [-1,1]){const l=ritePrayerChannelLeg(age,remaining,s),w=ritePrayerChannelWisp(age,s);assert.equal(l.weight,c.weight);assert(Object.values(l).every(Number.isFinite));assert(w.x*s>=.56-1e-8&&w.x*s<=.76+1e-8&&w.y>=1.34-1e-8&&w.y<=1.60+1e-8&&w.z>=.38-1e-8&&w.z<=.74+1e-8);}
 if(c.weight>.5)assert.notDeepEqual(ritePrayerChannelLeg(age,remaining,-1),ritePrayerChannelLeg(age,remaining,1));
 if(old&&i>=0){const e={id:1,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'prayer',strength:0}},a=new Mesh(),b=new (require(prev+'/mesh.js').Mesh)();drawRite(a,e,age);old.drawRite(b,e,age);assert.deepEqual(a.finish(),b.finish());}
}
assert(ritePrayerChannel(.6,4.4).weight===1&&ritePrayerChannel(.6,4.4).hover>.20);
for(const remaining of [.30,.20,.16,.08,.01,0])assert(ritePrayerChannel(2,remaining).weight===ritePrayerChannel(.8,remaining).weight);
const make=C=>{const g=new C();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.charge=3;g.rite.gauge=4;g.face=0;g.enemies=[{x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];return g;};
for(const rate of [20,30,60,120])for(const picks of [0,1,2]){
 const a=make(Game),b=prev&&make(require(prev+'/play.js').Game),all=b?[a,b]:[a];for(const g of all){
  const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};g.riteDashPress();tick(.4);g.riteDashRelease();tick(.4);
  if(picks>0){assert(g.riteSkill(0));tick(.4);}if(picks>1){assert(g.riteSkill(0));tick(.4);}
  assert(g.x===14&&g.z===28);const f=g.fxEvents.find(e=>e.rite?.type==='prayer'||e.rite?.type==='purity');assert(f.x===22&&f.z===28);tick(6.6);assert.equal(g.rite.phase,'idle');
 }
 if(b)assert.equal(JSON.stringify(a),JSON.stringify(b));
}
console.log('PASS distinct floating Prayer channel, two paired crystals bounded, choice/timeout fade; exact remote mesh and A/B state at four rates + 0/1/2 picks');
