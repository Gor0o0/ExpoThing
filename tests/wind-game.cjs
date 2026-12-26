const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {platforms,currents,height}=require(process.argv[2]+'/island.js');
const tick=(g,n)=>{for(let i=0;i<n;i++)g.update(1/60)};
const safe=()=>{const g=new Game();g.enemies=[];return g;};
let g=safe();
g.jump();tick(g,20);assert(g.y>height(g.x,g.z)+1.4);
g.dash();const z=g.z;tick(g,17);assert(Math.abs(g.z-z)>4.8);g.dashUsed=true;g.dashCooldown=0;g.dashLeft=0;g.dash();assert.equal(g.dashLeft,0);
g=safe();g.jump();tick(g,35);g.jumpHeld=true;tick(g,30);assert(g.gliding&&g.vy>=-2.05);
g=safe();const p=platforms[1];g.x=p.x;g.z=p.z;g.y=p.y+1.5;g.air=true;g.vy=-2;tick(g,40);assert(Math.abs(g.y-p.y)<.001);assert(!g.air);assert(g.collected&(1<<12));
g=safe();g.x=currents[0].x;g.z=currents[0].z;g.y=platforms[2].y;tick(g,58);assert(g.y>14&&g.inCurrent);
g=safe();const last=platforms[4];g.x=last.x;g.z=last.z;g.y=height(g.x,g.z);tick(g,2);assert(!(g.collected&(1<<14)),'high crystal cannot be collected from ground');
g=new Game();const e=g.enemies[0];g.x=e.x;g.z=e.z+1.2;g.y=height(g.x,g.z);g.attack();
assert.equal(e.hp,3,'no damage on button press');
tick(g,12);assert.equal(e.hp,3,'wind-up has no damage');
tick(g,8);assert.equal(e.hp,2);assert.equal(g.charge,1);
g.attack();assert(g.attackQueued);while(g.combo===1)tick(g,1);assert.equal(g.combo,2);
while(!g.attackHit)tick(g,1);assert.equal(e.hp,1);
g.attack();while(g.combo===2)tick(g,1);assert.equal(g.combo,3);
while(!g.attackHit)tick(g,1);assert.equal(e.hp,0);assert.equal(g.charge,3);assert.equal(g.defeated,1);
while(g.attackLeft>0)tick(g,1);
const e2=g.enemies[1];e2.x=g.x+4;e2.z=g.z;e2.stun=8;g.ultimate();assert.equal(g.charge,0);assert(g.ultimateLeft>0);while(!g.ultimateHit)tick(g,1);assert.equal(e2.hp,0);assert.equal(g.defeated,2);
g=new Game();g.x=g.enemies[0].x;g.z=g.enemies[0].z+1;g.y=height(g.x,g.z);tick(g,42);assert.equal(g.hp,4);g.hp=1;tick(g,145);assert(g.hp>0);
console.log('PASS: jump, dash and air cooldown, glide, platform collision, elevated crystal, lift, combo, charged ultimate, enemy telegraph, respawn');
// Complete the tutorial route continuously with movement/jump/dash inputs.
g=safe();g.x=3;g.z=18.4;g.y=height(3,18.4);
function jumpTo(p){
  g.jump();g.stickY=-1;g.run=true;
  for(let i=0;i<180;i++){
    if(Math.abs(g.z-p.z)<.17){g.stickY=0;g.run=false;}
    g.update(1/60);
    if(!g.air&&Math.abs(g.y-p.y)<.1&&Math.abs(g.z-p.z)<p.r)return true;
    if(p.z===4&&g.inCurrent){g.stickY=0;g.run=false;return true;}
  }
  return false;
}
assert(jumpTo(platforms[0]));assert(jumpTo(platforms[1]));assert(jumpTo(platforms[2]));
for(let i=0;i<180&&g.y<15.2;i++)g.update(1/60);
assert(g.y>=15.2);
g.stickY=-1;g.run=true;g.dash();
for(let i=0;i<180;i++){
  if(g.z<=platforms[3].z+.15){g.stickY=0;g.run=false;}
  g.update(1/60);
  if(!g.air&&Math.abs(g.y-platforms[3].y)<.1)break;
}
assert(!g.air&&Math.abs(g.y-platforms[3].y)<.1);
g.jump();g.stickY=-1;g.run=true;
for(let i=0;i<120;i++){
  if(i===15)g.dash();
  if(g.z<=-12.8){g.stickY=0;g.run=false;}
  g.update(1/60);
  if(!g.air&&Math.abs(g.y-platforms[4].y)<.1)break;
}
assert(!g.air&&Math.abs(g.y-platforms[4].y)<.1);
assert(g.collected&(1<<14));
console.log('PASS: full five-platform course, with no teleport between platforms');
// Confirm a genuine lateral movement in world coordinates (not just a sprite offset).
const {attackSideAt}=require(process.argv[2]+'/play.js');
assert(attackSideAt(1,.72)>1.4);
assert(attackSideAt(2,.72)<-1.6);
assert(attackSideAt(3,.25)<-2&&attackSideAt(3,.72)>2);
g=safe();
const startX=g.x;
g.attack();let peak=-999;
for(let i=0;i<40;i++){g.update(1/60);peak=Math.max(peak,g.x-startX);}
assert(peak>1.3);
const beforeSecond=g.x;g.attack();let trough=999;
for(let i=0;i<47;i++){g.update(1/60);trough=Math.min(trough,g.x-beforeSecond);}
assert(trough<-1.5);
console.log('PASS: actual alternating lateral lunges and alternating choreography');
const {legIK,gaitFoot,blink,combatPose}=require(process.argv[2]+'/animation.js');
for(let i=0;i<200;i++){
  const t=i*.036;
  for(const s of [-1,1])for(const speed of [0,5.25,9]){
    const f=gaitFoot(t,s,speed,.54);
    assert([f.thigh,f.knee,f.ankle].every(Number.isFinite));
    assert(f.knee>=0 && f.knee<=Math.PI);
  }
  assert(blink(t,0)>=.11&&blink(t,0)<=1.00001);
  const c=combatPose(1,(i%100)/100);assert(c.envelope>=0&&c.envelope<=1.00001);
}
const leg=legIK(.44,.19);
assert(Math.abs(.25*Math.cos(leg.thigh)+.265*Math.cos(leg.thigh+leg.knee)-.44)<1e-6);
assert(Math.abs(-.25*Math.sin(leg.thigh)-.265*Math.sin(leg.thigh+leg.knee)-.19)<1e-6);
g=safe();g.jump();tick(g,100);assert(g.landAt>g.jumpAt&&g.landStrength>0);
console.log('PASS: articulated leg solver, gait cycle, blink, combat envelope and landing event');
const {attackCue,CombatAnimator,attackDuration}=require(process.argv[2]+'/animation.js');
for(const c of [1,2,3,4]){
  const d=attackDuration(c);
  const before=attackCue(c,d-.0001),after=attackCue(c,d+.0001);
  assert(Math.abs(before.lift-after.lift)<.025,'continuous transition into recovery');
  assert(attackCue(c,d*.44).lift>.1);
  const rest=attackCue(c,d+.60);assert.equal(rest.lift,0);assert.equal(rest.weight,0);
}
const animator=new CombatAnimator();
let prev=0,maxDelta=0;
for(let i=0;i<50;i++){
  const t=i/60,c=i<24?1:2,last=i<24?0:24/60;
  const a=animator.sample(t,last,c,false);
  maxDelta=Math.max(maxDelta,Math.abs(a.lift-prev));prev=a.lift;
}
assert(maxDelta<.27,'no abrupt height snap at chain');
const a=animator.sample(1.0,24/60,2,true);
const b=animator.sample(1.18,24/60,2,false);
assert(a.weight>=0);assert.equal(b.weight,0);assert.equal(b.lift,0,'cancel may not restart old recovery');
console.log('PASS: each strike retains lift through recovery, settles, returns to idle, and blends into next strike');

g=new Game();const cancelTarget=g.enemies[0];g.x=cancelTarget.x;g.z=cancelTarget.z+1.2;g.y=height(g.x,g.z);g.attack();g.attack();tick(g,5);g.dash();tick(g,40);assert.equal(cancelTarget.hp,3);assert(!g.attackQueued);
console.log('PASS: interrupted wind-up cannot hit or launch queued attack');
const {WindGeometry,effectPosition,effectLifetime}=require(process.argv[2]+'/effects.js');
g=safe();g.attack();tick(g,20);
const emitted=g.fxEvents.find(e=>e.kind==='slash');
assert(emitted,'strike emits a world-space event');
const atTime=g.time+.13;
const before=effectPosition(emitted,atTime),original=[emitted.x,emitted.y,emitted.z];
const mesh=new WindGeometry(),data1=Array.from(mesh.build(atTime,g.fxEvents));
g.keys.add('KeyD');g.dash();tick(g,13);
assert.deepEqual([emitted.x,emitted.y,emitted.z],original);
assert.deepEqual(effectPosition(emitted,atTime),before);
assert.deepEqual(Array.from(mesh.build(atTime,[emitted])),data1);
assert(Math.hypot(g.x-before[0],g.z-before[2])>2.5);
assert(data1.length>100&&data1.every(Number.isFinite));
assert.equal(mesh.build(emitted.time+effectLifetime(emitted)+.1,[emitted]).length,0);
const p1=[0,1,1],p2=[0,2,1];
mesh.sampleSword(1,1,p1,p2);mesh.sampleSword(1.05,1,[.5,1,1],[.5,2,1]);
p1[0]=999;p2[0]=999;
const trail=mesh.build(1.1,[]);
assert(trail.length>0&&Math.max(...trail.filter((_,i)=>i%7===0))<1);
assert.equal(mesh.build(1.6,[]).length,0);
console.log('PASS: slash, particles, and sword trail retain independent world positions and expire');

const sampleEvent={id:99,kind:'slash',time:0,x:0,y:0,z:0,angle:0,combo:1};
const fan=new WindGeometry().build(.16,[sampleEvent]);
const cross=new WindGeometry().build(.16,[{...sampleEvent,combo:2}]);
const gate=new WindGeometry().build(.24,[{...sampleEvent,combo:3}]);
const cage=new WindGeometry().build(.30,[{...sampleEvent,combo:4}]);
assert(fan.length>100&&cross.length>fan.length&&gate.length>100&&cage.length>100);
assert(Math.max(...Array.from(cage).filter((_,i)=>i%7===1))>4);
console.log('PASS: distinct blue sweep, crossed arcs, double diamond and prism cage');

const {ULT_DURATION,ULT_IMPACT,ultimateCue}=require(process.argv[2]+'/animation.js');
g=safe();
const startHero=g.hero;
g.enemies=[{x:g.x,z:g.z-10,homeX:g.x,homeZ:g.z-10,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0},{x:g.x+8,z:g.z-2,homeX:g.x+8,homeZ:g.z-2,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0}];
g.charge=3;g.stickY=-1;g.ultimate();g.stickY=0;
assert(g.ultimateLeft===ULT_DURATION);
tick(g,Math.floor(ULT_IMPACT*60)-2);assert.equal(g.enemies[0].hp,3);
g.jump();g.dash();g.attack();assert.equal(g.attackLeft,0);assert.equal(g.dashLeft,0);assert.equal(g.air,false);
tick(g,5);assert.equal(g.enemies[0].hp,0);assert.equal(g.enemies[1].hp,3);assert.equal(g.hero,startHero);
const burst=g.fxEvents.find(e=>e.kind==='burst');assert(burst);
const slashData=Array.from(new WindGeometry().build(burst.time+.29,[burst]));
assert(slashData.every(Number.isFinite));
const zs=slashData.filter((_,i)=>i%7===2);assert(Math.min(...zs)<g.z-20,'world cut extends forward');
tick(g,170);assert.equal(g.ultimateLeft,0);assert.equal(g.hero,startHero);
assert.equal(ultimateCue(ULT_DURATION).weight,0);assert(ultimateCue(ULT_DURATION*.35).lift>.5);
g=safe();for(let i=1;i<=4;i++){g.attack();assert.equal(g.combo,i);tick(g,Math.ceil(attackDuration(i)*60)+1);}
assert.equal(g.combo,4);g.attack();assert.equal(g.combo,1);
console.log('PASS: fourth strike, ultimate direction, charge consumption, delayed damage, no transformation, no cancellation, large world-space cut');
const emptyHit={id:100,kind:'hit',time:0,x:0,y:0,z:0,angle:0,combo:1};
const hitData=new WindGeometry().build(.08,[emptyHit]);
assert(hitData.length>0&&hitData.length<fan.length*.1,'contact stays small next to a real blade');
assert.equal(new WindGeometry().build(.19,[emptyHit]).length,0);
g=safe();g.attack();tick(g,20);assert(g.fxEvents.find(e=>e.kind==='slash'));assert(!g.fxEvents.find(e=>e.kind==='hit'));
assert(new WindGeometry().build(g.time+.10,g.fxEvents).length>100);
console.log('PASS: attack effect visible without an enemy; contact effect small and brief');
g=safe();g.y=height(g.x,g.z)+3.5;g.air=true;g.vy=0;g.attack();
assert(g.plungeActive);assert.equal(g.vy,0);
const beforeDive=g.y;tick(g,9);assert(g.y>=beforeDive-.03);assert(g.fxEvents.some(e=>e.kind==='plungecharge'));
tick(g,10);assert(g.vy<-10);
tick(g,31);assert(!g.plungeActive);assert(!g.air);
assert(g.fxEvents.filter(e=>e.kind==='plunge').length===1);
assert.equal(g.y,height(g.x,g.z));
console.log('PASS: aerial plunge hits ground once, emits a distinct world effect');
const {plungeCharge,plungeColumn}=require(process.argv[2]+'/dive.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const flightFixture={id:881,kind:'plungecharge',time:0,x:0,y:height(0,0)+3,z:0,angle:.9,combo:1,target:[2,height(2,2),2]};
const landFixture={...flightFixture,kind:'plunge',x:2,y:height(2,2),z:2};
for(const t of [.09,.18,.27,.39,.5,.75]){
  const fm=new Mesh(),lm=new Mesh();
  plungeCharge(fm,flightFixture,t);plungeColumn(lm,landFixture,t);
  for(const d of [fm.finish(),lm.finish()]){
    assert(d.length%21===0&&d.length<200000&&d.every(Number.isFinite));
    for(let i=6;i<d.length;i+=7)assert(d[i]>=0&&d[i]<=1.01);
  }
}
const expired=new Mesh();plungeColumn(expired,landFixture,.86);assert.equal(expired.finish().length,0);
console.log('PASS: vertical dive pressure geometry finite, bounded, and expires');

const castFixture={id:981,kind:'ultimate',time:0,x:0,y:height(0,0),z:0,angle:0,combo:4};
const redData=new WindGeometry().build(2.51,[castFixture],1);
let redCount=0;for(let i=0;i<redData.length;i+=7) if(redData[i+3]>.65&&redData[i+3]>redData[i+4]*1.8&&redData[i+3]>redData[i+5]*1.35)redCount++;
assert(redCount>2,'red storm blade contains saturated red facets');
for(const side of [-1,1]){
  for(const time of [1.50,1.66,1.82,1.99,2.16,2.40,2.51]){
    const data=new WindGeometry().build(time,[castFixture],side,undefined,[0,3.8,0]);
    assert(data.length<160000 && data.length%21===0 && data.every(Number.isFinite));
    for(let i=6;i<data.length;i+=7)assert(data[i]>=0&&data[i]<=1.01,'bounded storm opacity');
  }
}
console.log('PASS: pressure sheets use finite, bounded geometry and opacity on either orbit side');
const scar=new WindGeometry().build(3.80,[castFixture],1);
assert(scar.length>100);let maxZ=-Infinity,minClear=Infinity;
for(let i=0;i<scar.length;i+=7){maxZ=Math.max(maxZ,scar[i+2]);minClear=Math.min(minClear,scar[i+1]-height(scar[i],scar[i+2]));}
assert(maxZ>20&&minClear>-.2,'long trace follows terrain rather than disappearing below it');
console.log('PASS: giant saturated red blade; 20+ world unit trace follows landscape');
const {windSword,SWORD_TIP,SWORD_GUARD}=require(process.argv[2]+'/wind.js');
const {swordWrist}=require(process.argv[2]+'/animation.js');
const weapon=windSword();
const vertices=Array.from(weapon.body.finish());
assert(vertices.length>400&&vertices.every(Number.isFinite));
const ys=vertices.filter((_,i)=>i%7===1);
assert(Math.max(...ys)>=SWORD_TIP-.02&&Math.min(...ys)<-.20);
assert(SWORD_TIP-SWORD_GUARD>1.2);
for(let combo=1;combo<=4;combo++){
 for(let i=0;i<60;i++){
  const pose=attackCue(combo,attackDuration(combo)*i/60);
  assert(Object.values(swordWrist(combo,pose,0,0,0,false,0)).every(Number.isFinite));
 }
}
assert(Object.values(swordWrist(1,attackCue(1,.2),1,1,0,false,0)).every(Number.isFinite));
console.log('PASS: full-length faceted sword, finite single-grip wrist poses across all attacks');
g=safe();
const sEnemy={x:g.x,z:g.z-3,homeX:g.x,homeZ:g.z-3,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0};
g.enemies=[sEnemy];g.skill();assert(g.skillLeft>0&&g.skillCooldown>0);tick(g,20);assert.equal(sEnemy.hp,3);
tick(g,22);assert.equal(sEnemy.hp,1);assert.equal(g.charge,1);
assert(g.fxEvents.filter(e=>e.kind==='shadow').length===1);
const savedShadow=g.fxEvents.find(e=>e.kind==='shadow');
assert(Math.hypot(savedShadow.x-g.skillX,savedShadow.z-g.skillZ)<.01);
tick(g,42);g.y=height(g.x,g.z)+3;g.air=true;g.vy=0;g.attack();tick(g,45);
assert(!g.fxEvents.some(e=>e.kind==='shadow'));assert(g.fxEvents.some(e=>e.kind==='recall'));assert.equal(sEnemy.hp,0);
assert(new WindGeometry().build(savedShadow.time+.4,[savedShadow]).length>100);
console.log('PASS: resonance skill cooldown, independent target seal, summoned blade and airborne recall');
g=safe();
g.pressAttack();tick(g,8);g.releaseAttack();tick(g,70);
assert(!g.fxEvents.some(e=>e.kind==='heavystrike'),'tap stays normal attack');
g=safe();g.pressAttack();tick(g,25);g.releaseAttack();tick(g,94);
assert(g.fxEvents.filter(e=>e.kind==='heavystrike').length===1,'holding produces one heavy strike');
assert(g.fxEvents.some(e=>e.kind==='shadow'&&e.variant===1));
g=safe();g.skill();tick(g,79);
g.heavyAttack();tick(g,65);
for(let i=1;i<=4;i++){g.attack();tick(g,Math.ceil(attackDuration(i)*60)+1);}
const types=g.fxEvents.filter(e=>e.kind==='shadow').map(e=>e.variant).sort();
assert.deepEqual(types,[0,1,2],'three distinct shadows can coexist');
const shadows=g.fxEvents.filter(e=>e.kind==='shadow');
for(const e of shadows)assert(new WindGeometry().build(e.time+.4,[e]).length>100);
g.y=height(g.x,g.z)+3;g.air=true;g.vy=0;g.attack();tick(g,40);
assert(g.fxEvents.some(e=>e.kind==='recallburst'&&e.variant>=2));
console.log('PASS: tap/hold input, heavy dash, three distinct sword shadow types and enhanced recall');
const gateEarly=new WindGeometry().build(.05,[{...sampleEvent,combo:3}]);
const gateFirstFlash=new WindGeometry().build(.14,[{...sampleEvent,combo:3}]);
const gateLate=new WindGeometry().build(.68,[{...sampleEvent,combo:3}]);
const spanX=mesh=>{let lo=Infinity,hi=-Infinity;for(let i=0;i<mesh.length;i+=7){lo=Math.min(lo,mesh[i]);hi=Math.max(hi,mesh[i]);}return hi-lo;};
assert(spanX(gateFirstFlash)>spanX(gateEarly)&&spanX(gateLate)>spanX(gateEarly),'diamond gates fan outward before their first flash');
assert(gateLate.every(Number.isFinite));
assert.equal(new WindGeometry().build(1.40,[{...sampleEvent,combo:3}]).length,0);
console.log('PASS: independent diamond expansion, finite angular splinters and expiry');

const {crownVisibility}=require(process.argv[2]+'/island.js');
assert(crownVisibility([0,5,0],[0,2,7],[0,4,3],1)<.20);
assert.equal(crownVisibility([0,5,0],[0,2,7],[10,4,3],1),1);
assert.equal(crownVisibility([0,5,0],[0,2,7],[0,2,12],1),1);
console.log('PASS: camera fades only intervening foliage, never distant trees');

const sealEvent={...sampleEvent,kind:'skillburst',combo:0};
const release=new WindGeometry().build(.23,[sealEvent]);
assert(release.every(Number.isFinite));assert(spanX(release)>8,'seal petals expand in world space');
assert.equal(new WindGeometry().build(1.6,[sealEvent]).length,0);
console.log('PASS: independent resonance seal release, wide curved petals and finite lifetime');

for(let c=1;c<=4;c++){
 const dur=attackDuration(c);let last=attackCue(c,0);
 for(let i=1;i<=180;i++){const a=attackCue(c,dur*i/180);for(const k of ['armX','armY','armZ','armElbow','bladePitch','bladeRoll','bladeYaw']){assert(Number.isFinite(a[k]));assert(Math.abs(a[k]-last[k])<.20,'continuous weapon choreography');}last=a;}
}
console.log('PASS: all four weapon-arm keyframe paths are finite and continuous');

g=safe();g.dash();assert(g.counterUntil<g.time,'empty dash cannot grant counter');
g=safe();const foeCounter={x:g.x,z:g.z-1.6,homeX:g.x,homeZ:g.z-1.6,hp:3,stun:0,windup:.12,cooldown:0,flash:-5,face:0};g.enemies=[foeCounter];g.face=0;g.dash();assert(g.counterUntil>g.time);assert(g.fxEvents.some(e=>e.kind==='perfectdodge'));g.attack();assert(g.counterQueued);tick(g,60);assert(g.fxEvents.filter(e=>e.kind==='counterstrike').length===1);assert(foeCounter.hp<3);assert.equal(g.hp,5);assert(!g.fxEvents.some(e=>e.kind==='shadow'));
console.log('PASS: perfect dodge enables one damage-dealing counter, normal dash cannot');

g=safe();g.enemies=[{...foeCounter,hp:3,x:g.x,z:g.z-1.6,windup:.12,stun:0,cooldown:0}];g.face=0;g.dash();tick(g,100);g.attack();tick(g,65);assert(!g.fxEvents.some(e=>e.kind==='counterstrike'),'expired counter is not reusable');
console.log('PASS: counter opportunity expires without consuming a normal attack');

const {effectGroundY}=require(process.argv[2]+'/effects.js');
const hillside={...sampleEvent,x:-12,z:2,y:height(-12,2)};
assert(Math.abs(effectGroundY(hillside,-8,3,.12)-height(-8,3)-.12)<.09);
assert.equal(effectGroundY(hillside,-8,3,3),hillside.y+3);
assert.equal(effectGroundY({...hillside,y:hillside.y+4},-8,3,.12),hillside.y+4+.12);
console.log('PASS: grounded effects follow hills, elevated casts stay on their own platforms');

const {cameraImpactCue}=require(process.argv[2]+'/animation.js');
assert.deepEqual(cameraImpactCue(-1,.2),{kick:0,lift:0,roll:0,zoom:0});
assert(cameraImpactCue(.055,.20).kick>cameraImpactCue(.055,.075).kick);
assert(cameraImpactCue(.055,.20,true).lift>cameraImpactCue(.055,.20).lift);
assert.deepEqual(cameraImpactCue(.31,.20),{kick:0,lift:0,roll:0,zoom:0});
console.log('PASS: directional camera recoil is brief, stronger on large strikes and returns exactly to rest');

// The visual queue must not discard live gameplay shadows under pressure.
g=safe();for(let i=0;i<3;i++)g.emitFx('shadow',0,g.x,g.y,g.z+2,i);
const initial=g.shadowStatus();for(let i=0;i<90;i++)g.emitFx('hit',0,g.x,g.y,g.z);
assert.equal(g.fxEvents.length,64);assert.equal(g.shadowStatus(),initial);assert.equal(g.fxEvents.filter(e=>e.kind==='shadow').length,3);
assert.equal((g.shadowStatus()&63),50);g.time+=4.5;assert.equal((g.shadowStatus()&31),9);g.z+=12;assert.equal(g.shadowStatus()&32,0);g.z-=12;g.time+=4.51;assert.equal(g.shadowStatus(),0);
g=safe();g.charge=3;g.ultimate();const originEvent=g.fxEvents.find(e=>e.kind==='ultimate');for(let i=0;i<90;i++)g.emitFx('hit');assert(g.fxEvents.includes(originEvent));
console.log('PASS: bounded visual queue preserves live shadows and active cinematic origin; HUD tracks time and recall range');
let seedStress=72136;
const rngStress=()=>{seedStress=(Math.imul(seedStress,1664525)+1013904223)>>>0;return seedStress/4294967296;};
for(let run=0;run<8;run++){
 const a=new Game();
 for(let frame=0;frame<1800;frame++){
  const r=rngStress();
  if(frame%17===0){a.stickX=rngStress()*2-1;a.stickY=rngStress()*2-1;a.run=rngStress()<.4;}
  if(r<.024)a.pressAttack();
  else if(r<.048)a.releaseAttack();
  else if(r<.068)a.heavyAttack();
  else if(r<.083)a.skill();
  else if(r<.101)a.dash();
  else if(r<.116)a.jump();
  else if(r<.127)a.ultimate();
  a.update(.008+rngStress()*.035);
  assert([a.x,a.y,a.z,a.vy,a.charge,a.heavyLeft,a.skillLeft,a.ultimateLeft,a.time].every(Number.isFinite));
  assert(a.hp>0&&a.hp<=5&&a.charge>=0&&a.charge<=3&&a.fxEvents.length<=64);
  assert([a.heavyLeft>0,a.skillLeft>0,a.ultimateLeft>0,a.plungeActive].filter(Boolean).length<=1,'exclusive special actions');
  for(const kind of [0,1,2])assert(a.fxEvents.filter(e=>e.kind==='shadow'&&e.variant===kind).length<=1);
 }
}
console.log('PASS: 14,400 mixed-input updates at variable timestep; bounded state and exclusive skills');
const mixedKinds=['slash','dash','plunge','plungecharge','skill','skillburst','shadow','recall','recallburst','heavy','heavystrike','counter','counterstrike','perfectdodge','ultimate','burst'];
for(let frame=0;frame<14;frame++){
 const events=mixedKinds.map((kind,i)=>({kind,id:i+100,time:i*.02,x:Math.sin(i)*4,y:height(Math.sin(i)*4,Math.cos(i)*4),z:Math.cos(i)*4,angle:i*.27,combo:i%4+1,variant:i%3,target:[0,4,0]}));
 const mesh=new WindGeometry().build(.08+frame*.17,events,1);
 assert(mesh.length<2500000&&mesh.length%7===0&&mesh.every(Number.isFinite),'mixed-world VFX mesh remains bounded and finite');
}
console.log('PASS: 14 simultaneous mixed-effect mesh snapshots remain finite and bounded');
g=safe();
for(let i=0;i<3;i++)g.emitFx('shadow',0,g.x,g.y,g.z+2,i);
for(let i=0;i<90;i++)g.emitFx('hit');
g.jump();tick(g,17);g.attack();tick(g,60);
assert(g.fxEvents.some(e=>e.kind==='recallburst'&&e.variant===3),'all three gameplay shadows still return after buffer overflow');
assert.equal(g.shadowStatus(),0);
console.log('PASS: all three shadows recall after visual-queue saturation');
const fineTrail=new WindGeometry();
fineTrail.sampleSword(0,3,[0,0,0],[0,2,0]);
fineTrail.sampleSword(.05,3,[.5,0,0],[.7,2,0]);
fineTrail.sampleSword(.10,3,[1,0,0],[1.4,2,0]);
const fineData=fineTrail.build(.12,[]);
assert(fineData.length>0&&fineData.every(Number.isFinite));
const fineYs=Array.from(fineData).filter((_,i)=>i%7===1);
assert(Math.min(...fineYs)>1.05&&Math.max(...fineYs)<2.08,'only the outer blade creates a streak');
assert.equal(fineTrail.build(.4,[]).length,0);
const staticTrail=new WindGeometry();
staticTrail.sampleSword(0,1,[0,0,0],[0,2,0]);
staticTrail.sampleSword(.05,1,[.01,0,0],[.01,2,0]);
assert.equal(staticTrail.build(.08,[]).length,0);
const separate=new WindGeometry();
separate.sampleSword(0,1,[0,0,0],[0,2,0]);
separate.sampleSword(.05,2,[.5,0,0],[.5,2,0]);
assert.equal(separate.build(.08,[]).length,0);
console.log('PASS: tapered tip-only trail, speed gating, chain separation and expiry');
assert(attackCue(3,attackDuration(3)*.65).camera>1.8);
assert(attackCue(4,attackDuration(4)*.65).camera>2.3);
assert(attackCue(1,attackDuration(1)*.65).camera<.6);
assert.equal(attackCue(4,attackDuration(4)+.6).camera,0);
console.log('PASS: wide composition for large attacks, subtle camera for normal cuts and idle return');
const {gateBeat,prismBeat}=require(process.argv[2]+'/effects.js');
assert(gateBeat(.14).pulse>.9&&gateBeat(.67).pulse>.9);
assert(gateBeat(.40).pulse<.10);
assert(gateBeat(.40).turn>gateBeat(.14).turn&&gateBeat(.74).turn<gateBeat(.40).turn);
assert.equal(gateBeat(1.05).fade,0);
assert(prismBeat(.18).rise<prismBeat(.4).rise);
assert(prismBeat(.5).release>.9&&prismBeat(.95).release===0);
assert.equal(prismBeat(1.18).rise,0);
console.log('PASS: double diamond flash, turn and reopening, prism build and ascending pulse');
const sigilPos=[2,3,4],sigilGeo=new WindGeometry();
const sigilData=sigilGeo.build(.40,[],1,{age:.40,origin:sigilPos,face:2});
assert(sigilData.length>100&&sigilData.every(Number.isFinite));
assert.equal(sigilGeo.build(.04,[],1,{age:.04,origin:sigilPos,face:2}).length,0);
assert.equal(sigilGeo.build(1.3,[],1,{age:1.3,origin:sigilPos,face:2}).length,0);
assert(sigilData.some((n,i)=>i%7===3&&n>.95),'gold white core');
console.log('PASS: palm seal grows, renders finite world geometry, and disappears before the main release');

const {riftBeat,lineSpace,WORLD_RETURN,RIFT_LENGTH,RIFT_LIFE}=require(process.argv[2]+'/rift.js');
const {ruptureShot,chooseSide,ULT_HUD_MOUNT,ultimateHudOpacity}=require(process.argv[2]+'/cinema.js');
const groundCast={...castFixture,kind:'burst',x:-4,z:16,y:height(-4,16),angle:Math.PI};
const streamed=new WindGeometry(true),still=new WindGeometry();
let previousFront=-1,peakSolid=0;
for(let j=0;j<=110;j++){
  const t=j/60,q=riftBeat(t);
  assert(q.front>=previousFront&&q.front<=RIFT_LENGTH);
  previousFront=q.front;
  const glow=streamed.build(t,[groundCast]),rock=streamed.solidData();
  peakSolid=Math.max(peakSolid,rock.length);
  assert(rock.length%21===0 && rock.every(Number.isFinite));
  assert(glow.length<300000&&glow.every(Number.isFinite));
  if(t>RIFT_LIFE)assert(!glow.length&&!rock.length);
}
assert(peakSolid>40*10*21);
const snapshot=Array.from(still.build(.42,[groundCast]));
const geometry=Array.from(still.solidData());
assert.deepEqual(Array.from(streamed.build(.42,[groundCast])),snapshot);
assert.deepEqual(Array.from(streamed.solidData()),geometry);
streamed.build(.72,[groundCast]);assert.notDeepEqual(Array.from(streamed.solidData()),geometry);
streamed.build(2,[]);assert.equal(streamed.solidData().length,0);
const onSky={...groundCast,y:groundCast.y+6};
assert.equal(lineSpace(onSky).point(7,1,.25)[1],onSky.y+.25);
assert.equal(riftBeat(-1).open,0);assert.equal(riftBeat(1.7).light,0);
const leftAperture=Array.from(new WindGeometry().build(.32,[groundCast],-1));
const rightAperture=Array.from(new WindGeometry().build(.32,[groundCast],1));
assert(leftAperture.length<300000&&rightAperture.length<300000);
assert(leftAperture.every(Number.isFinite)&&rightAperture.every(Number.isFinite));
assert.notDeepEqual(leftAperture,rightAperture);
console.log('PASS: dominant world aperture aligns with either fixed cinematic side');
console.log('PASS: terrain and platform rift, moving front, independent closed shards, reusable buffers and expiry');

for(let i=0;i<16;i++){
  const angle=i*Math.PI/8,cast={...groundCast,angle};
  const idle={eye:[cast.x-Math.sin(angle)*5,cast.y+5,cast.z+Math.cos(angle)*5],target:[cast.x,cast.y+1.6,cast.z],roll:.035,fov:1};
  const side=chooseSide(cast);assert.equal(Math.abs(side),1);
  let prev;
  for(let n=0;n<=160;n++){
    const shot=ruptureShot(cast,WORLD_RETURN+(ULT_DURATION-WORLD_RETURN)*n/160,side,idle);
    assert([...shot.eye,...shot.target,shot.fov,shot.roll].every(Number.isFinite));
    assert(Math.hypot(shot.eye[0]-cast.x,shot.eye[2]-cast.z)>4.4);
    if(prev)assert(Math.hypot(...shot.eye.map((x,j)=>x-prev.eye[j]))<1.6);
    prev=shot;
  }
  assert(Math.hypot(...prev.eye.map((x,j)=>x-idle.eye[j]))<1e-6);
  assert(Math.abs(prev.fov-idle.fov)<1e-6);
  assert(Math.abs(prev.roll-idle.roll)<1e-6);
  assert(Math.hypot(...prev.target.map((x,j)=>x-idle.target[j]))<1e-6);
}
assert.equal(ultimateHudOpacity(ULT_DURATION-ULT_HUD_MOUNT),0);
assert.equal(ultimateHudOpacity(0),1);
let hudBefore=0;
for(let n=0;n<=120;n++){
  const alpha=ultimateHudOpacity(ULT_DURATION-(5.50+n*.005));
  assert(alpha>=hudBefore&&alpha<=1);
  hudBefore=alpha;
}
console.log('PASS: HUD opacity follows the later camera recovery monotonically');
console.log('PASS: directed release in 16 headings, collision-aware side, continuous camera recovery');

const {stormShot}=require(process.argv[2]+'/cinema.js');
const {SKY_PULL,INK_BEGIN,stormBeat}=require(process.argv[2]+'/storm.js');
assert(SKY_PULL<INK_BEGIN&&INK_BEGIN<WORLD_RETURN);
assert.equal(stormBeat(.55).red,0);
assert(stormBeat(2.16).red>.99&&stormBeat(2.16).beam>.99);
for(const side of [-1,1]){
  const testTip=[.18,5.1,1.42];
  const bladeShot=new WindGeometry().build(2.21,[castFixture],side,undefined,testTip);
  assert(bladeShot.some((v,i)=>i%7===0&&Math.abs(v-testTip[0])<1e-5&&
    Math.abs(bladeShot[i+1]-testTip[1])<1e-5&&Math.abs(bladeShot[i+2]-testTip[2])<1e-5));
  for(let n=6;n<206;n++){
    const t=n/60;
    const shot=stormShot(castFixture,t,side,ultimateCue(t).lift);
    assert([...shot.eye,...shot.target,shot.fov,shot.roll].every(Number.isFinite));
    assert(Math.hypot(...shot.eye.map((x,j)=>x-shot.target[j]))>.8);
  }
}
g=safe();g.jump();tick(g,18);
const liftedCast=[g.x,g.y,g.z];
g.charge=3;g.ultimate();tick(g,300);
assert.deepEqual([g.x,g.y,g.z],liftedCast);
tick(g,150);assert(!g.air);assert.equal(g.y,height(g.x,g.z));
console.log('PASS: cinematic projection, physical blade origin, fixed airborne cast and landing');

const {strokeMotion}=require(process.argv[2]+'/animation.js');
for(let c=1;c<=4;c++){
  const path=Array.from({length:241},(_,i)=>strokeMotion(c,i/240));
  assert(path.every(state=>Object.values(state).every(Number.isFinite)));
  assert.equal(path[0].lateral,0);assert.equal(path[0].depth,0);
  assert(Math.max(...path.map(state=>state.depth))>.8);
  assert(Math.max(...path.map(state=>state.bearing))-Math.min(...path.map(state=>state.bearing))>1.5);
  for(let i=1;i<path.length;i++){
    assert(Math.abs(path[i].lateral-path[i-1].lateral)<.27);
    assert(Math.abs(path[i].lift-path[i-1].lift)<.08);
  }
}
for(const step of [1/120,1/60,1/30,.05]){
  const body=safe();
  body.combo=2;body.lastAttack=-.9;
  const x=body.x;
  body.attack();assert.equal(body.combo,3);
  const mark=body.windup;
  let min=0,max=0,crossedAt=0;
  while(body.attackLeft>0){
    body.update(step);
    min=Math.min(min,body.x-x);max=Math.max(max,body.x-x);
    if(body.x-x>3&&!crossedAt)crossedAt=body.time;
  }
  assert(min< -3.2&&max>3.44&&crossedAt<.6);
  assert(Math.abs(body.x-x)<.05);
  const stroke=body.fxEvents.filter(e=>e.kind==='slash');
  assert.equal(stroke.length,1);assert.equal(body.windup,undefined);
  assert.deepEqual([stroke[0].id,stroke[0].x,stroke[0].y,stroke[0].z],[mark.id,mark.x,mark.y,mark.z]);
}
g=safe();g.combo=3;g.lastAttack=-1.24;g.attack();tick(g,20);
assert.equal(g.combo,4);assert(g.windup&&!g.attackHit);
const preview=new WindGeometry().build(g.time,[],1,undefined,undefined,g.windup);
assert(preview.length>0&&preview.every(Number.isFinite));
g.dash();assert(!g.windup);tick(g,50);
assert(!g.fxEvents.some(e=>e.kind==='slash'||e.kind==='shadow'));
console.log('PASS: hip and grip paths, real crossing at 4 time steps, fixed target, interrupted descending seal');

{
  const {divePose}=require(process.argv[2]+'/animation.js');
  for(let i=0;i<120;i++){
    const pose=divePose(i<60,i/120,Math.max(0,(i-60)/120));
    assert(Object.values(pose).every(Number.isFinite));
    assert(pose.weight>=0&&pose.weight<=1);
  }
  for(const dt of [1/120,1/60,1/30,.05]){
    const body=safe();
    body.jump();tick(body,28);
    body.stickX=1;body.attack();
    const [sx,sy,sz]=[body.x,body.y,body.z];
    const target=body.fxEvents.find(e=>e.kind==='plungecharge').target;
    assert(target&&target.every(Number.isFinite));
    body.stickX=-1; // committed dive must not reverse when the stick changes.
    let prev=[sx,sy,sz];
    while(body.plungeActive){
      body.update(dt);
      assert(Math.hypot(body.x-prev[0],body.z-prev[2])<.9);
      prev=[body.x,body.y,body.z];
    }
    assert(body.x>sx+.6);
    assert(!body.air);
    assert.equal(body.y,height(body.x,body.z));
    assert.equal(body.fxEvents.filter(e=>e.kind==='plunge').length,1);
    assert(!body.fxEvents.some(e=>e.kind==='plungecharge'));
  }
  const body=safe(),plat=platforms[1];
  body.x=plat.x;body.z=plat.z;body.y=plat.y;body.supportY=plat.y;body.air=false;
  body.jump();tick(body,28);body.attack();
  tick(body,70);
  assert(!body.air&&Math.abs(body.y-plat.y)<.01,'unsteered dive keeps elevated platform landing');
}
console.log('PASS: committed aimed aerial dive at 4 steps, finite poses, one landing, preserved unsteered elevated platform');
{
  const {sealDescent}=require(process.argv[2]+'/dive.js');
  assert(sealDescent(.075).glow===0);
  assert(sealDescent(.24).tip>5.5);
  assert(sealDescent(.45).tip<5.8&&sealDescent(.45).tip>1);
  assert(sealDescent(.63).tip<.00001);
  assert(sealDescent(.651).glow===0);
  const e={id:48,kind:'skill',time:0,x:1,y:height(1,1),z:1,angle:0,combo:0};
  const geometry=new WindGeometry();
  for(let n=0;n<80;n++){
    const data=geometry.build(n/60,[e]);
    assert(data.every(Number.isFinite));
  }
  const game=safe();game.skill();const target=game.fxEvents[0];tick(game,39);
  assert(game.fxEvents.some(e=>e.kind==='skillburst'&&e.x===target.x&&e.z===target.z));
  assert(game.fxEvents.some(e=>e.kind==='shadow'&&e.x===target.x&&e.z===target.z));
}
console.log('PASS: descending spectral blade aligns with target seal impact and shadow');
{
 const {heavyReleaseBeat}=require(process.argv[2]+'/effects.js');
 let previous=0;
 for(let i=0;i<64;i++){
  const p=heavyReleaseBeat(i/60);
  assert(Object.values(p).every(Number.isFinite));
  assert(p.front>=previous-1e-8&&p.tail<=p.front);
  previous=p.front;
 }
 assert(heavyReleaseBeat(.29).front>7.7);
 assert(heavyReleaseBeat(1.05).fade<.001);
 const e={id:81,kind:'heavystrike',time:0,x:0,y:height(0,0),z:0,angle:.65,combo:0};
 for(let i=1;i<63;i++)assert(new WindGeometry().build(i/60,[e]).every(Number.isFinite));
}
console.log('PASS: charged slash front advances, tail retracts, effect expires in one second');
{
 const {recallSwordPose,recallSwordPath}=require(process.argv[2]+'/dive.js');
 const end=[0,3,-2];
 for(let k=0;k<3;k++){
  const e={id:k,kind:'recall',time:0,x:3+k,y:3,z:2,angle:.5,combo:0,variant:k,target:end};
  let prev=recallSwordPath(e,0);
  for(let i=0;i<=60;i++){
   const v=recallSwordPose(e,i/120);
   assert([...v.p,...v.f,...v.right,...v.up,v.scale].every(Number.isFinite));
   assert(Math.abs(Math.hypot(...v.f)-1)<1e-4);
   assert(Math.abs(v.f.reduce((sum,n,j)=>sum+n*v.right[j],0))<1e-4);
   assert(Math.hypot(...v.p.map((n,j)=>n-prev[j]))<1);
   prev=v.p;
  }
  const v=recallSwordPose(e,.4);
  assert(v.scale===0);
  assert(Math.hypot(v.p[0]-end[0],v.p[2]-end[2])<1e-5);
 }
}
console.log('PASS: independently oriented recalling sword poses, continuous travel, reach and decay');
{
 const {evadeBeat,counterWaveBeat}=require(process.argv[2]+'/effects.js');
 assert(evadeBeat(.05).blue>evadeBeat(.05).gold);
 assert(evadeBeat(.19).gold>evadeBeat(.19).blue);
 assert(evadeBeat(.58).gold===0);
 let last=0;
 for(let i=0;i<=68;i++){
  const p=counterWaveBeat(i/60);
  assert(Object.values(p).every(Number.isFinite));
  assert(p.reach>=last-1e-8);
  last=p.reach;
  const e={id:88,kind:'counterstrike',time:0,x:0,y:height(0,0),z:0,angle:.5,combo:0};
  assert(new WindGeometry().build(i/60,[e]).every(Number.isFinite));
 }
 assert(counterWaveBeat(1.12).fade<1e-6);
}
console.log('PASS: blue-to-gold evade rim, directed expanding counter wave, finite geometry and decay');
{
 const {FrameMeter}=require(process.argv[2]+'/performance.js');
 const m=new FrameMeter();let stats;
 for(let i=0;i<=61;i++){const r=m.frame(i*1000/60);if(r)stats=r;}
 assert(stats&&stats.rate===60&&stats.p95===17&&stats.slow===0);
 m.reset();let now=5000;stats=undefined;
 m.frame(now);
 for(let i=0;i<20;i++){now+=50;const r=m.frame(now);if(r)stats=r;}
 assert(stats&&stats.rate===20&&stats.p95===50&&stats.slow===0);
 m.reset();m.frame(500000);stats=m.frame(501000);
 assert(stats&&stats.rate===1&&stats.p95===1000&&stats.slow===1);
 m.reset();assert.equal(m.frame(999999),undefined);
 assert.equal(m.frame(1000015),undefined);
}
console.log('PASS: frame loop meter detects 60/20/1Hz and excludes pause gap after reset');
{
 const {renderTargetSizes}=require(process.argv[2]+'/render-quality.js');
 const h=renderTargetSizes(844,390,'high'),b=renderTargetSizes(844,390,'balanced');
 assert.deepEqual([h.sceneWidth,h.sceneHeight,h.bloomWidth,h.bloomHeight],[844,390,422,195]);
 assert.deepEqual([b.sceneWidth,b.sceneHeight,b.bloomWidth,b.bloomHeight],[633,293,211,98]);
 assert.equal(b.bloomStepY,2.1/147);
 assert.equal(h.bloomStepY,2.1/195);
 assert(b.bloomWidth*b.bloomHeight/(317*147)<.45);
 for(const [w,height] of [[1,1],[390,844],[2560,1440],[7680,4320]]){
  for(const mode of ['high','balanced']){
   const s=renderTargetSizes(w,height,mode);
   assert(Object.values(s).every(v=>Number.isFinite(v)&&v>0));
   assert(s.sceneWidth*s.sceneHeight<=1920*1080+3000);
  }
 }
}
console.log('PASS: unchanged high quality, bounded balanced bloom targets and UV blur radius');
{
 const {prismCurtainBeat}=require(process.argv[2]+'/duel.js');
 assert(prismCurtainBeat(.1).approach>.5);
 assert(prismCurtainBeat(.35).face>prismCurtainBeat(.1).face);
 assert(prismCurtainBeat(.63).face<.01);
 const e={id:99,kind:'slash',time:.36,preparedAt:0,x:0,y:height(0,0),z:0,combo:4,angle:0};
 for(let i=0;i<78;i++)assert(new WindGeometry().build(i/60,[e]).every(Number.isFinite));
}
console.log('PASS: descending prism curtain peaks at contact and clears on rebound');
{
 const {attackReturnScale}=require(process.argv[2]+'/animation.js');
 assert(attackReturnScale(-.06)===.28);
 assert(attackReturnScale(0)>.28&&attackReturnScale(0)<1);
 assert.equal(attackReturnScale(.14),1);
 for(const step of [1/120,1/60,1/30,.05]){
  const body=safe();
  body.attack();tick(body,30);body.attack();
  let guard=0;
  while(body.combo!==2&&guard++<120)body.update(step);
  assert.equal(body.combo,2);
  while(body.attackLeft>.055)body.update(step);
  body.stickY=-1;
  let frames=0;let started=false;
  while(body.attackLeft>0&&frames++<15){body.update(step);if(body.pace>0)started=true;}
  assert(started||body.pace>0);
  assert(body.movementRecoverAt>0);
  const x=body.x,z=body.z;
  for(let i=0;i<Math.ceil(.4/step);i++)body.update(step);
  assert.equal(body.combo,2);
  assert.equal(body.attackLeft,0);
  assert(!body.attackQueued);
  assert(Math.hypot(body.x-x,body.z-z)>1.3);
  assert(body.pace>4.5);
 }
 const body=safe();body.attack();tick(body,3);body.dash();
 assert.equal(body.movementRecoverAt,-5,'dash cancellation does not add a movement delay');
}
console.log('PASS: responsive movement ramp after two-hit release, no queued finisher or dash penalty');
{
 const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
 const enemies=safe().enemies;
 assert.equal(enemies.length,0);
 const body=new Game(),first=enemyMarkerSnapshot(body.enemies);
 assert.equal(first.enemyMarkers.length,7);
 body.enemies[0].x+=.1;
 assert.equal(enemyMarkerSnapshot(body.enemies).enemyMapKey,first.enemyMapKey);
 body.enemies[0].x+=.7;
 assert.notEqual(enemyMarkerSnapshot(body.enemies).enemyMapKey,first.enemyMapKey);
 body.enemies[0].hp=0;
 const next=enemyMarkerSnapshot(body.enemies);
 assert.equal(next.enemyMarkers.length,6);
 assert(!next.enemyMarkers.some(e=>e.id===0));
 assert(next.enemyMarkers.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.z)));
}
console.log('PASS: living spirit map markers track position, remove defeated enemies, and quantize idle updates');
const {dragCamera,DEFAULT_CAMERA_INVERTED}=require(process.argv[2]+'/camera-input.js');
assert.equal(DEFAULT_CAMERA_INVERTED,true);
const cam=dragCamera(0,.1,30,20,DEFAULT_CAMERA_INVERTED);
const reverse=dragCamera(0,.1,30,20,false);
assert(cam.yaw>0&&cam.pitch>.1&&reverse.yaw<0&&reverse.pitch<.1);
assert(Math.abs(cam.yaw+reverse.yaw)<1e-10);
assert(Math.abs(cam.pitch+reverse.pitch-.2)<1e-10);
assert.equal(dragCamera(0,.1,0,500,true).pitch,1.02);
assert.equal(dragCamera(0,.1,0,500,false).pitch,-.12);
console.log('PASS: new default camera drag both axes, old direction optional, pitch bounds');
const {bladeLighting,strikeAnticipationDim}=require(process.argv[2]+'/combat-light.js');
const light=bladeLighting(false,true,1),grand=bladeLighting(true,true,1);
assert(light.wash<grand.wash&&light.sceneDim<grand.sceneDim&&light.vignette<grand.vignette);
assert(light.local>.28&&grand.local===.62&&grand.sceneDim===.69);
assert.equal(strikeAnticipationDim(3,1),.66);assert.equal(strikeAnticipationDim(2,1),.15);
assert.deepEqual(bladeLighting(false,false,0),{wash:0,vignette:0,local:0,sceneDim:0});
console.log('PASS: mild light-attack grade, strong local illumination, unchanged grand attack envelope');
const {spiritHitTint}=require(process.argv[2]+'/combat-light.js');
assert.equal(spiritHitTint(-.001),0);
assert.equal(spiritHitTint(0),.24);
assert(spiritHitTint(.07)<.24&&spiritHitTint(.07)>0);
assert.equal(spiritHitTint(.125),0);
console.log('PASS: spirit material flash remains brief, bounded and transparent');
const {gateLinkBeat}=require(process.argv[2]+'/duel.js');
assert(gateLinkBeat(.235).power>.60&&gateLinkBeat(.67).power>.80);
assert(gateLinkBeat(.40).power<.12&&gateLinkBeat(1.05).power===0);
assert(gateLinkBeat(.67).width>gateLinkBeat(.40).width*2);
for(let i=0;i<120;i++){const b=gateLinkBeat(i/100);assert(Number.isFinite(b.power)&&b.power>=0&&b.power<=1&&b.width<=.27);}
console.log('PASS: choreographed short bridge pulses, fades between beats and bounded geometry');
{
 const {attackChainAt,attackDuration,attackImpactPhase}=require(process.argv[2]+'/animation.js');
 const {prepareAt}=require(process.argv[2]+'/duel.js');
 // Buffered attacks chain sooner, unbuffered attacks keep authored recovery.
 // Three important gate phases (including the closing flare) cannot be skipped.
 assert(attackChainAt(3)>prepareAt(3,0)+.902);
 for(const step of [1/120,1/60,1/30,.05]){
  const body=safe(),starts=[],hits=[];
  body.attack();starts.push(body.lastAttack);
  for(let i=1;i<=4;i++){
   const start=body.lastAttack;
   let guard=0;
   // An early tap specifically queues exactly one following move.
   if(i<4)body.attack();
   while(!body.attackHit&&guard++<120){body.update(step);assert.equal(body.combo,i);}
   assert(body.attackHit);
   hits.push(body.time-start);
   assert(body.time-start>=attackDuration(i)*attackImpactPhase(i)-1e-6);
   if(i<4){
    while(body.combo===i&&guard++<240)body.update(step);
    assert.equal(body.combo,i+1);
    starts.push(body.lastAttack);
    assert(body.lastAttack-start>=attackChainAt(i)-1e-6);
    assert(body.lastAttack-start<=attackChainAt(i)+step+1e-6);
   }else{
    while(body.attackLeft>0&&guard++<240)body.update(step);
   }
  }
  assert.equal(body.fxEvents.filter(e=>e.kind==='slash'&&e.combo===4).length,1);
  assert(!body.attackQueued);
  assert(starts[3]<2.31);
  const single=safe();single.attack();while(single.attackLeft>0)single.update(step);
  assert(single.time>=attackDuration(1)-1e-6);
  assert.equal(single.combo,1);
  assert.equal(single.fxEvents.filter(e=>e.kind==='slash').length,1);
  const late=safe();late.attack();
  while(late.time<attackChainAt(1)+.015)late.update(step);
  assert(late.attackHit&&late.attackLeft>0);
  const pressed=late.time;late.attack();late.update(step);
  assert.equal(late.combo,2);assert(late.lastAttack-pressed<=step+1e-6);
  const interrupted=safe();interrupted.attack();interrupted.attack();interrupted.update(step);interrupted.dash();
  for(let j=0;j<Math.ceil(.9/step);j++)interrupted.update(step);
  assert.equal(interrupted.combo,1);assert(!interrupted.attackQueued);
  assert(!interrupted.fxEvents.some(e=>e.kind==='slash'));
 }
}
console.log('PASS: responsive buffered follow-through chaining, same hit thresholds, gate closure, single release and dash cancel at 4 step sizes');
{
 const {gateBeat,apertureAccents,gateTransitBeat}=require(process.argv[2]+'/duel.js');
 assert(gateBeat(.14).open>.9&&gateBeat(.14).spread>4.5,'first flare already exposes both gates');
 assert(apertureAccents(.14).left>.95&&apertureAccents(.14).right>.65);
 assert(apertureAccents(.235).right>.9&&apertureAccents(.235).left<.2);
 assert(apertureAccents(.504).left>.85&&apertureAccents(.504).right<.2);
 assert(apertureAccents(.67).right>.95);
 assert(apertureAccents(.902).left>.8&&apertureAccents(.902).right>.8);
 assert(gateTransitBeat(.228).head>gateTransitBeat(.17).head);
 assert(gateTransitBeat(.49).head<gateTransitBeat(.43).head);
 assert(gateTransitBeat(.64).head>gateTransitBeat(.57).head);
 assert.equal(gateTransitBeat(.35).power,0);assert.equal(gateTransitBeat(1.05).power,0);
 const e={id:110,kind:'slash',combo:3,time:.492,preparedAt:0,x:0,y:height(0,0),z:0,angle:0};
 for(let i=0;i<70;i++){
  const m=new WindGeometry().build(i/60,[e]);
  assert(m.every(Number.isFinite));
  assert(m.length<500000);
 }
}
console.log('PASS: early open apertures, five opposing accents and three travelling link fronts, bounded and finite');
{
 const {sealGroundField,sealFieldBeat}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const e={id:101,kind:'skillburst',time:0,x:0,y:height(0,0),z:0,angle:0,combo:0};
 assert(sealFieldBeat(.15).radius>sealFieldBeat(.04).radius);
 assert(sealFieldBeat(.12).edge>.9&&sealFieldBeat(.15).shards>.8);
 assert(sealFieldBeat(.50).shards===0&&sealFieldBeat(.68).edge===0);
 for(const origin of [e,{...e,x:3,y:height(3,8),z:8},{...e,y:e.y+5}]){
  for(let i=0;i<45;i++){
   const m=new Mesh();sealGroundField(m,origin,i/60);
   // Mesh final data is checked through the normal complete geometry path.
   const data=new WindGeometry().build(i/60,[origin]);
   assert(data.every(Number.isFinite)&&data.length<700000);
  }
 }
}
console.log('PASS: short expanding world seal field and corner curtains, bounded terrain/elevated geometry and expiry');
{
 const {drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const combo of [1,2])for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const e={id:112,kind:'slash',combo,time:0,x:2,y:height(2,3),z:3,angle};
  const m=new Mesh();
  for(let i=0;i<45;i++){
   m.clear();drawStroke(m,e,i/60);
   const data=m.finish();
   assert(data.every(Number.isFinite)&&data.length<180000);
   if(i===12)assert(data.length>1000,'visible primary pressure face');
   if(i===44)assert.equal(data.length,0,'both arcs expire');
   for(let j=6;j<data.length;j+=7)assert(data[j]>=0&&data[j]<=1);
  }
 }
}
console.log('PASS: two directional tapered pressure faces, finite bounded geometry and expiry');
{
 const count=(g,k)=>g.fxEvents.filter(e=>e.kind===k).length;
 for(const dt of [1/120,1/60,1/30,.05]){
  for(const [cast,left,impact] of [['skill','skillLeft','skillburst'],['heavyAttack','heavyLeft','heavystrike']]){
   const g=safe();g[cast]();
   while(g[left]>.26)g.update(dt);
   assert.equal(count(g,impact),1);
   const tapped=g.time,remaining=g[left];
   g.pressAttack();g.releaseAttack();
   g.pressAttack();g.releaseAttack(); // duplicate taps still buffer once.
   assert.equal(g.attackLeft,0);
   while(g[left]>0){g.update(dt);if(g[left]>0)assert.equal(g.attackLeft,0);}
   assert(g.attackLeft>0&&g.lastAttack>=tapped+remaining-1e-6&&g.lastAttack<=tapped+remaining+dt+1e-6);
   for(let i=0;i<Math.ceil(1.2/dt);i++)g.update(dt);
   assert.equal(count(g,'slash'),1);assert.equal(count(g,impact),1);assert.equal(g.charge,0);
   const early=safe();early[cast]();early.attack();
   for(let i=0;i<Math.ceil(2/dt);i++)early.update(dt);
   assert.equal(count(early,'slash'),0);
   const cancel=safe();cancel[cast]();while(cancel[left]>.26)cancel.update(dt);
   cancel.attack();cancel.clear();
   for(let i=0;i<Math.ceil(2/dt);i++)cancel.update(dt);
   assert.equal(count(cancel,'slash'),0);
   const respawn=safe();respawn[cast]();while(respawn[left]>.26)respawn.update(dt);
   respawn.attack();respawn.respawn();for(let i=0;i<Math.ceil(1/dt);i++)respawn.update(dt);
   assert.equal(count(respawn,'slash'),0);
  }
  const landing=safe();landing.jump();for(let i=0;i<Math.ceil(.20/dt);i++)landing.update(dt);
  landing.attack();assert(landing.plungeActive);
  for(let i=0;landing.plungeActive&&i<Math.ceil(2/dt);i++)landing.update(dt);
  assert(!landing.plungeActive&&count(landing,'plunge')===1);
  landing.attack();assert.equal(landing.attackLeft,0);
  while(landing.time-landing.plungeLandAt<.25)landing.update(dt);
  assert(landing.attackLeft>0);
  for(let i=0;i<Math.ceil(1/dt);i++)landing.update(dt);
  assert.equal(count(landing,'slash'),1);assert.equal(count(landing,'plunge'),1);
  const cancelLanding=safe();cancelLanding.plungeLandAt=cancelLanding.time;
  cancelLanding.attack();cancelLanding.dash();for(let i=0;i<Math.ceil(1/dt);i++)cancelLanding.update(dt);
  assert.equal(count(cancelLanding,'slash'),0);
 }
}
console.log('PASS: late special/landing taps execute once on recovery, early taps ignored, clear/respawn/dash cancel at 4 step sizes');
{
 for(const cast of ['skill','heavyAttack']){
  const g=new Game(),e=g.enemies[0];g.enemies=[e];
  g.x=e.x;g.z=e.z+1.5;g.y=height(g.x,g.z);e.stun=8;
  g[cast]();
  const left=cast==='skill'?'skillLeft':'heavyLeft';
  while(g[left]>.26)g.update(1/60);
  assert.equal(e.hp,1);assert.equal(g.charge,1);
  g.attack();assert.equal(e.hp,1);
  while(g[left]>0)g.update(1/60);
  assert.equal(e.hp,1,'follow-up does not hit on begin');
  while(!g.attackHit)g.update(1/60);
  assert.equal(e.hp,0);assert.equal(g.charge,2);assert.equal(g.defeated,1);
  tick(g,80);assert.equal(g.fxEvents.filter(e=>e.kind==='slash').length,1);assert.equal(g.charge,2);
 }
}
console.log('PASS: buffered normal attack deals exactly its existing damage after each special');
{
 const {recallVortexBeat,recallCrest}=require(process.argv[2]+'/dive.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const n of [1,2,3]){
  for(let k=0;k<n;k++){
   const start=.035+.048*k;
   assert.equal(recallVortexBeat(n,k,start-.001).power,0);
   assert(recallVortexBeat(n,k,start+.09).power>.95);
   assert(recallVortexBeat(n,k,start+.26).radius>recallVortexBeat(n,k,start+.08).radius);
   assert.equal(recallVortexBeat(n,k,start+.47).power,0);
  }
  for(const [x,z,y] of [[-6,10,height(-6,10)],[3,8,height(3,8)+5]]){
   const e={id:113,kind:'recallburst',variant:n,time:0,x,y,z,angle:.7,combo:0};
   const m=new Mesh();
   for(let i=0;i<80;i++){
    m.clear();recallCrest(m,e,i/60);
    const data=m.finish();
    assert(data.length<300000&&data.every(Number.isFinite));
    for(let j=6;j<data.length;j+=7)assert(data[j]>=0&&data[j]<=1);
    if(i===32)assert(data.length>1000);
    if(i===79)assert.equal(data.length,0);
   }
  }
 }
}
console.log('PASS: independent staggered recall rings for 1-3 swords, bounded expansion and expiry at ground/elevation');
{
 const {sealCastCue}=require(process.argv[2]+'/animation.js');
 const start=sealCastCue(0),prep=sealCastCue(.39),hit=sealCastCue(.63),last=sealCastCue(1.28);
 assert.equal(start.weight,0);assert.equal(last.weight,0);assert.equal(last.lift,0);
 assert(prep.gather>.9&&prep.elevation>1&&prep.lift>.55);
 assert(hit.release>.99&&hit.elevation<0&&hit.lift>.75);
 assert(sealCastCue(.90).lift<.45&&sealCastCue(.90).recoil>0);
 let old=start;
 for(let i=1;i<=128;i++){
  const p=sealCastCue(i/100);
  assert(Object.values(p).every(Number.isFinite));
  assert(p.weight>=0&&p.weight<=1&&p.lift>=0&&p.lift<=.82);
  assert(Math.abs(p.lift-old.lift)<.06&&Math.abs(p.yaw-old.yaw)<.12);
  old=p;
 }
}
console.log('PASS: seal gesture raises, releases at actual .63s hit, and settles continuously');
{
 const {sealFragmentPose,sealFragments}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const [x,z,y] of [[-6,10,height(-6,10)],[3,8,height(3,8)+5]]){
  const e={id:117,kind:'skill',time:0,x,y,z,angle:.7,combo:0};
  for(let i=0;i<10;i++){
   const a=sealFragmentPose(e,.4,i),b=sealFragmentPose(e,.61,i),c=sealFragmentPose(e,1.05,i);
   assert(a.r>0&&b.r>0&&b.point.every(Number.isFinite));
   assert(Math.hypot(c.point[0]-x,c.point[2]-z)>Math.hypot(b.point[0]-x,b.point[2]-z));
   assert.equal(sealFragmentPose(e,1.25,i).r,0);
  }
  for(let i=0;i<80;i++){
   const solid=new Mesh(),overlay=new Mesh();sealFragments(solid,overlay,e,i/60);
   assert(solid.finish().every(Number.isFinite)&&overlay.finish().every(Number.isFinite));
   assert(solid.finish().length<10000&&overlay.finish().length<60000);
   if(i===32)assert(solid.finish().length>1000);
   if(i===79)assert.equal(solid.finish().length,0);
  }
 }
}
console.log('PASS: target-world solid seal fragments, bounded lift and radial release, ground/elevated expiry');
{
 const {prismRefractionBeat,validPrismProjection}=require(process.argv[2]+'/combat-light.js');
 assert.equal(prismRefractionBeat(.34).strength,0);
 assert(prismRefractionBeat(.45).strength>.035);
 assert(prismRefractionBeat(.70).radius>prismRefractionBeat(.45).radius);
 assert.equal(prismRefractionBeat(.84).strength,0);
 assert(validPrismProjection([[.5,.15],[.9,.45],[.5,.62],[.1,.45]]));
 assert(validPrismProjection([[.5,.62],[.9,.45],[.5,.15],[.1,.45]]));
 assert(!validPrismProjection([[.1,.1],[.2,.2],[.3,.3],[.4,.4]]));
 assert(!validPrismProjection([[.1,.1],[.9,.9],[.1,.9],[.9,.1]]));
 assert(!validPrismProjection([[.1,.1],[.9,.9],[NaN,.9],[.9,.1]]));
 for(let i=0;i<120;i++){const p=prismRefractionBeat(i/100);assert(Object.values(p).every(Number.isFinite)&&p.strength>=0&&p.strength<=.038);}
}
console.log('PASS: fourth-strike bounded square pressure front, rejects degenerate projected edges');
{
 const {chargedThrustCue}=require(process.argv[2]+'/animation.js');
 const start=chargedThrustCue(0),prep=chargedThrustCue(.27),hit=chargedThrustCue(.525),last=chargedThrustCue(1.05);
 assert.equal(start.weight,0);assert.equal(last.weight,0);assert.equal(last.lift,0);
 assert(prep.wind>.95&&prep.yaw<-.65&&prep.bearing>1.5);
 assert(hit.release>.99&&Math.abs(hit.bearing)<.1&&hit.lunge>.98&&hit.lean>.22&&hit.lean<.32);
 assert(chargedThrustCue(.65).follow>.95);
 let prev=start;
 for(let i=1;i<=105;i++){
  const p=chargedThrustCue(i/100);
  assert(Object.values(p).every(Number.isFinite));
  assert(p.weight>=0&&p.weight<=1&&p.lift>=0&&p.lift<=.46);
  assert(Math.abs(p.yaw-prev.yaw)<.12&&Math.abs(p.bearing-prev.bearing)<.15);
  prev=p;
 }
}
console.log('PASS: charged thrust anticipates, aims at actual hit .525s and recovers continuously');
{
 const {chargedThrustCue:f}=require(process.argv[2]+'/animation.js');
 assert(f(.23).gatherFloat>.99&&f(.27).lift>.28&&f(.27).suspension===0);
 assert(f(.525).lift>.35&&f(.65).lift>.30&&f(.95).gatherFloat===0);
 for(let i=0;i<105;i++){const a=f(i/100),b=f((i+1)/100);assert(a.gatherFloat>=0&&a.gatherFloat<=1&&Math.abs(a.lift-b.lift)<.035);}
}
console.log('PASS: charged hovering draw starts before the cut and hands off continuously into suspension');
{
 const {chargedWakeBeat,chargedWake}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const e={id:123,kind:'heavystrike',time:0,x:3,y:height(3,8),z:8,angle:.7,combo:0};
 for(let k=0;k<2;k++){
  const a=chargedWakeBeat(.18,k),b=chargedWakeBeat(.42,k),c=chargedWakeBeat(.72,k);
  assert(a.fade>.25&&b.r>a.r&&b.r<4.5&&c.fade===0);
 }
 for(const elevation of [0,5]){
  const event={...e,y:e.y+elevation};
  for(let i=0;i<=72;i+=3){
   const m=new Mesh();chargedWake(m,event,i/100);
   assert(m.finish().every(Number.isFinite));
   assert(i===0||i===72?m.finish().length===0:m.finish().length<=60000);
  }
 }
}
console.log('PASS: charged pressure wake expands in two staggered tails, finite geometry, ground/elevated expiry');
{
 const {attackChainAt}=require(process.argv[2]+'/animation.js');
 const count=(g,k)=>g.fxEvents.filter(e=>e.kind===k).length;
 for(const dt of [1/120,1/60,1/30,.05]){
  for(const combo of [1,2,3,4]){
   const g=safe();
   if(combo>1){g.combo=combo-1;g.lastAttack=g.time-.1;}
   g.attack();assert.equal(g.combo,combo);const start=g.lastAttack;
   g.heavyAttack();g.heavyAttack();assert(g.heavyQueued&&!g.heavyLeft);
   for(let i=0;!g.heavyLeft&&i<Math.ceil(1.5/dt);i++){
    g.update(dt);if(g.time-start<attackChainAt(combo)-1e-6)assert.equal(g.heavyLeft,0);
   }
   assert(g.heavyLeft>0&&g.attackLeft===0&&g.attackHit);
   assert(g.time-start>=attackChainAt(combo)-1e-6&&g.time-start<=attackChainAt(combo)+dt+1e-6);
   assert.equal(count(g,'slash'),1);assert.equal(count(g,'heavy'),1);
   const begin=g.time;
   for(let i=0;!g.heavyHit&&i<Math.ceil(1.2/dt);i++)g.update(dt);assert(g.heavyHit);
   assert(g.time-begin>=.525-1e-6&&g.time-begin<=.525+dt+1e-6);
   assert.equal(count(g,'heavystrike'),1);assert.equal(g.charge,0);
  }
  const cancel=safe();cancel.attack();cancel.heavyAttack();cancel.dash();
  for(let i=0;i<Math.ceil(2/dt);i++)cancel.update(dt);
  assert.equal(count(cancel,'heavystrike'),0);
  const hold=safe();hold.pressAttack();
  for(let i=0;i<Math.ceil(.40/dt);i++)hold.update(dt);
  hold.releaseAttack();
  for(let i=0;!hold.heavyHit&&i<Math.ceil(2/dt);i++)hold.update(dt);assert(hold.heavyHit);
  assert.equal(count(hold,'heavystrike'),1);
 }
 const g=new Game(),e=g.enemies[0];g.enemies=[e];g.x=e.x;g.z=e.z+2.8;g.y=height(g.x,g.z);e.stun=12;
 g.attack();g.heavyAttack();for(let i=0;!g.heavyLeft&&i<100;i++)g.update(1/60);assert(g.heavyLeft);
 assert.equal(e.hp,2);assert.equal(g.charge,1);
 for(let i=0;!g.heavyHit&&i<100;i++)g.update(1/60);assert(g.heavyHit);
 assert.equal(e.hp,0);assert.equal(g.charge,2);assert.equal(g.defeated,1);
}
console.log('PASS: queued charged strike follows all four hit-safe chain windows, duplicate/hold/dash and actual damage at four step sizes');
{
 const dur=attackDuration(4),impact=attackCue(4,dur*.59),hold=attackCue(4,dur*.76),release=attackCue(4,dur);
 assert(impact.lift>.76&&impact.lean<.4&&impact.settle===0);
 assert(hold.lift>.5&&hold.elevation>.8&&hold.settle===0);
 assert(release.lift>.20&&release.guide>.95);
 assert(attackCue(4,dur+.27).lift<release.lift&&attackCue(4,dur+.60).lift===0);
 const chain=new CombatAnimator();let prev=0,maxDelta=0;
 for(let i=0;i<95;i++){
  const t=i/120;
  const p=chain.sample(t,0,4,false);
  maxDelta=Math.max(maxDelta,Math.abs(p.lift-prev));prev=p.lift;
 }
 for(let i=95;i<170;i++){
  const p=chain.sample(i/120,95/120,1,false);
  maxDelta=Math.max(maxDelta,Math.abs(p.lift-prev));prev=p.lift;
 }
 assert(maxDelta<.20,'no abrupt height snap at fourth-to-first transition');
}
console.log('PASS: fourth-strike suspension, upright release, gradual landing and early chain blend');
{
 const {prismReboundBeat,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(prismReboundBeat(.425).power,0);
 assert(prismReboundBeat(.54).power>.95);
 assert(prismReboundBeat(.72).height>prismReboundBeat(.54).height+2);
 assert.equal(prismReboundBeat(.97).power,0);
 for(const elevation of [0,6]){
  const e={id:201,kind:'slash',combo:4,time:0,preparedAt:0,x:3,z:8,y:height(3,8)+elevation,angle:.61};
  let last=0;
  for(let i=0;i<120;i++){
   const cue=prismReboundBeat(i/100);assert(cue.height>=last-1e-6&&cue.height<=5.06&&cue.power>=0&&cue.power<=1);last=cue.height;
   const m=new Mesh();drawStroke(m,e,i/100);
   assert(m.finish().every(Number.isFinite)&&m.finish().length<250000);
   if(i>=118)assert.equal(m.finish().length,0);
  }
 }
}
console.log('PASS: closed prism rebound ascends, fades and respects ground/elevated placement');
{
 const {secondReturnBeat,secondReturnLoop}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(secondReturnBeat(.05).power,0);
 assert(secondReturnBeat(.19).head>.9&&secondReturnBeat(.19).power>.95);
 assert(secondReturnBeat(.36).tail>.5&&secondReturnBeat(.36).radius>secondReturnBeat(.19).radius);
 assert.equal(secondReturnBeat(.48).power,0);
 for(const elevation of [0,5]){
  const e={id:202,kind:'slash',combo:2,time:0,x:3,z:8,y:height(3,8)+elevation,angle:.61};
  for(let i=0;i<=48;i++){
   const m=new Mesh();secondReturnLoop(m,e,i/100);
   const v=m.finish();assert(v.every(Number.isFinite)&&v.length<50000);
   if(i===18)assert(v.length>1000);
   if(i===0||i===48)assert.equal(v.length,0);
  }
 }
}
console.log('PASS: second crossing follow-through curls, unthreads and expires in world space');
{
 const {plungeNeedleBeat}=require(process.argv[2]+'/dive.js');
 for(const offset of [-.7,-2,-5,-9,0]){
  const a=plungeNeedleBeat(.17,offset),b=plungeNeedleBeat(.30,offset);
  assert(b.bottom<a.bottom&&b.length>a.length&&b.length<3.64);
  assert.equal(plungeNeedleBeat(.14,offset).power,0);
  assert.equal(plungeNeedleBeat(.48,offset).power,0);
  for(let i=0;i<53;i++)assert(Object.values(plungeNeedleBeat(i/100,offset)).every(Number.isFinite));
 }
}
console.log('PASS: descending needle has bounded travelling front, retracting power and finite length');
{
 const {launchGlyphBeat,launchGlyphs}=require(process.argv[2]+'/dive.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const j=safe();j.x=2;j.z=4;j.y=height(2,4);j.face=.7;
 const origin=[j.x,j.y,j.z];j.jump();
 assert.deepEqual(j.jumpOrigin,origin);assert.equal(j.jumpFace,.7);
 j.x+=.12;j.face=1.2;j.jump();assert.deepEqual(j.jumpOrigin,origin);assert.equal(j.jumpFace,.7);
 assert.equal(j.fxEvents.length,0);
 j.respawn();assert(j.jumpAt<0);
 for(let k=0;k<3;k++){
  const a=launchGlyphBeat(.19,k),b=launchGlyphBeat(.31,k);
  assert(a.power>0&&b.height>=a.height&&b.r>=a.r);
 }
 for(const elevation of [0,5]){
  for(let i=0;i<=56;i++){
   const m=new Mesh();launchGlyphs(m,[2,height(2,4)+elevation,4],.7,i/100);
   const v=m.finish();assert(v.every(Number.isFinite)&&v.length<15000);
   if(i===19)assert(v.length>1000);
   if(i===0||i===56)assert.equal(v.length,0);
  }
 }
}
console.log('PASS: launch glyphs originate at accepted jump, independent of movement, no damage event and bounded expiry');
{
 const count=(g,k)=>g.fxEvents.filter(e=>e.kind===k).length;
 for(const dt of [1/120,1/60,1/30,.05]){
  for(const [first,firstLeft,firstImpact,second,secondLeft,secondImpact] of [
    ['skill','skillLeft','skillburst','heavyAttack','heavyLeft','heavystrike'],
    ['heavyAttack','heavyLeft','heavystrike','skill','skillLeft','skillburst']
  ]){
   const g=safe();g[first]();g[second]();
   while(g[firstLeft]>.26)g.update(dt);
   assert.equal(count(g,firstImpact),1);assert.equal(g[secondLeft],0);
   g[second]();g[second]();const tap=g.time,remaining=g[firstLeft];
   while(g[firstLeft]>0){g.update(dt);if(g[firstLeft]>0)assert.equal(g[secondLeft],0);}
   assert(g[secondLeft]>0&&g.time>=tap+remaining-1e-6&&g.time<=tap+remaining+dt+1e-6);
   for(let i=0;i<Math.ceil(.86/dt);i++)g.update(dt);
   assert.equal(count(g,secondImpact),1);assert.equal(g.charge,0);
   const clear=safe();clear[first]();while(clear[firstLeft]>.26)clear.update(dt);clear[second]();clear.clear();
   for(let i=0;i<Math.ceil(1.7/dt);i++)clear.update(dt);
   assert.equal(count(clear,secondImpact),0);
   const early=safe();early[first]();early[second]();
   for(let i=0;i<Math.ceil(2/dt);i++)early.update(dt);
   assert.equal(count(early,secondImpact),0);
   const blocked=safe();blocked[first]();while(blocked[firstLeft]>.26)blocked.update(dt);
   blocked[second==='skill'?'skillCooldown':'heavyCooldown']=.4;
   blocked[second]();for(let i=0;i<Math.ceil(2/dt);i++)blocked.update(dt);
   assert.equal(count(blocked,secondImpact),0);
   const override=safe();override[first]();while(override[firstLeft]>.26)override.update(dt);
   override[second]();override.attack();while(override[firstLeft]>0)override.update(dt);
   assert(override.attackLeft>0);assert.equal(override[secondLeft],0);
   const reset=safe();reset[first]();while(reset[firstLeft]>.26)reset.update(dt);reset[second]();reset.respawn();
   for(let i=0;i<Math.ceil(1.5/dt);i++)reset.update(dt);
   assert.equal(count(reset,secondImpact),0);
  }
 }
 for(const [first,firstLeft,second,secondLeft] of [['skill','skillLeft','heavyAttack','heavyLeft'],['heavyAttack','heavyLeft','skill','skillLeft']]){
  const g=new Game(),e=g.enemies[0];g.enemies=[e];g.x=e.x;g.z=e.z+2.2;g.y=height(g.x,g.z);e.stun=12;
  g[first]();while(g[firstLeft]>.26)g.update(1/60);assert.equal(e.hp,1);assert.equal(g.charge,1);
  g[second]();while(g[firstLeft]>0)g.update(1/60);assert(g[secondLeft]>0);assert.equal(e.hp,1);
  tick(g,42);assert.equal(e.hp,0);assert.equal(g.charge,2);assert.equal(g.defeated,1);
 }
}
console.log('PASS: reciprocal late skill/charged buffering at four step sizes, last tap wins, early/cooldown/clear/reset and actual damage');
{
 const count=(g,k)=>g.fxEvents.filter(e=>e.kind===k).length;
 for(const dt of [1/120,1/60,1/30,.05]){
  for(const [first,left] of [['skill','skillLeft'],['heavyAttack','heavyLeft']]){
   const g=safe();g.charge=3;g[first]();g.ultimate();assert.equal(g.queuedAction,null);
   while(g[left]>.26)g.update(dt);
   g.ultimate();g.ultimate();assert.equal(g.queuedAction,'ultimate');assert.equal(g.charge,3);assert.equal(g.ultimateLeft,0);
   const at=g.time,remaining=g[left];
   while(g[left]>0){g.update(dt);if(g[left]>0)assert.equal(g.charge,3);}
   assert(g.ultimateLeft>0&&g.time>=at+remaining-1e-6&&g.time<=at+remaining+dt+1e-6);
   assert.equal(g.queuedAction,null);assert.equal(g.charge,0);assert.equal(count(g,'ultimate'),1);
   const wait=safe();wait.charge=2;wait[first]();while(wait[left]>.26)wait.update(dt);wait.ultimate();
   assert.equal(wait.queuedAction,null);while(wait[left]>0)wait.update(dt);assert.equal(wait.ultimateLeft,0);
   const clear=safe();clear.charge=3;clear[first]();while(clear[left]>.26)clear.update(dt);clear.ultimate();clear.clear();
   while(clear[left]>0)clear.update(dt);assert.equal(clear.charge,3);assert.equal(clear.ultimateLeft,0);assert.equal(clear.queuedAction,null);
   const override=safe();override.charge=3;override[first]();while(override[left]>.26)override.update(dt);override.ultimate();override.attack();
   assert.equal(override.queuedAction,'normal');while(override[left]>0)override.update(dt);assert(override.attackLeft>0);assert.equal(override.charge,3);
  }
 }
 const counter=safe();counter.charge=3;counter.heavyLeft=.20;counter.heavyHit=true;counter.counterMode=true;counter.ultimate();
 assert.equal(counter.queuedAction,null);
}
console.log('PASS: late deliberate ultimate retains charge until actual cast, four step sizes, clear/override/insufficient charge/counter');
{
 const {recallChargeBeat}=require(process.argv[2]+'/dive.js');
 const shadow={...sampleEvent,kind:'shadow',time:0,x:2,y:height(2,4),z:4,variant:0};
 const pull={age:.20,x:2,z:5};
 assert(recallChargeBeat(shadow,2,pull).power>.8);
 assert.equal(recallChargeBeat(shadow,2,{...pull,x:20}).power,0);
 assert.equal(recallChargeBeat(shadow,2,{...pull,age:0}).power,0);
 assert.equal(recallChargeBeat(shadow,9,pull).power,0);
 assert.equal(recallChargeBeat(shadow,2).power,0);
 assert(recallChargeBeat(shadow,2,{...pull,age:.25}).head>recallChargeBeat(shadow,2,pull).head);
 const geom=c=>Array.from(new WindGeometry().build(2,[shadow],1,undefined,undefined,undefined,undefined,c));
 assert.deepEqual(geom(undefined),geom({...pull,x:20}));
 assert(geom(pull).length>geom(undefined).length);
 for(const variant of [0,1,2])for(let i=0;i<60;i++){
  const m=new WindGeometry().build(2,[{...shadow,variant}],1,undefined,undefined,undefined,undefined,{...pull,age:i/100});
  assert(m.every(Number.isFinite));
 }
}
console.log('PASS: recall charge only during active dive, inside reach and before expiry, bounded geometry');
{
 const {recallDepartureBeat,recallShadow}=require(process.argv[2]+'/dive.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(recallDepartureBeat(-.08).opacity,1);
 assert.equal(recallDepartureBeat(0).lift,0);
 assert(recallDepartureBeat(.044).opacity>0&&recallDepartureBeat(.044).opacity<1);
 assert.equal(recallDepartureBeat(.088).opacity,0);
 for(const variant of [0,1,2]){
  const e={...sampleEvent,kind:'recall',x:2,z:4,y:height(2,4),time:2,angle:.6,variant,target:[4,height(4,4),4],shadowOrigin:{time:1,angle:1.75}};
  const m=new Mesh();recallShadow(m,e,2);assert(m.finish().length>0);
  for(let i=0;i<60;i++)assert(new WindGeometry().build(2+i/100,[e]).every(Number.isFinite));
 }
 const g=safe();g.skill();tick(g,85);
 const source=g.fxEvents.find(e=>e.kind==='shadow');assert(source);
 g.jump();tick(g,25);g.attack();while(g.plungeActive)tick(g,1);
 const recall=g.fxEvents.find(e=>e.kind==='recall');assert(recall);
 assert.deepEqual(recall.shadowOrigin,{time:source.time,angle:source.angle});
 assert.equal(g.fxEvents.filter(e=>e.kind==='shadow').length,0);
}
console.log('PASS: staggered recall retains exact source metadata, renders from first frame, blends and expires without changing logical recall');
{
 const {recallFinishCue}=require(process.argv[2]+'/animation.js');
 assert.equal(recallFinishCue(.3,0,0).weight,0);
 assert.equal(recallFinishCue(.3,3,2).weight,0);
 assert.equal(recallFinishCue(-.01,3,0).weight,0);
 assert.equal(recallFinishCue(.67,3,0).weight,0);
 assert(recallFinishCue(.3,3,0).weight>.95);
 assert(recallFinishCue(.3,3,0).open>recallFinishCue(.15,3,0).open);
 for(let n=0;n<4;n++)for(let i=0;i<80;i++)for(const pace of [0,.5,1.8,8]){
  const c=recallFinishCue(i/100,n,pace);assert(Object.values(c).every(x=>Number.isFinite(x)&&x>=0&&x<=1));
 }
}
console.log('PASS: recall finish follows the actual landing, opens smoothly, fades for movement and expires');
{
 const count=(g,k)=>g.fxEvents.filter(e=>e.kind===k).length;
 for(const dt of [1/120,1/60,1/30,.05]){
  for(const [first,left,impact] of [['skill','skillLeft','skillburst'],['heavyAttack','heavyLeft','heavystrike']]){
   for(const action of ['jump','dash']){
    const g=safe();g[first]();g[action]();assert.equal(g.queuedAction,null);
    while(g[left]>.26)g.update(dt);
    assert.equal(count(g,impact),1);
    const tap=g.time,remaining=g[left];g[action]();g[action]();assert.equal(g.queuedAction,action);
    assert(!g.air&&g.dashLeft===0);
    while(g[left]>0){g.update(dt);if(g[left]>0)assert(!g.air&&g.dashLeft===0);}
    assert(g.time>=tap+remaining-1e-6&&g.time<=tap+remaining+dt+1e-6);assert.equal(g.queuedAction,null);
    if(action==='jump'){assert(g.air&&g.vy>0&&g.jumpAt===g.time);assert(g.jumpOrigin.every(Number.isFinite));}
    else {assert(g.dashLeft>0&&g.dashCooldown>0);assert.equal(count(g,'dash'),1);}
    const executed=g.jumpAt;
    for(let i=0;i<Math.ceil(1.7/dt);i++)g.update(dt);
    if(action==='jump')assert.equal(g.jumpAt,executed);
    else assert(g.dashLeft===0);
    const clear=safe();clear[first]();while(clear[left]>.26)clear.update(dt);clear[action]();clear.clear();
    while(clear[left]>0)clear.update(dt);assert(!clear.air&&clear.dashLeft===0);
    const reset=safe();reset[first]();while(reset[left]>.26)reset.update(dt);reset[action]();reset.respawn();reset.update(dt);
    assert.equal(reset.queuedAction,null);assert(!reset.air&&reset.dashLeft===0);
    const earlier=safe();earlier[first]();earlier[action]();while(earlier[left]>0)earlier.update(dt);assert(!earlier.air&&earlier.dashLeft===0);
   }
  }
  const override=safe();override.skill();while(override.skillLeft>.26)override.update(dt);override.jump();override.dash();
  assert.equal(override.queuedAction,'dash');while(override.skillLeft>0)override.update(dt);assert(override.dashLeft>0&&!override.air);
  const blocked=safe();blocked.skill();while(blocked.skillLeft>.26)blocked.update(dt);blocked.dashCooldown=.6;blocked.dash();
  assert.equal(blocked.queuedAction,null);while(blocked.skillLeft>0)blocked.update(dt);assert.equal(blocked.dashLeft,0);
  const airborne=safe();airborne.skill();while(airborne.skillLeft>.26)airborne.update(dt);airborne.air=true;airborne.y+=3;airborne.jump();
  assert.equal(airborne.queuedAction,null);
 }
 const g=new Game(),e=g.enemies[0];g.enemies=[e];g.x=e.x;g.z=e.z+2.6;g.y=height(g.x,g.z);e.stun=12;
 g.skill();while(g.skillLeft>.26)g.update(1/60);assert.equal(e.hp,1);assert.equal(g.charge,1);
 g.jump();while(g.skillLeft>0)g.update(1/60);assert(g.air);tick(g,28);g.attack();while(g.plungeActive)tick(g,1);
 assert.equal(e.hp,0);assert.equal(g.defeated,1);assert.equal(g.charge,2);assert.equal(count(g,'recall'),1);
}
console.log('PASS: late jump/dash at four time steps, no premature or repeat mobility, last valid input, restrictions, reset and real recall hit');
{
 const {chargedGatherBeat}=require(process.argv[2]+'/effects.js');
 const a=chargedGatherBeat(.13),b=chargedGatherBeat(.32);
 assert(a.r>b.r&&b.power>0);assert.equal(chargedGatherBeat(0).power,0);assert.equal(chargedGatherBeat(.53).power,0);
 for(let i=0;i<60;i++)for(const elevation of [0,5]){
  const e={...sampleEvent,kind:'heavy',x:3,z:2,y:height(3,2)+elevation,time:0};
  const d=new WindGeometry().build(i/100,[e]);assert(d.every(Number.isFinite));
 }
}
console.log('PASS: contracting charged arcs remain finite, peak before impact and expire');
{
 const {riftApertureBeat}=require(process.argv[2]+'/rift.js');
 assert.equal(riftApertureBeat(.03).power,0);assert(riftApertureBeat(.17).power>.9);
 assert.equal(riftApertureBeat(.43).power,0);
 assert(riftApertureBeat(.18).radius>riftApertureBeat(.08).radius);
 for(const e of [groundCast,onSky])for(let i=0;i<120;i++){
  const t=i/120,b=riftApertureBeat(t);
  assert(Object.values(b).every(Number.isFinite));
  if(b.power>0)assert(riftBeat(t).front>b.d);
  assert(new WindGeometry().build(t,[e]).every(Number.isFinite));
 }
}
console.log('PASS: aperture second pulse is triggered only after actual front arrives, extends and fades; ground/elevated geometry finite');
{
 const {lightLegPose}=require(process.argv[2]+'/animation.js');
 const a=lightLegPose(1,.48),b=lightLegPose(2,.47);
 assert(a.rightKnee<a.leftKnee-.45&&b.leftKnee<b.rightKnee-.45);
 // A long, pointed trailing leg at each release, rather than both feet tucked.
 for(const phase of [.48,.54,.60]){
  const first=lightLegPose(1,phase),second=lightLegPose(2,phase);
  assert(first.rightKnee<.10&&first.rightAnkle>.15);
  assert(second.leftKnee<.10&&second.leftAnkle>.15);
  assert(first.leftKnee>.45&&second.rightKnee>.45);
 }

 assert.equal(lightLegPose(3,.5).legBlend,0);assert.equal(lightLegPose(4,.5).legBlend,0);
 for(let c=1;c<=4;c++){
  let last=lightLegPose(c,0);
  for(let i=1;i<=180;i++){
   const p=lightLegPose(c,i/180);
   for(const k of Object.keys(p)){assert(Number.isFinite(p[k])&&Math.abs(p[k]-last[k])<.13);}
   last=p;
  }
 }
 const blend=new CombatAnimator();let last=blend.sample(0,0,1,false);
 for(let i=1;i<110;i++){
  const t=i/120,k=i<65?1:2,at=i<65?0:65/120;
  const p=blend.sample(t,at,k,i>=100);
  for(const key of ['leftThigh','rightThigh','leftKnee','rightKnee','leftRoll','rightRoll'])assert(Math.abs(p[key]-last[key])<.25);
  last=p;
 }
 assert.equal(attackCue(1,2).legBlend,0);
}
console.log('PASS: independently opposed light-strike leg trajectories, 180 normalized samples, continuous chained recovery/cancel blend');
{
 const {freeArmPose}=require(process.argv[2]+'/animation.js');
 const a=freeArmPose(1,.34),b=freeArmPose(1,.63),c=freeArmPose(2,.34),d=freeArmPose(2,.62);
 assert(a.freeElbow<b.freeElbow-.6&&c.freeElbow<d.freeElbow-.6);
 assert(a.freeZ>b.freeZ+.9&&c.freeZ>d.freeZ+.9);
 const gateGather=freeArmPose(3,.36),gateCross=freeArmPose(3,.49),prismPrep=freeArmPose(4,.36),prismExit=freeArmPose(4,.78);
 assert(gateGather.freeBlend===1&&gateCross.freeBlend===1&&gateGather.freeElbow<gateCross.freeElbow-.8&&gateGather.freeZ>gateCross.freeZ+1.2);
 assert(prismPrep.freeBlend===1&&prismExit.freeBlend===1&&prismPrep.freeX<prismExit.freeX-1.2);
 assert.equal(freeArmPose(0,.5).freeBlend,0);
 for(let k=1;k<=4;k++){
  let last=freeArmPose(k,0);
  for(let i=1;i<=180;i++){
   const p=freeArmPose(k,i/180);for(const q of Object.keys(p))assert(Number.isFinite(p[q])&&Math.abs(p[q]-last[q])<.15);
   last=p;
  }
 }
 const blend=new CombatAnimator();let last=blend.sample(0,0,1,false);
 for(let i=1;i<390;i++){
  const t=i/120,k=i<65?1:i<140?2:i<261?3:4,at=(i<65?0:i<140?65:i<261?140:261)/120;const p=blend.sample(t,at,k,i>=375);
  for(const key of ['freeX','freeY','freeZ','freeElbow'])assert(Math.abs(p[key]-last[key])<.25);
  last=p;
 }
 assert.equal(attackCue(1,2).freeBlend,0);
}
console.log('PASS: independently authored four free-arm gestures, crossing gate and prism release, bounded and continuous across chains and cancellation');
{
 const {prismFragmentPose,prismFragments}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const elevation of [0,5]){
  const e={...sampleEvent,kind:'slash',combo:4,time:1,x:2,z:4,y:height(2,4)+elevation,preparedAt:.64};
  let seen=0;
  for(let i=0;i<126;i++){
   const age=i/100,solid=new Mesh(),glow=new Mesh();prismFragments(solid,glow,e,age);
   const v=solid.finish();assert(v.every(Number.isFinite)&&v.length<=10*10*21);assert.equal(glow.finish().length,0);
   if(v.length)seen++;
   for(let j=0;j<10;j++){
    const p=prismFragmentPose(e,age,j),floor=elevation?e.y:height(p.point[0],p.point[2]);
    assert([...p.point,p.r,p.length].every(Number.isFinite));assert(p.point[1]>=floor+p.r);
   }
  }
  assert(seen>40);
  const g=new WindGeometry();g.build(.85,[],1,undefined,undefined,e);assert.equal(g.solidData().length,0);
  g.build(1.43,[e]);assert(g.solidData().length>0);g.build(2.4,[e]);assert.equal(g.solidData().length,0);
  const m=new Mesh();prismFragments(m,new Mesh(),{...e,combo:3},.5);assert.equal(m.finish().length,0);
 }
}
console.log('PASS: fourth impact solid chips, ten bounded world-anchored pieces; no windup, extra light or other combos; ground and elevated floor');
{
 const {apertureMaterial}=require(process.argv[2]+'/duel.js');
 const l=apertureMaterial(.235,-1),r=apertureMaterial(.235,1);
 assert(r.energy>l.energy+.5&&r.rim>l.rim+.25);
 const a=apertureMaterial(.504,-1),b=apertureMaterial(.504,1);
 assert(a.energy>b.energy+.4&&a.rim>b.rim+.18);
 for(let i=0;i<110;i++)for(const side of [-1,1]){
  const p=apertureMaterial(i/100,side);assert(Object.values(p).every(x=>Number.isFinite(x)&&x>=0&&x<=1));
 }
}
console.log('PASS: independent aperture materials energise on own alternating beats, bounded fade');
{
 const {apertureExitBeat}=require(process.argv[2]+'/duel.js');
 assert.equal(apertureExitBeat(.7,0).power,0);
 assert(apertureExitBeat(.86,0).power>.5);
 assert(apertureExitBeat(.86,0).power>apertureExitBeat(.86,1).power);
 assert(apertureExitBeat(1.02,0).depth>apertureExitBeat(.86,0).depth);
 assert.equal(apertureExitBeat(1.15,1).power,0);
 for(let i=0;i<125;i++){
  const e={...sampleEvent,kind:'slash',combo:3,time:.48,preparedAt:0};
  const data=new WindGeometry().build(i/100,[e]);
  assert(data.every(Number.isFinite));
 }
}
console.log('PASS: independent aperture outline echoes move back, fade and expire with finite geometry');
{
 const {chargedWakeBeat,chargedWake}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const a=chargedWakeBeat(.24,0),b=chargedWakeBeat(.42,0);
 assert(a.width>1&&a.curl>.8&&b.r>a.r);
 for(const elevation of [0,5]){
  const e={id:321,kind:'heavystrike',time:0,x:3,z:8,y:height(3,8)+elevation,angle:.7,combo:0};
  for(let i=8;i<72;i+=3){
   const m=new Mesh();chargedWake(m,e,i/100);const d=m.finish();
   assert(d.every(Number.isFinite)&&d.length<60000);
   for(let j=0;j<d.length;j+=7)assert(d[j+1]>=(elevation?e.y:height(d[j],d[j+2]))-.12);
  }
 }
}
console.log('PASS: broader curled charged wake crest stays finite and on or above real local floor');
{
 const {chargedCoreBeat}=require(process.argv[2]+'/effects.js');
 assert.equal(chargedCoreBeat(.1,0).power,0);
 assert(chargedCoreBeat(.35,0).power>.95);
 assert(chargedCoreBeat(.35,0).r<chargedCoreBeat(.18,0).r);
 assert(chargedCoreBeat(.53,0).power>.30);assert.equal(chargedCoreBeat(.60,0).power,0);
 for(let i=0;i<65;i++)for(let k=0;k<3;k++){
  const c=chargedCoreBeat(i/100,k);assert(Object.values(c).every(Number.isFinite)&&c.power>=0&&c.power<=1);
  const e={id:123,kind:'heavy',x:3,z:8,y:height(3,8),angle:.7,time:0,combo:0};
  const v=new WindGeometry().build(i/100,[e]);assert(v.every(Number.isFinite)&&v.length<100000);
 }
}
console.log('PASS: tilted inner charged wind knot contracts, expires before release, geometry bounded');
{
 const {chargedThrustCue}=require(process.argv[2]+'/animation.js');
 const a=chargedThrustCue(.525),b=chargedThrustCue(.65),c=chargedThrustCue(.95);
 assert(a.suspension>.99&&a.lift>.31&&b.lift>.30);
 assert.equal(c.suspension,0);assert.equal(chargedThrustCue(1.05).lift,0);
 let previous=chargedThrustCue(0);
 for(let i=1;i<=105;i++){
  const p=chargedThrustCue(i/100);assert(p.suspension>=0&&p.suspension<=1);assert(Math.abs(p.lift-previous.lift)<.035);
  previous=p;
 }
}
console.log('PASS: charged suspension reaches the committed strike, smoothly fades before recovery, bounded visual lift');

// A platform cast without a ground target stays on the actual usable surface.
for(const dt of [1/120,1/60,1/30,.05]){
  const game=safe(),plat=platforms[4];
  game.x=plat.x;game.z=plat.z;game.y=plat.y;game.supportY=plat.y;game.face=Math.PI;
  const below={x:plat.x,z:plat.z-1.6,homeX:plat.x,homeZ:plat.z-1.6,hp:3,stun:20,cooldown:10,flash:-5,face:0,windup:0};
  game.enemies=[below];game.skill();
  const cast=game.fxEvents.find(e=>e.kind==='skill');
  assert.equal(cast.y,plat.y,'Seal on a high platform must not drop to the terrain');
  assert(Math.hypot(cast.x-plat.x,cast.z-plat.z)<plat.r-.1);
  while(!game.skillHit)game.update(dt);
  const burst=game.fxEvents.find(e=>e.kind==='skillburst'),shadow=game.fxEvents.find(e=>e.kind==='shadow');
  for(const e of [burst,shadow])assert.deepEqual([e.x,e.y,e.z],[cast.x,cast.y,cast.z]);
  assert.equal(below.hp,3,'no damage to an enemy far beneath the impact plane');
  assert.equal(game.charge,0);
  while(game.skillLeft>0)game.update(dt);
  game.jump();for(let i=0;i<Math.ceil(.36/dt);i++)game.update(dt);game.attack();
  for(let i=0;i<Math.ceil(1.3/dt);i++)game.update(dt);
  assert(game.fxEvents.some(e=>e.kind==='recall'&&e.y===plat.y&&e.target[1]===plat.y));
  assert(!game.fxEvents.some(e=>e.kind==='shadow'));
}
{
  const game=safe();game.skill();const cast=game.fxEvents.find(e=>e.kind==='skill');
  assert.equal(cast.y,height(cast.x,cast.z));assert(Math.abs(Math.hypot(cast.x-game.x,cast.z-game.z)-3.8)<.001);
  const under=safe(),platform=platforms[1];under.x=platform.x;under.z=platform.z;under.y=height(under.x,under.z);under.skill();
  const groundCast=under.fxEvents.find(e=>e.kind==='skill');assert.equal(groundCast.y,height(groundCast.x,groundCast.z),'no snapping from terrain to a platform overhead');
}
console.log('PASS: supported elevated resonance cast and matching burst/shadow, no damage below, aerial recall, unchanged ground aim');
{
 const {sealGuardProfile,sealDescent}=require(process.argv[2]+'/dive.js');
 const a=sealGuardProfile(0),b=sealGuardProfile(1),mid=sealGuardProfile(.5);
 assert.equal(a.x,0);assert.equal(a.width,0);assert(b.width<1e-8&&b.x>.8&&b.y>.4&&mid.y<0&&mid.width>.08);
 for(let i=0;i<=100;i++)assert(Object.values(sealGuardProfile(i/100)).every(Number.isFinite));
 for(const elevated of [false,true])for(const kind of ['skill','shadow']){
  const e={...sampleEvent,kind,variant:0,x:3,z:-13,y:elevated?14.4:height(3,-13),time:0};
  for(let i=0;i<100;i++){const mesh=new WindGeometry().build(i/100,[e]);assert(mesh.every(Number.isFinite));assert(mesh.length<160000);}
 }
 assert.equal(sealDescent(.63).tip,0);
}
console.log('PASS: shared swept Seal guard, tapered profile, finite ground/elevated geometry and unchanged contact timing');
{
 const {sealForkBeat,sealGroundField}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let k=0;k<4;k++){
  assert.equal(sealForkBeat(0,k).power,0);assert(sealForkBeat(.14,k).power>.5);assert.equal(sealForkBeat(.5,k).power,0);
  for(let i=0;i<70;i++){const c=sealForkBeat(i/100,k);assert(c.head>=c.tail&&c.power>=0&&c.power<=1);}
 }
 for(const elevated of [false,true])for(let i=0;i<70;i++){
  const e={...sampleEvent,kind:'skillburst',x:3,z:-13,y:elevated?14.4:height(3,-13),time:0};
  const m=new Mesh();sealGroundField(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite)&&d.length<140000);
 }
}
console.log('PASS: staggered rising Seal pressure forks, continuous finite paths and clearance on ground and platform');

// The same minimum aerial clearance must hold on the ground and on a
// floating platform. Walking off a platform must still permit a real dive.
for(const dt of [1/120,1/60,1/30,.05]){
  const plat=platforms[4];
  const onPlatform=()=>{const game=safe();game.x=plat.x;game.z=plat.z;game.y=plat.y;game.supportY=plat.y;game.face=Math.PI;return game;};
  for(const elevated of [false,true]){
    const game=elevated?onPlatform():safe();const floor=game.y;
    game.jump();game.update(dt);assert(game.y-floor<.65);game.attack();
    assert(!game.plungeActive&&game.attackLeft>0,'short jump preserves a normal strike on either support');
    const high=elevated?onPlatform():safe();const base=high.y;high.jump();
    while(high.y-base<=.8)high.update(dt);high.attack();assert(high.plungeActive);
    for(let i=0;high.plungeActive&&i<Math.ceil(1.5/dt);i++)high.update(dt);
    assert.equal(high.fxEvents.filter(e=>e.kind==='plunge').length,1);assert(!high.air);
  }
  const falling=onPlatform();falling.x+=plat.r-.03;falling.stickX=1;
  for(let i=0;!falling.air&&i<Math.ceil(.5/dt);i++)falling.update(dt);
  assert(falling.air&&falling.y-falling.supportY>.65);falling.stickX=0;falling.attack();assert(falling.plungeActive);
}
console.log('PASS: short-hop attack parity on elevated supports and genuine off-edge plunges at four time steps');
{
 const geom=new WindGeometry(),origin=[1,height(1,2),2],launch={origin,face:0,age:.14};
 const g=new WindGeometry(),base=g.build(.14,[],1,undefined,undefined,undefined,launch).length;
 const sample=(t,chain,y,x=origin[0])=>geom.sampleLaunch(t,chain,[x-.31,y+.06,2],[x+.31,y+.06,2]);
 sample(.035,0,origin[1]+.28);sample(.08,0,origin[1]+.59);sample(.13,0,origin[1]+.99);
 const mesh=geom.build(.14,[],1,undefined,undefined,undefined,launch);
 assert(mesh.length>base&&mesh.length<base+15000&&mesh.every(Number.isFinite));
 assert.equal(geom.build(.14,[]).length,0,'no takeoff trace during unrelated cinematic');
 assert.equal(geom.build(.4,[],1,undefined,undefined,undefined,{...launch,age:.4}).length,g.build(.4,[],1,undefined,undefined,undefined,{...launch,age:.4}).length,'recorded tail expires');
 sample(.415,.4,origin[1],5);sample(.455,.4,origin[1]+.3,5);geom.reset();
 assert.equal(geom.build(.46,[],1,undefined,undefined,undefined,{...launch,age:.06}).length,g.build(.46,[],1,undefined,undefined,undefined,{...launch,age:.06}).length,'reset removes recorded history');
}
console.log('PASS: bounded actual takeoff trace, no cinematic trail, expiry and reset');
{
 const {divePose,diveLandingLegCue}=require(process.argv[2]+'/animation.js');
 for(const time of [.24,.28,.32,.5,.75])for(const side of [-1,1]){
  const d=divePose(true,time,0),c=diveLandingLegCue(time,0,side);
  assert.equal(c.weight,1);assert.equal(c.thigh,-.55+side*.34+.47*d.down-1.10*d.tuck);
  assert.equal(c.knee,1.06-.77*d.down+.79*d.tuck);assert.equal(c.ankle,-c.knee*.35);
  assert.equal(diveLandingLegCue(time,.35,side).weight,0);
  let prev=c;
  for(let i=1;i<=360;i++){const a=diveLandingLegCue(time,i/1000,side);assert(Object.values(a).every(Number.isFinite));assert(Math.abs(a.thigh-prev.thigh)<.06&&Math.abs(a.knee-prev.knee)<.06&&a.weight<=prev.weight+1e-8);prev=a;}
 }
}
console.log('PASS: actual contact leg angles match the last plunge pose, smooth compression and complete recovery');
{
 const {takeoffPose}=require(process.argv[2]+'/animation.js');
 assert.equal(takeoffPose(-.1).weight,0);assert.equal(takeoffPose(0).weight,0);assert.equal(takeoffPose(.6).weight,0);
 const a=takeoffPose(.13),b=takeoffPose(.37);
 assert(a.weight>.98&&b.weight>.98&&a.elevation<-.8&&b.elevation>a.elevation);
 assert(b.rightKnee>b.leftKnee+.45&&b.freeZ<-.9&&a.leftKnee<.25);
 let prev=takeoffPose(0);for(let i=1;i<=640;i++){
  const now=takeoffPose(i/1000);assert(Object.values(now).every(Number.isFinite));
  assert(Object.keys(now).every(k=>Math.abs(now[k]-prev[k])<.025));prev=now;
 }
}
console.log('PASS: smooth asymmetric airborne takeoff pose, trailing blade and unfolding leg, finite bounded channels');
{
 const {plungeWaveMaterial}=require(process.argv[2]+'/dive.js');
 const a=plungeWaveMaterial(-.055,0),b=plungeWaveMaterial(Math.PI/4-.055,0);
 assert(a.seam>b.seam+.5&&a.outer>b.outer+.2&&a.core<.15&&b.inner<.2);
 for(let t=0;t<70;t++)for(let i=0;i<80;i++){
  const q=plungeWaveMaterial(i*Math.PI/40,t/100);assert(Object.values(q).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  assert(q.core<=.14+1e-8&&q.inner<=.28+1e-8);
 }
}
console.log('PASS: translucent plunge centre, four directional moving crests and bounded seam material');
{
 // A real committed charged/combo-IV strike on the upper route leaves
 // its actual shadow on accessible floor, not the terrain twelve units down.
 for(const dt of [1/120,1/60,1/30,.05])for(const pi of [3,4])for(const variant of [1,2]){
  const game=safe(),plat=platforms[pi];
  game.x=plat.x;game.z=plat.z;game.y=plat.y;game.supportY=plat.y;game.face=Math.PI;
  const below={x:plat.x,z:plat.z-1.6,homeX:plat.x,homeZ:plat.z-1.6,hp:3,stun:20,cooldown:10,flash:-5,face:0,windup:0};game.enemies=[below];
  if(variant===1){game.heavyAttack();while(!game.heavyHit)game.update(dt);}
  else{game.combo=3;game.lastAttack=-1.24;game.attack();assert.equal(game.combo,4);while(!game.attackHit)game.update(dt);}
  const shadow=game.fxEvents.find(e=>e.kind==='shadow'&&e.variant===variant);
  assert(shadow&&shadow.y===plat.y,'shadow matches the actual elevated support');
  assert(Math.hypot(shadow.x-plat.x,shadow.z-plat.z)<plat.r-.1);
  assert.equal(below.hp,3);assert.equal(game.charge,0);
 }
}
console.log('PASS: charged and finisher shadows retain physical upper platform at four steps without damage below');
{
 const {pullPreludeBeat,SKY_PULL}=require(process.argv[2]+'/storm.js');
 assert.equal(pullPreludeBeat(SKY_PULL-.001).power,0);assert(pullPreludeBeat(SKY_PULL).power>.5);
 const a=pullPreludeBeat(1.54),b=pullPreludeBeat(1.72);assert(b.front<a.front&&b.power<a.power+.15);
 assert.equal(pullPreludeBeat(1.88).power,0);
 for(const side of [-1,1])for(let i=148;i<=190;i++){
  const t=i/100,d=new WindGeometry().build(t,[castFixture],side,undefined,[0,3.8,0]);
  assert(d.length<160000&&d.length%21===0&&d.every(Number.isFinite));
 }
}
console.log('PASS: wide-shot focus lights at camera cut, travelling inward prelude, bounded geometry and complete handoff');
{
 const {stormSheetFold,stormBeat}=require(process.argv[2]+'/storm.js');
 assert.equal(stormSheetFold(.6,0,1.7,0),0);assert.equal(stormSheetFold(0,0,2.1,1),0);
 let substantial=0;
 for(let k=0;k<3;k++)for(let j=0;j<=100;j++)for(let i=186;i<=253;i++){
  const t=i/100,f=stormSheetFold(j/100,k,t,stormBeat(t).red);assert(Number.isFinite(f)&&Math.abs(f)<=1.17);if(Math.abs(f)>.7)substantial++;
 }
 assert(substantial>10);
}
console.log('PASS: bounded smoothly folded scarlet pressure ribbons; unchanged blue phase and tip');
{
 const {riftShaftTail,RIFT_LIFE,drawRift}=require(process.argv[2]+'/rift.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(riftShaftTail(.5).power,0);assert(riftShaftTail(.9).power>.30);assert(riftShaftTail(1.18).retract>.7);assert.equal(riftShaftTail(1.40).power,0);
 for(let i=0;i<162;i++){const m=new Mesh(),solid=new Mesh();drawRift(m,solid,castFixture,i/100,1);const d=m.finish();assert(d.every(Number.isFinite));}
 const m=new Mesh(),solid=new Mesh();drawRift(m,solid,castFixture,RIFT_LIFE,1);assert.equal(m.finish().length,0);
}
console.log('PASS: existing rift shafts linger and retract, no extra lifetime or geometry after expiry');
{
 const {openingCutMaterial,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const start=openingCutMaterial(0),edge=openingCutMaterial(.1),end=openingCutMaterial(.437);
 assert(edge.width>start.width+.34 && edge.lip>start.lip+.3 && end.energy===0);
 for(const elevation of [0,6])for(let i=0;i<60;i++){
  const age=i/100,p=openingCutMaterial(age);
  assert(Object.values(p).every(Number.isFinite)&&p.face<=1&&p.energy>=0&&p.energy<=1);
  const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:1,preparedAt:0,time:.3,x:3,z:8,y:height(3,8)+elevation,angle:.61},age);
  assert(m.finish().every(Number.isFinite)&&m.finish().length<90000);
  if(age>=.437)assert.equal(m.finish().length,0);
 }
}
console.log('PASS: bright opening-cut bevel, finite grounded/elevated geometry, original lifetime');
{
 const {prismWakeBeat,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(prismWakeBeat(.36).power,0);
 assert(prismWakeBeat(.49).power>.95);
 assert(prismWakeBeat(.67).width>prismWakeBeat(.42).width);
 assert.equal(prismWakeBeat(.85).power,0);
 for(const elevation of [0,6])for(let i=0;i<120;i++){
  const age=i/100,p=prismWakeBeat(age);
  assert(Object.values(p).every(Number.isFinite)&&p.power>=0&&p.power<=1);
  const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:4,preparedAt:0,time:.55,x:3,z:8,y:height(3,8)+elevation,angle:.61},age);
  assert(m.finish().every(Number.isFinite)&&m.finish().length<250000);
  if(age>=1.18)assert.equal(m.finish().length,0);
 }
}
console.log('PASS: curved prism pressure sheets spread through original release, bounded finite geometry and expiry');
{
 const {formationContains}=require(process.argv[2]+'/play.js');
 for(const combo of [3,4])for(const dt of [1/120,1/60,1/30,.05])for(const yaw of [0,.7,1.57,2.4]){
  const game=safe();game.yaw=yaw;game.face=Math.PI-yaw;
  const F=[Math.sin(game.face),Math.cos(game.face)],R=[-F[1],F[0]];
  const enemy=(d,r)=>{
   const x=game.x+d*F[0]+r*R[0],z=game.z+d*F[1]+r*R[1];
   return {x,z,homeX:x,homeZ:z,hp:3,stun:20,cooldown:10,flash:-5,face:0,windup:0};
  };
  const main=enemy(3,0),outside=enemy(-4.4,0),inside=combo===3?enemy(3,4.7):enemy(5.8,0);
  game.enemies=[main,outside,inside];game.combo=combo-1;game.lastAttack=-.9;
  game.attack();assert.equal(game.combo,combo);const mark=game.windup;
  assert(formationContains(mark,main.x,height(main.x,main.z),main.z));
  assert(!formationContains(mark,outside.x,height(outside.x,outside.z),outside.z));
  assert(formationContains(mark,inside.x,height(inside.x,inside.z),inside.z));
  assert(!formationContains(mark,mark.x,mark.y-6,mark.z));
  // Rotating the view during the telegraph never rotates the captured area.
  game.yaw+=.9;
  while(!game.attackHit)game.update(dt);
  assert.deepEqual(game.enemies.map(e=>e.hp),[1,3,1]);
  assert.equal(game.charge,2);assert.equal(game.fxEvents.filter(e=>e.kind==='hit').length,2);
  const release=game.fxEvents.find(e=>e.kind==='slash');
  assert.deepEqual([release.x,release.y,release.z,release.angle],[mark.x,mark.y,mark.z,mark.angle]);
 }
}
console.log('PASS: third and fourth attacks strike the captured visible geometry, not an unrelated caster-centred radius; 32 rotated/dt cases');
{
 // A horizontal charged lunge must not automatically turn toward a spirit
 // several floors below a platform; the stationary ultimate has the same
 // altitude restriction. Preserve the player's heading and explicit stick.
 const angleDiff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 for(const dt of [1/120,1/60,1/30,.05])for(const pi of [3,4]){
  const plat=platforms[pi];
  const fixture=()=>{
   const game=safe();game.x=plat.x+plat.r-.85;game.z=plat.z;game.y=plat.y;game.supportY=plat.y;game.face=-Math.PI/2;
   game.enemies=[{x:plat.x+4,z:plat.z,homeX:plat.x+4,homeZ:plat.z,hp:3,stun:20,cooldown:10,flash:-5,face:0,windup:0}];return game;
  };
  const g=fixture();g.heavyAttack();assert(angleDiff(g.heavyAngle,-Math.PI/2)<1e-8);
  for(let i=0;i<Math.ceil(1.8/dt);i++)g.update(dt);
  assert(g.heavyHit&&Math.abs(g.y-plat.y)<.01&&!g.air);assert(g.x<plat.x);assert.equal(g.enemies[0].hp,3);assert.equal(g.charge,0);
  const u=fixture();u.charge=3;u.ultimate();assert(angleDiff(u.face,-Math.PI/2)<1e-8);
  for(let i=0;i<Math.ceil(6.6/dt);i++)u.update(dt);
  assert(u.ultimateHit);assert.equal(u.enemies[0].hp,3);assert.equal(u.charge,0);
  const directed=fixture();directed.charge=3;directed.stickX=1;const aim=directed.direction().angle;directed.ultimate();assert(angleDiff(directed.face,aim)<1e-8);
  const air=fixture();air.air=true;air.y+=3;air.charge=3;air.ultimate();assert(angleDiff(air.face,-Math.PI/2)<1e-8);
 }
}
console.log('PASS: elevated charged and ultimate casts ignore unreachable ground spirits, preserve heading/explicit input, and prevent an involuntary platform fall');
{
 // A charged wake is a raised, rolled sheath rather than a flat ring.
 // Confirm the rim rises at a committed impact, without extra mesh budget
 // or change in expiry; the same cross-section works at altitude.
 const {chargedWake}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const angle of [0,.7,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:218,kind:'heavystrike',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
  for(const age of [.18,.24,.30,.42]){
   const m=new Mesh();chargedWake(m,e,age);const d=m.finish();
   assert(d.length>0&&d.length<=60000&&d.every(Number.isFinite));
   let crest=0;
   for(let j=0;j<d.length;j+=7){const floor=elevation?e.y:height(d[j],d[j+2]);crest=Math.max(crest,d[j+1]-floor);assert(d[j+1]>=floor-.12);}
   assert(crest>2.3&&crest<3.65);
  }
  const end=new Mesh();chargedWake(end,e,.72);assert.equal(end.finish().length,0);
 }
}
console.log('PASS: raised charged wind sheath, finite rotated ground/upper-plane crest, original expiry and mesh budget');
{
 // A deliberate normal tap after jumping during the preceding hit's
 // recovery must dispatch the aerial strike at the safe chain boundary.
 // No cancellation of the already-committed first hit and no phantom
 // second slash on landing. A short hop below the cutoff is still normal.
 for(const dt of [1/120,1/60,1/30,.05]){
  const run=(g,s)=>{for(let i=0;i<Math.round(s/dt);i++)g.update(dt);};
  const g=new Game(),e=g.enemies[0];g.enemies=[{...e,x:g.x,z:g.z-2.8,homeX:g.x,homeZ:g.z-2.8,stun:20,cooldown:10}];
  g.attack();run(g,.33);assert(g.attackHit&&g.enemies[0].hp===2);
  g.jump();run(g,.135);assert(g.air&&g.attackLeft>0&&g.y-g.supportY>.65);
  g.attack();assert(g.attackQueued&&!g.plungeActive);
  const seen=new Map();
  for(let i=0;i<Math.round(1.8/dt);i++){g.update(dt);for(const e of g.fxEvents)seen.set(e.id,e.kind);}
  const kinds=[...seen.values()];
  assert.equal(kinds.filter(x=>x==='slash').length,1);assert.equal(kinds.filter(x=>x==='plungecharge').length,1);
  assert.equal(kinds.filter(x=>x==='plunge').length,1);assert(!g.plungeActive&&!g.attackQueued&&!g.air&&g.hp===5);
  assert.equal(g.enemies[0].hp,0);assert.equal(g.defeated,1);assert.equal(g.charge,2);
  // Ordinary grounded chain still starts hit two once at its safe window.
  const ground=safe();ground.attack();run(ground,.34);ground.attack();run(ground,1.5);
  assert.equal(ground.fxEvents.filter(e=>e.kind==='slash').length,2);
  assert(!ground.fxEvents.some(e=>e.kind==='plunge'));
  // Queue at the tail while a very small hop is below the support cutoff.
  const hop=safe();hop.attack();while(hop.time<.52-dt-1e-8)hop.update(dt);
  hop.y+=.23;hop.air=true;hop.vy=0;hop.attack();run(hop,1.4);
  assert.equal(hop.fxEvents.filter(e=>e.kind==='slash').length,2);
  assert(!hop.fxEvents.some(e=>e.kind==='plunge'));
 }
}
console.log('PASS: buffered normal input after jump resolves to one aerial plunge at chain boundary, ordinary ground chain unchanged');
{
 const {returningCutMaterial,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const start=returningCutMaterial(0),crest=returningCutMaterial(.10),end=returningCutMaterial(.51);
 assert(crest.width>start.width+1&&crest.shoulder>start.shoulder+.3&&end.energy===0);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<75;i++){
  const age=i/100,p=returningCutMaterial(age);
  assert(Object.values(p).every(Number.isFinite)&&p.face<=1&&p.shoulder<=1&&p.energy>=0&&p.energy<=1);
  const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:2,preparedAt:0,time:.35,x:3,z:8,y:height(3,8)+elevation,angle},age);
  assert(m.finish().every(Number.isFinite)&&m.finish().length<180000);
  if(age>=.647)assert.equal(m.finish().length,0);
 }
}
console.log('PASS: broad returning pressure fan supports ground/elevation, unchanged dual arc lifetime and mesh bound');
{
 const {gateFocusBeat,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert(gateFocusBeat(.19).power>.67&&gateFocusBeat(.63).power>.80);
 assert(gateFocusBeat(.35).power<.12&&gateFocusBeat(.92).power<.01);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<125;i++){
  const age=i/100,p=gateFocusBeat(age);
  assert(Object.values(p).every(Number.isFinite)&&p.power>=0&&p.power<=1&&p.scale<=1);
  const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:3,preparedAt:0,time:.35,x:3,z:8,y:height(3,8)+elevation,angle},age);
  assert(m.finish().every(Number.isFinite)&&m.finish().length<400000);
  if(age>=1.15)assert.equal(m.finish().length,0);
 }
}
console.log('PASS: transient central focusing aperture, bounded geometry at four angles and elevations, original third strike lifetime');
{
 const {prismEchoBeat,prismReboundBeat,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(prismEchoBeat(.50,1).power,0);
 assert.equal(prismEchoBeat(.59,2).power,0);
 const a=prismReboundBeat(.70),b=prismEchoBeat(.70,1),c=prismEchoBeat(.70,2);
 assert(a.height>b.height+.5&&b.height>c.height+.5&&a.extent>b.extent&&b.extent>c.extent&&c.power>.3);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<120;i++){
  const age=i/100;
  for(const layer of [1,2]){const v=prismEchoBeat(age,layer);assert(Object.values(v).every(Number.isFinite)&&v.power>=0&&v.power<=1&&v.height<=5.06&&v.extent<=1);if(age>=.97)assert.equal(v.power,0);}
  const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:4,preparedAt:0,time:.55,x:3,z:8,y:height(3,8)+elevation,angle},age);
  assert(m.finish().every(Number.isFinite)&&m.finish().length<250000);
  if(age>=1.18)assert.equal(m.finish().length,0);
 }
}
console.log('PASS: staggered prism rebound levels rise in order and expire, original mesh budget and lifetime');
{
 const {plungeFinBeat,plungeFins,plungeColumn}=require(process.argv[2]+'/dive.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const a=plungeFinBeat(.06),b=plungeFinBeat(.23);
 assert(b.radius>a.radius+1&&b.reach>a.reach+.8&&b.width>a.width+.35&&b.energy>.6);
 assert.equal(plungeFinBeat(.50).energy,0);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6]){
  const e={id:881,kind:'plunge',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:1};
  for(let i=0;i<87;i++){
   const age=i/100,p=plungeFinBeat(age);
   assert(Object.values(p).every(Number.isFinite)&&p.energy>=0&&p.energy<=1);
   const m=new Mesh();plungeFins(m,e,age);const d=m.finish();
   assert(d.every(Number.isFinite)&&d.length<36000);
   if(age>=.5)assert.equal(d.length,0);
   if(age===.23){let r=0,lo=Infinity;for(let j=0;j<d.length;j+=7){const x=Math.abs((d[j]-e.x)*-Math.cos(angle)+(d[j+2]-e.z)*Math.sin(angle));r=Math.max(r,x);lo=Math.min(lo,x);}assert(lo>1.3&&r>3.1);}
   const wave=new Mesh();plungeColumn(wave,e,age);assert(wave.finish().every(Number.isFinite)&&wave.finish().length<200000);
  }
 }
}
console.log('PASS: outward folded plunge fins travel independently on ground/elevated anchor, finite geometry and original expiry');
{
 const {stormShot}=require(process.argv[2]+'/cinema.js');
 for(const angle of [0,.61,Math.PI,4.7])for(const side of [-1,1])for(const lift of [0,2.4]){
  const p={x:3,y:height(3,8),z:8,angle};
  for(let i=0;i<27;i++){
   const age=i/60,s=stormShot(p,age,side,lift),l=(v)=>Math.cos(angle)*(v[0]-p.x)-Math.sin(angle)*(v[2]-p.z);
   assert([...s.eye,...s.target,s.fov,s.roll].every(Number.isFinite));
   assert(l(s.target)<-.46&&s.fov>.74&&s.fov<=.82);
   assert(Math.hypot(...s.eye.map((x,j)=>x-s.target[j]))>1.3);
  }
  const next=stormShot(p,.455,side,lift);
  assert(Math.abs(next.fov-1.09)<1e-8);
 }
}
console.log('PASS: palm-focused first ultimate composition on all headings and elevations; later hard cut unchanged');
{
 // Taps immediately after a real landing were consumed by a no-movement
 // interval, leaving less than one unit of the nominal dash on most steps.
 // Queue only the intention; no invulnerability, event or cooldown starts
 // until the normal landing recovery has actually completed.
 for(const dt of [1/120,1/60,1/30,.05]){
  const land=()=>{const g=safe();g.jump();for(let i=0;i<Math.round(.27/dt);i++)g.update(dt);g.attack();assert(g.plungeActive);for(let i=0;i<120&&g.plungeActive;i++)g.update(dt);assert(!g.air&&!g.plungeActive);return g;};
  for(const delay of [0,.10,.20]){
   const g=land(),t=g.time,x=g.x,z=g.z;
   while(g.time-t+1e-8<delay)g.update(dt);
   assert(g.time-t<.25);
   g.dash();assert.equal(g.queuedAction,'dash');assert.equal(g.dashLeft,0);assert.equal(g.dashCooldown,0);
   assert.equal(g.fxEvents.filter(e=>e.kind==='dash').length,0);
   let first;
   while(g.time<t+.8){g.update(dt);first??=g.fxEvents.find(e=>e.kind==='dash');}
   assert(first&&first.time-t>=.25-1e-8&&first.time-t<=.25+dt+1e-8);
   assert(Math.hypot(g.x-x,g.z-z)>5.0&&Math.hypot(g.x-x,g.z-z)<6.45);
   assert.equal(g.fxEvents.filter(e=>e.kind==='dash').length,1);assert.equal(g.queuedAction,null);
  }
  const canceled=land();canceled.dash();canceled.clear();for(let i=0;i<Math.round(.7/dt);i++)canceled.update(dt);
  assert(!canceled.fxEvents.some(e=>e.kind==='dash')&&canceled.queuedAction===null);
  const replaced=land();replaced.dash();replaced.attack();assert.equal(replaced.queuedAction,'normal');for(let i=0;i<Math.round(.9/dt);i++)replaced.update(dt);
  assert(!replaced.fxEvents.some(e=>e.kind==='dash')&&replaced.fxEvents.some(e=>e.kind==='slash'));
 }
}
console.log('PASS: landing dash queues until real movement unlock, retains full distance, last input wins and reset cancels');
{
 // A short directional flick plus dodge should keep the direction at
 // input time, not the character's previous attack heading. A new held
 // direction at movement unlock still wins. Neutral and direct taps stay
 // identical, and a replacement neutral queued tap clears the old intent.
 for(const dt of [1/120,1/60,1/30,.05]){
  const land=()=>{const g=safe();g.jump();for(let i=0;i<Math.round(.27/dt);i++)g.update(dt);g.attack();while(g.plungeActive)g.update(dt);return g;};
  for(const kind of ['landing','heavy','seal']){
   const g=kind==='landing'?land():safe();
   if(kind==='heavy'){g.heavyAttack();while(g.heavyLeft>.22)g.update(dt);}
   if(kind==='seal'){g.skill();while(g.skillLeft>.22)g.update(dt);}
   g.yaw=.4;g.stickX=1;g.dash();assert.equal(g.queuedAction,'dash');
   g.stickX=0;g.yaw=-.3;
   while(g.queuedAction==='dash')g.update(dt);
   assert(Math.abs(g.dashAngle-(Math.PI/2-.4))<1e-8);
   assert(g.dashLeft>0&&g.fxEvents.filter(e=>e.kind==='dash').length===1);
  }
  const override=land();override.stickX=1;override.dash();override.stickX=-1;
  while(override.queuedAction==='dash')override.update(dt);
  assert(Math.abs(override.dashAngle+Math.PI/2)<1e-8);
  const neutral=land();neutral.stickX=1;neutral.dash();neutral.stickX=0;neutral.dash();
  while(neutral.queuedAction==='dash')neutral.update(dt);
  assert(Math.abs(neutral.dashAngle-Math.PI)<1e-8);
 }
}
console.log('PASS: buffered directional dash preserves quick stick flick at landing/special recovery, live input and neutral replacement win');

{
 const {chargedPressure,chargedPressureBeat}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const early=chargedPressureBeat(.10),late=chargedPressureBeat(.30),end=chargedPressureBeat(.455);
 assert(early.power>.9&&early.flash>.9&&late.push>early.push&&late.power<early.power&&end.power===0);
 for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:218,kind:'heavystrike',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
  for(const age of [.05,.10,.18,.30,.40]){
   const m=new Mesh();chargedPressure(m,e,age);const d=m.finish();
   assert(d.length>0&&d.length<=46000&&d.every(Number.isFinite));
   for(let j=0;j<d.length;j+=7){const floor=elevation?e.y:height(d[j],d[j+2]);// Fully transparent halo tips may cross the floor; every visible vertex must clear it.
    assert(d[j+1]>=floor-.30&&d[j+1]<floor+7.5);if(d[j+6]>.003)assert(d[j+1]>=floor&&d[j+1]<floor+6.5);}
  }
  for(const [kind,t] of [['heavystrike',-.01],['heavystrike',.455],['counterstrike',.10]]){const m=new Mesh();chargedPressure(m,{...e,kind},t);assert.equal(m.finish().length,0);}
 }
}
console.log('PASS: independent charged pressure pulse rises and feathers, honors rotated elevated anchor and expires without changing counter');

{
 const {sealCrestBeat,sealWindCrests}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let k=0;k<4;k++){
  const a=sealCrestBeat(.16,k),b=sealCrestBeat(.26,k);
  assert(b.open>=a.open&&b.spread>=a.spread&&b.power>.5);
  assert(sealCrestBeat(0,k).power===0&&sealCrestBeat(.52,k).power===0);
 }
 for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:218,kind:'skillburst',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
  for(const age of [.12,.20,.30,.40]){
   const m=new Mesh();sealWindCrests(m,e,age);const d=m.finish();
   assert(d.length>0&&d.length<=75000&&d.every(Number.isFinite));
   for(let j=0;j<d.length;j+=7){const h=d[j+1]-e.y;assert(h>1.8&&h<6.2);assert(Math.hypot(d[j]-e.x,d[j+2]-e.z)<8);}
  }
  for(const [kind,t] of [['skillburst',-.01],['skillburst',.52],['heavystrike',.20]]){const m=new Mesh();sealWindCrests(m,{...e,kind},t);assert.equal(m.finish().length,0);}
 }
}
console.log('PASS: independent Seal corner wind crests unfold and fade, finite rotated raised geometry with no additional summon');

{
 const {sealSpineBeat,sealSpines}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let k=0;k<4;k++){
  const a=sealSpineBeat(.14,k),b=sealSpineBeat(.24,k),c=sealSpineBeat(.6,k);
  assert(b.head>=a.head&&b.open>=a.open&&b.power>.9&&c.power===0);
 }
 for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:218,kind:'skillburst',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
  for(const age of [.12,.20,.30,.40,.50]){
   const m=new Mesh();sealSpines(m,e,age);const d=m.finish();
   assert(d.length>0&&d.length<=100000&&d.every(Number.isFinite));
   for(let j=0;j<d.length;j+=7){const floor=elevation?e.y:height(d[j],d[j+2]);assert(d[j+1]>floor+.15&&d[j+1]-e.y<4.2);assert(Math.hypot(d[j]-e.x,d[j+2]-e.z)<6.5);}
  }
  for(const [kind,t] of [['skillburst',-.01],['skillburst',.60],['heavystrike',.20]]){const m=new Mesh();sealSpines(m,{...e,kind},t);assert.equal(m.finish().length,0);}
 }
}
console.log('PASS: independent Seal faceted hollow spines rise and fade, bounded rotating ground/elevation geometry, original summon unchanged');
{
 const {drawSeam,ULT_DURATION:duration}= {...require(process.argv[2]+'/rift.js'),...require(process.argv[2]+'/animation.js')};
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const angle of [0,.83,Math.PI,-1.62]){
  for(const elevation of [0,6]){
   const cast={...groundCast,kind:'ultimate',angle,y:groundCast.y+elevation};
   const m=new Mesh();
   drawSeam(m,cast,duration+.20);
   const v=m.finish();
   assert(v.length>0&&v.length<36000&&v.every(Number.isFinite));
   const span=lineSpace(cast);
   let maxSide=0,minDepth=Infinity;
   for(let j=0;j<v.length;j+=7){
    const dx=v[j]-cast.x,dz=v[j+2]-cast.z;
    maxSide=Math.max(maxSide,Math.abs(dx*span.R[0]+dz*span.R[2]));
    minDepth=Math.min(minDepth,dx*span.F[0]+dz*span.F[2]);
    assert(dx*span.F[0]+dz*span.F[2]>=-4.9&&dx*span.F[0]+dz*span.F[2]<=24.7);
   }
   assert(maxSide>.55&&maxSide<.82&&minDepth< -4.5);
   m.clear();drawSeam(m,cast,duration+1.35);assert.equal(m.finish().length,0);
  }
 }
}
console.log('PASS: residual incision follows original cast direction and plane, bounded reflection width and original expiry');
{
 // The same side dash and delayed counter against a real telegraph must
 // choose the attacker, even when a closer inactive spirit is behind.
 for(const dt of [1/120,1/60,1/30,.05]){
  const g=safe(),seed={...foeCounter},x=g.x,z=g.z;
  const attacker={...seed,x,z:z-1.5,homeX:x,homeZ:z-1.5,windup:.18,stun:0,cooldown:0,hp:3};
  const bystander={...seed,x:x-4.9,z:z+2.7,homeX:x-4.9,homeZ:z+2.7,windup:0,stun:20,cooldown:10,hp:3};
  g.enemies=[attacker,bystander];
  g.keys.add('KeyA');g.dash();g.keys.clear();while(g.dashLeft>0)g.update(dt);
  g.attack();while(!g.heavyHit&&g.heavyLeft>0)g.update(dt);
  assert.equal(attacker.hp,1);assert.equal(bystander.hp,3);assert.equal(g.charge,1);assert.equal(g.hp,5);
  assert.equal(g.fxEvents.filter(e=>e.kind==='counterstrike').length,1);
 }
 // If the original threat is defeated by another effect before the
 // counter, a nearby reachable target is still hit without overshooting.
 for(const dt of [1/120,1/60,1/30,.05]){
  const g=safe(),x=g.x,z=g.z,attacker={...foeCounter,x,z:z-1.5,homeX:x,homeZ:z-1.5,hp:3,windup:.18,stun:0,cooldown:0};
  g.enemies=[attacker];g.keys.add('KeyA');g.dash();g.keys.clear();while(g.dashLeft>0)g.update(dt);
  attacker.hp=0;
  const nearby={...foeCounter,x:g.x+1.5,z:g.z+1.5,homeX:g.x+1.5,homeZ:g.z+1.5,hp:3,windup:0,stun:20,cooldown:10};
  g.enemies.push(nearby);g.attack();while(!g.heavyHit&&g.heavyLeft>0)g.update(dt);
  assert.equal(nearby.hp,1);assert.equal(g.charge,1);assert.equal(g.hp,5);
  assert(Math.hypot(nearby.x-g.x,nearby.z-g.z)>.65);
 }
}
console.log('PASS: perfect dodge retains the evaded threat and a nearby replacement cannot be overshot, four time steps');
{
 // A stationary spirit less than 1.2 units ahead used to sit outside the
 // forward hit test when the charged strike had already passed through.
 // Keep the intended hit clock, charge and one spectral sword.
 for(const dt of [1/120,1/60,1/30,.05]){
  for(const distance of [.8,1,1.3,1.65,2.8,5]){
   const g=safe(),x=g.x,z=g.z,enemy={...foeCounter,x,z:z-distance,homeX:x,homeZ:z-distance,hp:3,stun:20,cooldown:10,windup:0};
   g.enemies=[enemy];g.heavyAttack();
   while(!g.heavyHit&&g.heavyLeft>0)g.update(dt);
   assert.equal(enemy.hp,1);assert.equal(g.charge,1);assert.equal(g.hp,5);
   assert(g.z>=enemy.z+.57, 'must stop before living target at committed hit');
   assert(Math.abs(g.fxEvents.find(e=>e.kind==='heavystrike').time-.525)<=dt+1e-8);
   assert.equal(g.fxEvents.filter(e=>e.kind==='shadow'&&e.variant===1).length,1);
   while(g.heavyLeft>0)g.update(dt);
   assert.equal(g.fxEvents.filter(e=>e.kind==='heavystrike').length,1);
   if(distance>=2.8)assert(Math.abs(g.z-(z-2.2))<.035);
  }
  const empty=safe(),z=empty.z;empty.heavyAttack();while(empty.heavyLeft>0)empty.update(dt);assert(Math.abs(empty.z-(z-2.2))<.035);
 }
}
console.log('PASS: close charged lunge retains target and hit clock, full distant and untargeted travel at four timesteps');
{
 // The two counter surfaces keep their original world anchor and timing,
 // with a lifted transparent outer edge rather than a flat strip.
 const {WindGeometry}=require(process.argv[2]+'/effects.js');
 for(const angle of [0,.83,Math.PI,-1.62]){
  for(const elevation of [0,6]){
   const e={id:183,kind:'counterstrike',time:0,x:0,y:height(0,0)+elevation,z:0,angle,combo:0};
   const g=new WindGeometry();let peak=0,lo=Infinity,hi=-Infinity;
   for(let i=0;i<=68;i++){
    const t=i/60,d=g.build(t,[e]);assert(d.every(Number.isFinite)&&d.length<65000);
    peak=Math.max(peak,d.length);
    if(t>=.22&&t<=.48){
     for(let j=1;j<d.length;j+=7){lo=Math.min(lo,d[j]-(elevation?e.y:height(d[j-1],d[j+1])));hi=Math.max(hi,d[j]-e.y);}
    }
    if(t>=1.12)assert.equal(d.length,0);
   }
   assert(peak>12000);assert(hi>1.75&&hi<4.2&&lo>-(elevation?.8:1.2));
  }
 }
}
console.log('PASS: joined curved counter sheets, lifted transparent rim on terrain and elevated anchors, bounded mesh and original expiry');
{
 const {gateCorridor,gateLinkBeat,gateBeat}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const angle of [0,.7,1.8,Math.PI])for(const elevated of [false,true]){
   const e={id:776,kind:'slash',combo:3,time:0,x:3,z:-13,y:elevated?14.4:height(3,-13),angle};
   for(const age of [0,.14,.235,.40,.504,.67,.91,1.05,1.15]){
     const m=new Mesh();gateCorridor(m,e,age);const data=m.finish();
     assert(data.every(Number.isFinite)&&data.length<=4200);
     if(gateLinkBeat(age).power<.009||age>=1.05){assert.equal(data.length,0);continue;}
     const b=gateBeat(age),h=e.y+1.95+.19*b.open+.27*Math.sin(age*5.7),ry=1.93+.24*b.pulse;
     // Both shared tips must be exactly present in emitted vertices.
     for(const side of [-1,1])for(const sign of [-1,1]){
       const r=b.spread*side,d=.27*side*Math.sin(5.1*age);
       // Local right is [-cos(angle),0,sin(angle)] for angle measured from +z.
       const tx=e.x-Math.cos(angle)*r+Math.sin(angle)*d,tz=e.z+Math.sin(angle)*r+Math.cos(angle)*d;
       const ty=h+ry*sign;
       let found=false;for(let i=0;i<data.length;i+=7)if(Math.hypot(data[i]-tx,data[i+1]-ty,data[i+2]-tz)<1e-4){found=true;break;}
       assert(found,'pressure rim must join actual gate apex');
     }
   }
   const m=new Mesh();gateCorridor(m,{...e,combo:2},.235);assert.equal(m.finish().length,0);
 }
 console.log('PASS: full gate corridor joins all four rotating world-space apexes, low mesh cost and original pulse/expiry');
}
{
 const {trunkVisibility,trees,obstacles,elderGroveObstacles,forestObstacles,coastalPineObstacles,westValleyObstacles}=require(process.argv[2]+'/island.js');
 const {village}=require(process.argv[2]+'/scenery.js');
 assert(trunkVisibility([0,2,0],[0,1.3,7],[0,0,3],1)<.25);
 assert.equal(trunkVisibility([0,2,0],[0,1.3,7],[0,0,12],1),1);
 assert.equal(trunkVisibility([0,2,0],[0,1.3,7],[4,0,3],1),1);
 assert.equal(trunkVisibility([0,10,0],[0,9,7],[0,0,3],1),1);
 for(const scale of [.65,1,1.5]){
  let p=0;for(let x=0;x<3;x+=.02){const v=trunkVisibility([0,2,0],[0,1.3,7],[x,0,3],scale);assert(v>=.075&&v<=1&&(x===0||v>=p-1e-8&&v-p<.09));p=v;}
 }
 const {mesh,trunks,crowns}=village();let n=0;
 const groveTrunkObstacles=[...elderGroveObstacles,...forestObstacles,...coastalPineObstacles,...westValleyObstacles];
 assert.equal(trunks.length,trees.length+groveTrunkObstacles.length);assert.equal(crowns.length,trunks.length);
 for(const [i,t] of trunks.entries()){assert.equal(t.first,n);assert(t.count>0&&t.count%3===0);n+=t.count;if(i<trees.length){assert.deepEqual([t.x,t.z,t.s],trees[i]);assert.deepEqual([t.x,t.z,.35*t.s],obstacles[i]);}else{assert.deepEqual([t.x,t.z],groveTrunkObstacles[i-trees.length].slice(0,2));assert.equal(crowns[i].x,t.x);assert.equal(crowns[i].z,t.z);}}
 assert(n<mesh.finish().length/7);
 console.log('PASS: narrow foreground trunk visibility, smooth distance fade, behind/above trees solid, contiguous geometry ranges and original collision');
}

{
 const {divePose}=require(process.argv[2]+'/animation.js');
 const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 for(const t of [.24,.25,.27,.29,.32,.5,.75]){
  const air=divePose(true,t,0),land=divePose(false,t,0);
  assert(Math.abs(norm(air.roll)-land.roll)<1e-10);
  for(const k of ['bank','lean','elevation','bearing','down','tuck'])assert(Math.abs(air[k]-land[k])<1e-9,k);
  let prev=land;
  for(let i=1;i<=360;i++){
   const pose=divePose(false,t,i/1000);
   assert(Object.values(pose).every(Number.isFinite));
   for(const k of ['roll','bank','lean','elevation','bearing','down','tuck'])assert(Math.abs(pose[k]-prev[k])<.03,k);
   assert(pose.weight<=prev.weight+1e-10);prev=pose;
  }
  assert.equal(prev.weight,0);assert(Math.abs(prev.roll)<1e-9&&Math.abs(prev.bank)<1e-9&&Math.abs(prev.lean)<1e-9);
 }
}
console.log('PASS: actual airborne torso and sword orientation continue into grounded recovery at short and long contact times');

{
 const {chargedCoreAnchor,chargedHandoffLight,chargedCoreBeat}=require(process.argv[2]+'/effects.js');
 const e={id:123,kind:'heavy',x:3,z:8,y:5,angle:.7,time:0,combo:0},target=[4.2,5.3,6.1];
 assert.deepEqual(chargedCoreAnchor(e,.30,target),[3,5,8]);
 for(let i=0;i<100;i++){
  const t=i/100,p=chargedCoreAnchor(e,t,target),next=chargedCoreAnchor(e,t+.001,target);
  assert(p.every(Number.isFinite)&&Math.hypot(...p.map((v,k)=>v-next[k]))<.03);
  assert(chargedHandoffLight(t)>=0&&chargedHandoffLight(t)<=.71);
 }
 assert.deepEqual(chargedCoreAnchor(e,.50,target),target);
 assert(chargedHandoffLight(.50)>.45 && chargedHandoffLight(.525)>.30);
 assert(chargedCoreBeat(.50,0).lift>.38 && chargedCoreBeat(.50,0).r>.82 && chargedCoreBeat(.50,0).r<1);
 assert.equal(chargedHandoffLight(.60),0);
 for(let i=30;i<67;i++){
  const a=new WindGeometry().build(i/100,[e],1,undefined,undefined,undefined,undefined,undefined,{id:e.id,point:target});
  assert(a.every(Number.isFinite)&&a.length<100000);
  if(i>=60)assert.equal(chargedCoreBeat(i/100,0).power,0);
 }
 const a=new WindGeometry().build(.45,[e],1,undefined,undefined,undefined,undefined,undefined,{id:e.id+1,point:target});
 const b=new WindGeometry().build(.45,[e]);assert.deepEqual(a,b);
}
console.log('PASS: charge core follows only its own real committed position and overlaps the impact light without a blank frame');

{
 const {sealCastCue}=require(process.argv[2]+'/animation.js');
 const a=sealCastCue(.385),b=sealCastCue(.63),c=sealCastCue(1.28);
 assert(a.sweep>.99&&a.roll>.95&&a.roll<1.25&&a.lift>.65);
 assert.equal(b.sweep,0);assert.equal(c.sweep,0);
 let prev=sealCastCue(0);
 for(let i=1;i<=1280;i++){
  const t=i/1000,p=sealCastCue(t);
  assert(p.sweep>=0&&p.sweep<=1&&Object.values(p).every(Number.isFinite));
  assert(Math.abs(p.roll-prev.roll)<.02&&Math.abs(p.yaw-prev.yaw)<.02);prev=p;
 }
 assert.equal(c.roll,0);assert.equal(c.weight,0);
}
console.log('PASS: side casting sweep reaches a distinct suspended bank, unwinds continuously before the independent Seal contact');

{
 const {sealEchoPose,incomingSealBlade,shadowSword}=require(process.argv[2]+'/dive.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.deepEqual(sealEchoPose(0),{settle:0,angle:.76,hover:0});
 const end=sealEchoPose(.26);assert.equal(end.settle,1);assert(Math.abs(end.angle-(.63+.36*.26))<1e-12);
 for(let i=1;i<=260;i++){
  const a=sealEchoPose(i/1000),b=sealEchoPose((i-1)/1000);
  assert(Object.values(a).every(Number.isFinite)&&a.settle>=b.settle&&Math.abs(a.angle-b.angle)<.003&&Math.abs(a.hover-b.hover)<.003);
 }
 for(const angle of [0,.9,2.4,-1.7])for(const elevated of [false,true]){
  const e={id:100,kind:'skill',x:3,z:-13,y:elevated?14.4:height(3,-13),angle,time:0,combo:0};
  const a=new Mesh(),b=new Mesh(),trails=new Mesh(),s={...e,id:102,time:.63,kind:'shadow',variant:0};
  incomingSealBlade(a,e,.63);shadowSword(b,s,.63);incomingSealBlade(trails,e,.63,true);
  const after=b.finish(),before=a.finish(),tail=trails.finish();
  assert(after.length>0&&tail.length>0);
  assert.deepEqual(before.slice(0,after.length),after,'same sword on actual contact');
  assert.deepEqual(before.slice(after.length),tail,'no duplicate body after ownership transfer');
  for(let i=0;i<32;i++){
   const m=new Mesh();shadowSword(m,s,.63+i/100);const d=m.finish();assert(d.length>0&&d.every(Number.isFinite)&&d.length<70000);
  }
 }
}
console.log('PASS: identical spectral sword geometry at physical contact, exclusive body ownership, continuous pose and finite elevated morph');

{
 const {lightTrailWeight,attackDuration}=require(process.argv[2]+'/animation.js');
 const {WindGeometry}=require(process.argv[2]+'/effects.js');
 for(const combo of [1,2]){
  const d=attackDuration(combo);
  assert.equal(lightTrailWeight(combo,0),.10);
  assert.equal(lightTrailWeight(combo,d),.10);
  assert.equal(lightTrailWeight(combo,d*.48),1);
  let prev=lightTrailWeight(combo,0);
  for(let i=1;i<=1000;i++){
   const p=lightTrailWeight(combo,d*i/1000);assert(p>=.10&&p<=1&&Math.abs(prev-p)<.01);prev=p;
  }
 }
 for(const combo of [3,4])assert.equal(lightTrailWeight(combo,.01),1);
 const trail=weight=>{const g=new WindGeometry();g.sampleSword(0,1,[0,0,0],[0,2,0],weight);g.sampleSword(.05,1,[.5,0,0],[.7,2,0],weight);return g.build(.05,[]);};
 const a=trail(.1),b=trail(1);
 const peak=d=>Math.max(...Array.from(d).filter((_,i)=>i%7===6));
 assert(a.length>0&&b.length>0&&peak(a)>0&&peak(a)<peak(b)*.15);
 assert(Math.min(...Array.from(a).filter((_,i)=>i%7===1))>Math.min(...Array.from(b).filter((_,i)=>i%7===1)));
}
console.log('PASS: light sword windup and guard traces remain narrow and faint; real strike and special moves retain full energy');

{
 // Dash then tap: no attack before the committed travel finishes, no
 // extra tap needed afterwards. The same normal button chooses descent
 // in the air; a genuine perfect dodge keeps the earlier counter path.
 const count=(g,kind)=>g.fxEvents.filter(e=>e.kind===kind).length;
 for(const dt of [1/120,1/60,1/30,.05]){
  const update=(g,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
  for(const airborne of [false,true])for(const tapAt of [.02,.12,.19]){
   const g=safe(),plain=safe();
   if(airborne){g.jump();plain.jump();update(g,.40);update(plain,.40);}
   g.dash();plain.dash();update(g,tapAt);update(plain,tapAt);
   assert(g.dashLeft>0);
   g.pressAttack();g.releaseAttack();g.attack();assert.equal(g.queuedAction,'normal');
   assert.equal(g.attackLeft,0);assert(!g.plungeActive);
   while(g.dashLeft>0){g.update(dt);plain.update(dt);}
   assert(Math.hypot(g.x-plain.x,g.z-plain.z)<1e-8,'dash travel unchanged');
   assert(airborne?g.plungeActive:g.attackLeft>0);
   assert.equal(g.queuedAction,null);update(g,1.3);
   assert.equal(count(g,airborne?'plunge':'slash'),1);assert.equal(count(g,'counterstrike'),0);
   assert.equal(count(g,'dash'),1);assert.equal(count(g,airborne?'slash':'plunge'),0);
  }
  for(const action of ['clear','respawn','ultimate']){
   const g=safe();g.dash();update(g,.10);g.attack();assert.equal(g.queuedAction,'normal');
   if(action==='ultimate')g.charge=3;g[action]();update(g,1);
   assert.equal(g.queuedAction,null);assert.equal(count(g,'slash'),0);assert(!g.plungeActive);
  }
  const g=safe();g.enemies=[{x:g.x,z:g.z-1.6,homeX:g.x,homeZ:g.z-1.6,hp:3,stun:0,windup:.12,cooldown:0,flash:-5,face:0}];
  g.face=0;g.dash();g.attack();assert(g.counterQueued);assert.equal(g.queuedAction,null);
  update(g,1.3);assert.equal(count(g,'counterstrike'),1);assert.equal(count(g,'slash'),0);
 }
}
console.log('PASS: buffered normal dash tap completes once, selects aerial plunge, preserves full travel and perfect counter; clears on reset or ultimate');

{
 const {counterCoilBeat,counterCoilAnchor,counterCoil}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert(counterCoilBeat(.22,0).power>.99&&counterCoilBeat(.43,0).power>.85);
 assert.equal(counterCoilBeat(.53,0).power,0);
 for(const a of [0,.9,2.4,-1.7])for(const elevation of [0,14.4]){
  const e={id:184,kind:'counter',time:0,x:3,y:elevation||height(3,-13),z:-13,angle:a,combo:0};
  const anchor=[e.x+Math.sin(a)*3,e.y,e.z+Math.cos(a)*3];
  assert.deepEqual(counterCoilAnchor(e,0,anchor),[e.x,e.y,e.z]);assert.deepEqual(counterCoilAnchor(e,.43,anchor),anchor);
  for(let i=0;i<=53;i++){
   const m=new Mesh();counterCoil(m,e,i/100,anchor);const d=m.finish();
   assert(d.length<45000&&d.every(Number.isFinite));
   if(i>=53||i===0)assert.equal(d.length,0);
   if(i===22)assert(d.length>1000);
  }
  const m=new Mesh();counterCoil(m,{...e,kind:'heavy'},.22,anchor);assert.equal(m.finish().length,0);
 }
}
console.log('PASS: independent counter coils unfurl and close into the actual position, bounded finite geometry and original release');

{
 const {spiritVisibility,easeSpiritVisibility}=require(process.argv[2]+'/combat-light.js');
 for(const a of [0,.9,2.4,-1.7]){
  const R=[Math.cos(a),0,Math.sin(a)],F=[Math.sin(a),0,-Math.cos(a)];
  const p=(x,z,y)=>[x*R[0]+z*F[0],y,x*R[2]+z*F[2]];
  const eye=p(0,0,2.2),hero=p(0,5.5,0),blocker=p(0,1.7,1.72);
  assert(spiritVisibility(eye,hero,blocker)<.40);
  assert(spiritVisibility(eye,hero,blocker,true)>.61);
  assert.equal(spiritVisibility(eye,hero,p(0,7,1)),1);
  assert.equal(spiritVisibility(eye,hero,p(2.2,2,1.4)),1);
  for(let i=0;i<150;i++){
   const v=spiritVisibility(eye,hero,p(i*.02,2,1.5));assert(v>=.36-1e-8&&v<=1&&Number.isFinite(v));
  }
 }
 let v=1;for(let i=0;i<12;i++)v=easeSpiritVisibility(v,.36,1/60);
 assert(v<.38);const a=v;v=easeSpiritVisibility(v,1,1/60);assert(v>a&&v<.6);
 for(let i=0;i<70;i++)v=easeSpiritVisibility(v,1,1/60);
 assert(v>.999);
}
console.log('PASS: only a true foreground spirit fades, attacking silhouettes stay stronger, opacity smooth and behind/side enemies unchanged');

{
 const count=(g,kind)=>g.fxEvents.filter(e=>e.kind===kind).length;
 for(const dt of [1/120,1/60,1/30,.05]){
  const update=(g,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
  for(const action of ['skill','heavy'])for(const tapAt of [.02,.12,.19]){
   const cast=action==='skill'?'skill':'heavyAttack',impact=action==='skill'?'skillburst':'heavystrike';
   const g=safe(),plain=safe();g.dash();plain.dash();update(g,tapAt);update(plain,tapAt);
   g[cast]();g[cast]();assert.equal(g.queuedAction,action);
   assert.equal(g[action+'Left'],0);assert.equal(g[action+'Cooldown'],0);
   while(g.dashLeft>0){g.update(dt);plain.update(dt);}
   assert(Math.hypot(g.x-plain.x,g.z-plain.z)<1e-8);
   assert(g[action+'Left']>0);assert(g[action+'Cooldown']>0);assert.equal(g.queuedAction,null);
   update(g,1.5);assert.equal(count(g,impact),1);assert.equal(count(g,action),1);assert.equal(count(g,'dash'),1);
   assert.equal(count(g,'shadow'),1);assert.equal(count(g,'counterstrike'),0);
   for(const cancel of ['clear','respawn','ultimate']){
    const h=safe();h.dash();update(h,.10);h[cast]();assert.equal(h.queuedAction,action);
    if(cancel==='ultimate')h.charge=3;h[cancel]();update(h,1.4);
    assert.equal(h.queuedAction,null);assert.equal(count(h,impact),0);
   }
   const expired=safe();expired.dash();update(expired,.10);expired.attack();expired[action+'Cooldown']=.4;
   expired[cast]();assert.equal(expired.queuedAction,'normal');update(expired,1.4);assert.equal(count(expired,impact),0);assert.equal(count(expired,'slash'),1);
   const air=safe();air.jump();update(air,.4);air.dash();update(air,.10);air[cast]();assert.equal(air.queuedAction,null);
   update(air,1.4);assert.equal(count(air,impact),0);
  }
  const overwrite=safe();overwrite.dash();update(overwrite,.10);
  overwrite.attack();overwrite.skill();assert.equal(overwrite.queuedAction,'skill');
  overwrite.heavyAttack();assert.equal(overwrite.queuedAction,'heavy');
  update(overwrite,1.4);assert.equal(count(overwrite,'heavystrike'),1);assert.equal(count(overwrite,'skillburst'),0);
  const reverse=safe();reverse.dash();update(reverse,.10);reverse.heavyAttack();reverse.attack();assert.equal(reverse.queuedAction,'normal');update(reverse,1.4);assert.equal(count(reverse,'slash'),1);assert.equal(count(reverse,'heavystrike'),0);
  const perfect=safe();perfect.enemies=[{x:perfect.x,z:perfect.z-1.6,homeX:perfect.x,homeZ:perfect.z-1.6,hp:3,stun:0,windup:.12,cooldown:0,flash:-5,face:0}];perfect.face=0;perfect.dash();perfect.attack();perfect.skill();perfect.heavyAttack();
  assert(perfect.counterQueued);assert.equal(perfect.queuedAction,null);update(perfect,1.4);assert.equal(count(perfect,'counterstrike'),1);assert.equal(count(perfect,'skillburst'),0);assert.equal(count(perfect,'heavystrike'),0);
 }
}
console.log('PASS: ground dash accepts Seal or charged tap once, cooldown/air/counter restrictions, last valid command and cancellation preserved');
{
 const {enemyRecoil}=require(process.argv[2]+'/play.js');
 const {obstacles,radius}=require(process.argv[2]+'/island.js');
 let valid=0;
 for(const [cx,cz,r] of obstacles)for(let i=0;i<16;i++)for(const travel of [.55,1.35,2.4]){
  const a=i*Math.PI/8,ux=Math.sin(a),uz=Math.cos(a),x=cx+ux*(r+.48),z=cz+uz*(r+.48);
  if(radius(x,z)>=48||obstacles.some(([ox,oz,rr])=>Math.hypot(x-ox,z-oz)<rr+.405))continue;
  const [nx,nz]=enemyRecoil(x,z,x-ux*travel,z-uz*travel);
  assert(Math.hypot(nx-x,nz-z)<=travel+1e-9);
  for(let j=0;j<=32;j++)for(const [ox,oz,rr] of obstacles){
   assert(Math.hypot(x+(nx-x)*j/32-ox,z+(nz-z)*j/32-oz)>=rr+.4-1e-8,'recoil segment must stay outside obstacles');
  }
  valid++;
 }
 assert(valid>1000);
 assert.deepEqual(enemyRecoil(0,20,0,19.45),[0,19.45]);
 const {cottagePlots,cottageBlocker}=require(process.argv[2]+'/island.js'),west=cottagePlots[0],east=cottagePlots[5];
 // Reuse the original 0.48m pre-hit enemy clearance and 2m player
 // separation relative to the real, expanded house collider.
 for(const dt of [1/120,1/60,1/30,.05]){
  const g=new Game(),e=g.enemies[0],r=cottageBlocker(west.r),ex=west.x+r+.48;g.x=ex+2;g.z=west.z;g.y=height(g.x,g.z);g.supportY=g.y;g.face=-Math.PI/2;g.yaw=-Math.PI/2;
  g.enemies=[{...e,x:ex,z:west.z,homeX:ex,homeZ:west.z,hp:3,stun:20,cooldown:10}];
  g.attack();for(let i=0;i<120&&!g.attackHit;i++)g.update(dt);
  assert(g.attackHit);assert.equal(g.enemies[0].hp,2);assert.equal(g.charge,1);
  assert(Math.hypot(g.enemies[0].x-west.x,g.enemies[0].z-west.z)>=r+.4-1e-8);
 }
 // Actual ordinary fight beside the east village: previously the spirit
 // became stuck in the wall and could never reach the stationary hero.
 const g=new Game(),e=g.enemies[0],ex=east.x+cottageBlocker(east.r)+.48;g.x=ex+2;g.z=east.z;g.y=height(g.x,g.z);g.supportY=g.y;g.face=-Math.PI/2;g.yaw=-Math.PI/2;
 g.enemies=[{...e,x:ex,z:east.z,homeX:ex,homeZ:east.z,hp:3,stun:20,cooldown:10}];
 tick(g,12);g.attack();while(!g.attackHit)tick(g,1);
 assert.equal(g.hp,5);assert.equal(g.enemies[0].hp,2);const hitX=g.enemies[0].x;
 tick(g,90);assert(g.enemies[0].x>hitX+.3,'spirit resumes chasing outside the wall');assert.equal(g.hp,4,'ordinary enemy attack still succeeds');
 console.log('PASS: spirit recoil respects houses, mill and trunk boundaries along entire path; open ground damage and follow-up enemy attack preserved');
}
{
 const {prismGroundPatch}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 // The actual ground grid has 0.625 spacing and a fixed diagonal.
 const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=height(a,b),h10=height(a+.625,b),h01=height(a,b+.625),h11=height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
 const {coveLinkTrail}=require(process.argv[2]+'/island.js');
 for(const [x,z] of [[32,-26],[-21,35],[19,-2],[0,19],[-11,3],[16,-4],...coveLinkTrail])for(const angle of [0,.61,1.57,2.4])for(const elevation of [0,6]){
  const e={id:1,kind:'slash',combo:4,x,z,y:height(x,z)+elevation,angle,time:.33};
  const m=new Mesh();prismGroundPatch(m,e,3.54,.9);const d=m.finish();
  assert.equal(d.length,elevation?84:5376);assert(d.every(Number.isFinite));
  for(let i=0;i<d.length;i+=21){
   for(const [u,v] of [[.33,.33],[.15,.42],[.5,.5],[.1,.1]]){
    const coords=[0,1,2].map(n=>d[i+n]*(1-u-v)+d[i+7+n]*u+d[i+14+n]*v);
    if(!elevation)assert(coords[1]-surface(coords[0],coords[2])>.015,'terrain-fitted triangle must stay above actual rendered ground');
    else assert(coords[1]>e.y+.10&&coords[1]<e.y+.125);
   }
  }
 }
 const empty=new Mesh();prismGroundPatch(empty,{x:0,z:0,y:height(0,0),angle:0},3.54,0);assert.equal(empty.finish().length,0);
 console.log('PASS: fourth contact floor conforms to actual curved terrain, including coastal slopes, and preserves flat elevated supports');
}

{
 const {openingWakeBeat,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let k=0;k<3;k++){
  assert.equal(openingWakeBeat(0,k).power,0);assert.equal(openingWakeBeat(.437,k).power,0);
  assert(openingWakeBeat(.20,k).power>.5);assert(openingWakeBeat(.28,k).separation>openingWakeBeat(.12,k).separation);
  for(let i=0;i<44;i++)assert(Object.values(openingWakeBeat(i/100,k)).every(Number.isFinite));
 }
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<45;i++){
  const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:1,preparedAt:0,time:.3,x:3,z:8,y:height(3,8)+elevation,angle},i/100);
  const d=m.finish();assert(d.every(Number.isFinite)&&d.length<90000);if(i/100>=.437)assert.equal(d.length,0);
 }
}
console.log('PASS: opening wake sheds three bounded strands on the existing world-space arc, original lifetime');

{
 const {STAMINA_MAX,GLIDE_DRAIN,GLIDE_FALL_SPEED,gliderMesh}=require(process.argv[2]+'/glider.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const dt of [1/120,1/60,1/30,.05]){
  const a=safe();a.x=0;a.z=20;a.y=height(0,20)+23;a.air=true;a.vy=-4;a.jumpHeld=true;
  for(let i=0;i<Math.round(1/dt);i++)a.update(dt);
  assert(a.gliding&&a.glideOpen>.99&&Math.abs(a.stamina-(STAMINA_MAX-GLIDE_DRAIN))<.2);
  assert(Math.abs(a.vy+GLIDE_FALL_SPEED)<1e-8);
  const before=a.stamina;a.hero=1;assert.equal(a.stamina,before);a.update(dt);assert(a.stamina<before);
  a.jumpHeld=false;for(let i=0;i<Math.ceil(.20/dt);i++)a.update(dt);
  assert(!a.gliding&&a.glideOpen===0&&a.vy<-GLIDE_FALL_SPEED);
  const released=a.stamina;a.jumpHeld=true;a.update(dt);assert(a.gliding&&a.stamina<released);
  a.stamina=.25;a.update(.05);assert.equal(a.stamina,0);assert(!a.gliding);
  for(let i=0;i<Math.ceil(.30/dt);i++)a.update(dt);assert(!a.gliding&&a.stamina===0&&a.glideOpen===0);
  a.jumpHeld=false;for(let i=0;i<Math.ceil(8/dt);i++)a.update(dt);
  assert(!a.air&&a.stamina===STAMINA_MAX);
  a.y=height(0,20)+7;a.air=true;a.vy=-4;a.jumpHeld=true;a.update(dt);a.attack();assert(a.plungeActive&&!a.gliding&&a.glideOpen===0);
  a.respawn();assert(a.stamina===STAMINA_MAX&&!a.gliding&&a.glideOpen===0);
 }
 for(const angle of [0,.61,Math.PI,4.7])for(const open of [0,.01,.25,.5,1]){
  const m=new Mesh();gliderMesh(m,[-.5,2,0],[.5,2,0],angle,open,3.8);
  const data=m.finish();assert(data.every(Number.isFinite)&&data.length<85000);
  if(open===0)assert.equal(data.length,0);else assert(data.length>100);
 }
}
console.log('PASS: shared stamina, hold/release, depletion, grounded recovery, aerial attack cancellation and bounded wind-sail geometry at four steps');

{
 const {plungeFrontProfile,plungeColumn}=require(process.argv[2]+'/dive.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let t=0;t<86;t++)for(let i=0;i<76;i++){
  const p=plungeFrontProfile(i*Math.PI/38,t/100,.8);assert(Object.values(p).every(Number.isFinite));
  assert(p.radius>.75&&p.radius<1.3&&p.lip>=.16&&p.lip<=.46&&p.reach<1.31&&p.shine>=.28&&p.shine<=1);
 }
 const a=plungeFrontProfile(-.055,0,1),b=plungeFrontProfile(Math.PI/4-.055,0,1);
 assert(a.radius>b.radius+.15&&a.height>b.height+.23&&a.lip>b.lip+.25);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<87;i++){
  const e={id:881,kind:'plunge',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:1};
  const m=new Mesh();plungeColumn(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite)&&d.length<200000);
  if(i>=86)assert.equal(d.length,0);
 }
}
console.log('PASS: rolling plunge pressure front with four travelling lobes and tapered streamlets, bounded mesh and original lifetime');

{
 const {riftBankBeat,riftBeat,RIFT_LIFE,drawRift}=require(process.argv[2]+'/rift.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(riftBankBeat(.1,10,1,7,1).f,0);
 assert(riftBankBeat(.20,3,-1,26,1).width>riftBankBeat(.09,3,-1,26,1).width);
 assert(riftBankBeat(.24,3,1,26,1).h>riftBankBeat(.08,3,1,26,1).h);
 for(let t=0;t<163;t++)for(const d of [.12,3,7.45,12,19])for(const side of [-1,1]){
  const q=riftBeat(t/100),b=riftBankBeat(t/100,d,side,q.front,q.light);
  assert(Object.values(b).every(Number.isFinite)&&b.width>=1&&b.width<6&&b.h>=0&&b.f>=0&&b.f<=1);
 }
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(const age of [.05,.1,.2,.3,.45,.6,.85,1.3,1.62]){
  const m=new Mesh(),solid=new Mesh(),e={...groundCast,angle,y:groundCast.y+elevation};drawRift(m,solid,e,age);
  assert(m.finish().every(Number.isFinite)&&m.finish().length<300000&&solid.finish().every(Number.isFinite));
  if(age>=RIFT_LIFE)assert(!m.finish().length&&!solid.finish().length);
 }
}
console.log('PASS: rolling rift bank pressure sheet preserves actual arrival, finite bounds and expiry');

// RUNNING SLIDE: exploration controls and continuous ground motion.
{
 const {SLIDE_DURATION,SLIDE_START_SPEED,SLIDE_END_SPEED}=require(process.argv[2]+'/play.js');
 const {STAMINA_MAX}=require(process.argv[2]+'/glider.js');
 const {obstacles}=require(process.argv[2]+'/island.js');
 const running=()=>{const a=safe();a.yaw=0;a.stickY=-1;a.run=true;a.pace=9;return a;};
 for(const dt of [.05,1/30,1/60,1/120]){
  const a=running(),z=a.z;
  assert(a.slideReady&&a.slide());assert(!a.slide()&&a.slideLeft===SLIDE_DURATION);
  a.stickY=0;a.run=false;let maxPose=0;
  for(let i=0;i<Math.ceil(SLIDE_DURATION/dt)+1;i++){a.update(dt);maxPose=Math.max(maxPose,a.slideBlend);}
  assert(Math.abs(z-a.z-SLIDE_DURATION*(SLIDE_START_SPEED+SLIDE_END_SPEED)/2)<1e-6,'frame-independent deceleration');
  assert(!a.air&&a.slideLeft===0&&a.slideBlend===0&&maxPose>.95&&a.stamina===STAMINA_MAX&&a.invulnerable===0&&a.fxEvents.length===0);
  assert(!a.slide()); // no held movement, no chaining
  const steer=running();steer.slide();steer.stickY=0;steer.stickX=1;let elapsed=0,previous=steer.slideAngle;
  for(let i=0;i<Math.ceil(.4/dt);i++){steer.update(dt);elapsed+=dt;assert(Math.abs(steer.slideAngle-previous)<=2.8*dt+1e-8);previous=steer.slideAngle;}
  assert(steer.x>.3&&Math.abs(steer.slideAngle-Math.PI)<=elapsed*2.8+1e-8);
  const b=running();const [ox,oz,r]=obstacles[0];b.x=ox;b.z=oz+3;b.y=height(b.x,b.z);b.slide();b.stickY=0;
  for(let i=0;i<Math.ceil(.9/dt);i++){b.update(dt);assert(Math.hypot(b.x-ox,b.z-oz)>=r+.32-1e-8);}
  assert(b.slideLeft===0&&b.z>oz);
  const c=running();const p=platforms[3];c.x=p.x;c.z=p.z-.8;c.y=p.y;c.slide();c.stickY=0;
  for(let i=0;i<Math.ceil(.35/dt);i++)c.update(dt);assert(c.air&&c.slideLeft===0,'leaving high support cancels slide');
 }
 const walking=running();walking.pace=5.25;assert(!walking.slideReady&&!walking.slide());
 walking.pace=9;walking.jump();assert(!walking.slide());
 for(const action of ['jump','dash','attack','heavyAttack','skill','ultimate']){
  const a=running();a.charge=3;assert(a.slide());a[action]();assert.equal(a.slideLeft,0,action+' cancels slide');
 }
 const paused=running();paused.slide();paused.paused=true;paused.clear();paused.update(1);assert(paused.slideLeft===0&&!paused.slideReady);paused.respawn();assert(paused.slideLeft===0&&paused.slideCooldown===0);
 const hit=running();hit.slide();hit.enemies=[{x:hit.x,z:hit.z-.4,homeX:hit.x,homeZ:hit.z-.4,hp:3,stun:0,windup:.01,cooldown:0,flash:-5,face:0}];hit.update(1/60);assert(hit.hp===4&&hit.slideLeft===0,'slide never grants invulnerability');
}
console.log('PASS: running slide momentum, limited steering, collision and ledges at four update rates; no stamina/iframe changes; action, damage and pause cancellation');

{
 const {archipelago}=require(process.argv[2]+'/landscape.js');
 const a=archipelago().finish(),b=archipelago().finish();
 assert(a.length===715092&&a.length%21===0&&a.every(Number.isFinite));
 assert.deepEqual(a,b);let min=Infinity,max=0;
 for(let i=0;i<a.length;i+=7){const r=Math.hypot(a[i],a[i+2]);min=Math.min(min,r);max=Math.max(max,r);}
 assert(min>65&&max<280);
}
console.log('PASS: distant archipelago mesh deterministic, finite, outside playable shore, lower vertex count');

{
 const {prismFloorSignal,prismFloorTraces}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(prismFloorSignal(.31).power,0);assert(prismFloorSignal(.42).power>.95);
 assert(prismFloorSignal(.65).reach>prismFloorSignal(.36).reach+1);assert.equal(prismFloorSignal(.82).power,0);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let t=0;t<120;t++){
  const e={id:881,kind:'slash',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:4};
  const m=new Mesh();prismFloorTraces(m,e,3.54,t/100);const d=m.finish();
  assert(d.every(Number.isFinite)&&d.length<26000);
  if(t<=31||t>=82)assert.equal(d.length,0);
  if(elevation)for(let i=0;i<d.length;i+=7)assert(Math.hypot(d[i]-e.x,d[i+2]-e.z)<3.54);
 }
}
console.log('PASS: prism contact traces expand across terrain and expire; elevated casts retain only bounded rim');
// Append to tests/wind-game.cjs. Existing imports are intentionally untouched.
{
  const { lookoutPlatforms, lookoutApproach, lookoutCrystal, crystalPositions, radius } = require(process.argv[2]+'/island.js');
  const { lookoutMarkers } = require(process.argv[2]+'/scenery.js');
  assert.equal(crystalPositions.length,23);
  assert.deepEqual(crystalPositions[15], { x: lookoutCrystal.x, z: lookoutCrystal.z, y: lookoutCrystal.y+1.08 });
  const mesh = lookoutMarkers().finish();
  assert(mesh.length > 0 && mesh.length < 7000 && mesh.every(Number.isFinite));
  for (const p of lookoutPlatforms) {
    for(let i=0;i<64;i++){
      const a=i*Math.PI/32,x=p.x+p.r*Math.cos(a),z=p.z+p.r*Math.sin(a);
      assert(radius(x,z)<50.2,'lookout rim lies within playable island');
      assert(height(x,z)<p.y-.50,'lookout top is not buried in terrain');
    }
  }
  for(const fps of [20,30,60,120]){
    const hero = new Game(); hero.run=true; // live enemies; starts at real spawn
    const travel=(p,jump=false)=>{
      if(jump)hero.jump();
      for(let i=0;i<fps*5;i++){
        const dx=p.x-hero.x,dz=p.z-hero.z,dist=Math.hypot(dx,dz);
        hero.stickX=dist>.15?dx/dist:0;hero.stickY=dist>.15?dz/dist:0;
        hero.update(1/fps);
        if(!hero.air&&Math.hypot(hero.x-p.x,hero.z-p.z)<.25&&(!jump||Math.abs(hero.y-p.y)<.06))return true;
      }
      return false;
    };
    for(const p of [{x:2,z:27},{x:14,z:29},{x:23.6,z:27.5},lookoutApproach])assert(travel(p),'walk to coastal approach');
    for(const p of lookoutPlatforms)assert(travel(p,true),'continuous jump to lookout');
    assert.equal(hero.hp,5);
    assert(hero.collected&(1<<15));
    assert(Math.abs(hero.y-lookoutCrystal.y)<.06);
  }
  console.log('PASS: real coastal lookout route from spawn, three shared landing surfaces, crystal index15 at 20/30/60/120fps with live enemies; finite markers and full playable rim');
}
// FIRST NPC: optional crystal quest and durable one-time reward.
{
 const {KEEPER,keeperHeight,keeperNearby,questCrystalBit,decodeQuest,encodeQuest,keeperMesh,keeperMarker}=require(process.argv[2]+'/quest.js');
 const {crystalPositions}=require(process.argv[2]+'/island.js');
 const target=crystalPositions[KEEPER.crystal];
 const walk=(a,x,z,stop=.25)=>{
  a.yaw=0;a.run=false;
  for(let i=0;i<600;i++){
   const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
   if(d<stop){a.stickX=a.stickY=0;return true;}
   a.stickX=dx/d;a.stickY=dz/d;a.update(1/60);
  }
  a.stickX=a.stickY=0;return false;
 };
 const a=safe();assert(!a.talkKeeper()&&a.coins===0&&a.keeperQuest==='offered');
 assert(walk(a,KEEPER.x,KEEPER.z,1.3));assert(a.keeperNear&&a.canTalk);
 assert(a.talkKeeper()&&a.keeperQuest==='seeking'&&a.coins===0&&!a.talkKeeper());
 assert(walk(a,0,18));assert(walk(a,target.x,17));assert(walk(a,target.x,target.z,.4));
 assert(a.keeperQuest==='return'&&a.coins===0&&(a.collected&questCrystalBit)&&!a.talkKeeper());
 assert(walk(a,target.x,17));assert(walk(a,0,18));assert(walk(a,KEEPER.x,KEEPER.z,1.3));
 a.paused=true;assert(!a.talkKeeper());a.paused=false;a.air=true;assert(!a.talkKeeper());a.air=false;
 assert(a.talkKeeper()&&a.keeperQuest==='complete'&&a.coins===25&&(a.collected&questCrystalBit));
 for(let i=0;i<8;i++)assert(!a.talkKeeper()&&a.coins===25);
 a.respawn();assert(a.keeperQuest==='complete'&&a.coins===25&&a.collected&questCrystalBit);
 for(const state of ['offered','seeking','return','complete']){
  const b=safe();b.restoreKeeperQuest(decodeQuest(encodeQuest(state)));assert(b.keeperQuest===state);
  assert(b.coins===(state==='complete'?25:0));
  assert(Boolean(b.collected&questCrystalBit)===(state==='return'||state==='complete'));
  b.x=KEEPER.x;b.y=keeperHeight;b.z=KEEPER.z;
  if(state==='complete')assert(!b.talkKeeper()&&b.coins===25);
 }
 for(const raw of [null,'','{broken','{"v":2,"keeper":"complete"}','{"v":1,"keeper":"INVALID"}','{"coins":25}'])assert.equal(decodeQuest(raw),'offered');
 const pre=safe();pre.collected=questCrystalBit;pre.x=KEEPER.x;pre.y=keeperHeight;pre.z=KEEPER.z;
 assert(pre.talkKeeper()&&pre.keeperQuest==='return'&&pre.coins===0);assert(pre.talkKeeper()&&pre.coins===25&&pre.collected===questCrystalBit);
 assert(!keeperNearby(KEEPER.x,keeperHeight+1.5,KEEPER.z));
 for(const mesh of [keeperMesh(),keeperMarker(false),keeperMarker(true)])assert(mesh.finish().length>100&&mesh.finish().length<150000&&mesh.finish().every(Number.isFinite));
}
console.log('PASS: keeper quest actual walk and crystal interaction, return, one-time coins, precollection, pause/air, respawn, durable save validation and bounded NPC mesh');

{
 const {sealFloorPulse,sealFloorSurface}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(sealFloorPulse(.025).power,0);assert(sealFloorPulse(.18).power>.99);
 assert(sealFloorPulse(.24).front>sealFloorPulse(.09).front+.55);assert.equal(sealFloorPulse(.58).power,0);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let t=0;t<70;t++){
  const e={id:882,kind:'skillburst',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
  const m=new Mesh();sealFloorSurface(m,e,t/100);const d=m.finish();assert(d.length<=4200&&d.every(Number.isFinite));
  if(t<=2||t>=58||elevation)assert.equal(d.length,0);
  for(let i=0;i<d.length;i+=7){assert(Math.abs(d[i+1]-height(d[i],d[i+2])-.16)<.001);assert(d[i+6]>=0&&d[i+6]<=.385);}
 }
}
console.log('PASS: translucent Seal square pulse follows real terrain, bounded alpha/mesh, skips elevated casts and expires');
// Append to tests/wind-game.cjs. Existing lookout count assertion must be 17.
{
  const { millLift, ridgeApproach, ridgeLanding, crystalPositions, platforms, currents, radius, height } = require(process.argv[2]+'/island.js');
  const { ridgeMarkers, terrain, meadow } = require(process.argv[2]+'/scenery.js');
  assert.equal(platforms[8],ridgeLanding);
  assert.equal(currents[1],millLift);
  assert.deepEqual(crystalPositions[16], {x:ridgeLanding.x,z:ridgeLanding.z,y:ridgeLanding.y+1.08});
  assert.equal(crystalPositions.length,23);
  const marker=ridgeMarkers().finish();
  assert(marker.length>0&&marker.length<12000&&marker.every(Number.isFinite));
  assert(terrain().finish().every(Number.isFinite));
  assert(meadow().every(x=>x.mesh.finish().every(Number.isFinite)));
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32,x=ridgeLanding.x+ridgeLanding.r*Math.cos(a),z=ridgeLanding.z+ridgeLanding.r*Math.sin(a);
    assert(radius(x,z)<50.2);
    assert(height(x,z)<ridgeLanding.y-1);
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const steer=q=>{
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;return d;
    };
    const walk=q=>{for(let i=0;i<fps*8;i++){const d=steer(q);g.update(1/fps);if(d<.25)return true;}return false};
    for(const q of [{x:-1,z:23},{x:-1,z:8},{x:-.5,z:-12},{x:-7,z:-14},{x:-15,z:-20},ridgeApproach])assert(walk(q),'walk to mill from real spawn');
    let rose=false;
    for(let i=0;i<fps*5;i++){steer(millLift);g.update(1/fps);if(g.inCurrent && g.y>millLift.top-.1){rose=true;break;}}
    assert(rose,'grounded updraft achieves flight height');
    g.jumpHeld=true;let glided=false;
    for(let i=0;i<fps*7;i++){
      const d=steer(ridgeLanding);
      if(d<.25)g.jumpHeld=false;
      g.update(1/fps);glided||=g.gliding;
      if(!g.air&&Math.abs(g.y-ridgeLanding.y)<.06&&d<.3)break;
    }
    assert(glided&&g.stamina<95&&g.stamina>60);
    assert(!g.air&&Math.abs(g.y-ridgeLanding.y)<.06);
    assert(g.collected&(1<<16));
    assert.equal(g.hp,5);
  }
  console.log('PASS: mill ridge from live spawn, grounded lift, real glide and landing, crystal16, finite ring and landing geometry at 20/30/60/120fps');
}
// WORLD CURRENCY: independent finite source ledger, migrated keeper saves.
{
 const {coinPositions,freshCurrency,dropSpiritCoin,collectCoins,coinBalance,decodeProgress,encodeProgress,coinMesh,WORLD_TOKEN_VALUE,SPIRIT_TOKEN_VALUE}=require(process.argv[2]+'/currency.js');
 const {enemySpawns,obstacles,platforms,radius}=require(process.argv[2]+'/island.js');
 const {KEEPER,keeperHeight,encodeQuest}=require(process.argv[2]+'/quest.js');
 const first=coinPositions[0];
 assert.equal(coinPositions.length,12);
 for(const c of coinPositions){assert(radius(c.x,c.z)<49&&c.y>.8);
  assert(obstacles.every(([a,b,r])=>Math.hypot(c.x-a,c.z-b)>r+1));
  assert(platforms.every(p=>Math.hypot(c.x-p.x,c.z-p.z)>p.r+1));}
 assert(coinMesh().finish().length<12000&&coinMesh().finish().length>100&&coinMesh().finish().every(Number.isFinite));
 for(const dt of [.05,1/30,1/60,1/120]){
  const a=safe();a.yaw=0;a.stickY=-1;
  for(let i=0;i<Math.ceil(.9/dt);i++)a.update(dt);
  assert(a.currency.ground&1);assert.equal(a.coins,WORLD_TOKEN_VALUE,'actual ground movement picks first coin once');
  a.stickY=0;a.x=first.x;a.z=first.z;a.y=height(a.x,a.z);a.update(dt);assert.equal(a.coins,1);
  const high=safe();high.x=first.x;high.z=first.z;high.y=first.y+5;high.air=true;high.update(dt);assert.equal(high.coins,0);
 }
 const g=new Game(),e=g.enemies[0];g.enemies=[e];g.x=e.x;g.z=e.z+3;g.y=height(g.x,g.z);g.yaw=0;g.face=Math.PI;e.hp=1;e.stun=8;
 g.skill();while(g.skillLeft>0)g.update(1/60);
 assert.equal(e.hp,0);assert.equal(g.defeated,1);const drop=g.currency.spirits[0];assert(drop&&!drop.taken);assert.equal(g.coins,0);
 // Reload before collecting. Preserve the world pickup even if the ordinary
 // combat test repopulates spirits; they cannot mint another reward.
 const load=safe();load.restoreProgress(decodeProgress(encodeProgress({keeper:g.keeperQuest,currency:g.currency})));
 assert.deepEqual(load.currency.spirits[0],drop);assert.equal(load.coins,0);
 load.x=drop.x;load.z=drop.z;load.y=height(drop.x,drop.z);load.update(1/60);
 assert.equal(load.coins,SPIRIT_TOKEN_VALUE);assert(load.currency.spirits[0].taken);
 const previous=load.currency;assert.strictEqual(dropSpiritCoin(previous,0,...enemySpawns[0]),previous);
 assert.strictEqual(dropSpiritCoin(previous,-1,0,0),previous);assert.strictEqual(dropSpiritCoin(previous,1.3,0,0),previous);
 load.respawn();assert.equal(load.coins,3);
 load.restoreKeeperQuest('return');load.x=KEEPER.x;load.z=KEEPER.z;load.y=keeperHeight;load.invulnerable=0;
 assert(load.talkKeeper());assert.equal(load.coins,28);assert(!load.talkKeeper());
 let mixed=collectCoins(load.currency,first.x,height(first.x,first.z),first.z);assert.equal(coinBalance('complete',mixed),29);
 assert.strictEqual(collectCoins(mixed,first.x,height(first.x,first.z),first.z),mixed);
 const restored=safe();restored.restoreProgress(decodeProgress(encodeProgress({keeper:'complete',currency:mixed})));assert(restored.coins===29&&restored.keeperQuest==='complete'&&restored.currency.spirits[0].taken);
 for(const keeper of ['offered','seeking','return','complete']){const migrated=decodeProgress(encodeQuest(keeper));assert.deepEqual(migrated,{keeper,currency:freshCurrency()});assert.equal(coinBalance(migrated.keeper,migrated.currency),keeper==='complete'?25:0);}
 assert.equal(decodeProgress('{oops').keeper,'offered');
 const corrupt=decodeProgress(JSON.stringify({v:2,keeper:'complete',currency:{ground:-1,spirits:[{x:9999,z:9999,taken:true},{x:0,z:0,taken:1}]}}));
 assert.equal(coinBalance(corrupt.keeper,corrupt.currency),25);assert.equal(corrupt.currency.ground,0);assert(corrupt.currency.spirits.every(p=>p===null));
 assert.equal(new Game().coins,0); // explicit restart
}
console.log('PASS: real movement coin pickup, actual spirit kill/drop and pending reload, once-per-ID collection, staged quest migration, corruption and fresh restart');

{
 const {chargedLens,chargedLensBeat}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(chargedLensBeat(.035).power,0);assert(chargedLensBeat(.15).power>.99);
 assert(chargedLensBeat(.32).r>chargedLensBeat(.08).r+1.8);assert.equal(chargedLensBeat(.48).power,0);
 for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let t=0;t<58;t++){
  const e={id:883,kind:'heavystrike',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};
  const m=new Mesh();chargedLens(m,e,t/100);const d=m.finish();assert(d.length<=11760&&d.every(Number.isFinite));
  if(t<=3||t>=48)assert.equal(d.length,0);
  for(let k=0;k<d.length;k+=7){assert(d[k+1]>(elevation?e.y:height(d[k],d[k+2]))+.3);assert(Math.hypot(d[k]-e.x,d[k+2]-e.z)<5.4);}
  const no=new Mesh();chargedLens(no,{...e,kind:'counterstrike'},.15);assert.equal(no.finish().length,0);
 }
}
console.log('PASS: independent charged-attack crossed pressure ribbons, bounded elevation and expiry; counter unchanged');
// Append to tests/wind-game.cjs. Existing total crystal assertions update to 18.
{
  const {windRuin:w,ruinApproach:a,ruinLanding:p,platforms,crystalPositions,height,radius}=require(process.argv[2]+'/island.js');
  const {windRuinMesh,ruinMarkers}=require(process.argv[2]+'/scenery.js');
  assert.equal(platforms[9],p);
  assert.equal(crystalPositions.length,23);
  assert.deepEqual(crystalPositions[17],{x:p.x,z:p.z,y:p.y+1.08});
  const body=windRuinMesh().finish(),markers=ruinMarkers().finish();
  assert(body.length>0&&body.length<30000&&body.every(Number.isFinite));
  assert(markers.length>0&&markers.length<3000&&markers.every(Number.isFinite));
  for(let i=0;i<body.length;i+=7){
    const x=body[i],y=body[i+1],z=body[i+2];
    assert(x>=w.minX-.001&&x<=w.maxX+.001&&y>=w.baseY-.001&&y<=w.topY+.012);
    assert(z>=w.minZ-.035&&z<=w.maxZ+.035);
  }
  for(let i=0;i<64;i++){
    const t=i*Math.PI/32,x=p.x+p.r*Math.cos(t),z=p.z+p.r*Math.sin(t);
    assert(radius(x,z)<50.2&&height(x,z)<p.y-1);
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*8;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [{x:2,z:27},{x:12,z:28},{x:12,z:36.7},a])assert(walk(q),'reachable ruin approach without passing through wall');
    assert(g.z>w.maxZ+.8&&g.hp===5);
  }
  console.log('PASS: wind-carved ruin mesh uses declared collision bounds; reachable southern approach with live enemies at 20/30/60/120fps');
}
// HORIZONTAL WIND WALL: actual run parallel to south face, one deliberate wall jump per landing.
{
 const {windRuin,ruinLanding,ruinWallLaunch}=require(process.argv[2]+'/island.js');
 const {WALL_DRAIN,WALL_SPEED,WALL_DROP,WALL_JUMP_VY,wallCollision,wallTop,wallFaceZ}=require(process.argv[2]+'/wall-run.js');
 const steer=(g,x,z,dt)=>{for(let i=0;i<Math.ceil(12/dt);i++){const d=Math.hypot(x-g.x,z-g.z);if(d<.17)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);}g.stickX=g.stickY=0;};
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const approach=(g,dt)=>{g.stickY=-1;g.jump();for(let i=0;i<Math.ceil(1/dt)&&!g.wallJumpReady;i++)g.update(dt);assert(g.wallJumpReady&&!g.wallRunning&&g.air);};
 const fixture=(dt,x=17.8)=>{const a=safe();a.x=x;a.z=37.05;a.y=height(a.x,a.z);approach(a,dt);a.stickX=1;a.stickY=0;wait(a,dt,.12);assert(a.wallRunning);return a;};
 for(const dt of [.05,1/30,1/60,1/120]){
  const a=new Game();for(const [x,z] of [[2,27],[12,28],[12,36.7],[ruinWallLaunch.x,ruinWallLaunch.z]])steer(a,x,z,dt);
  assert(a.hp===5&&!a.air&&a.y>3.9&&a.wallHint);
  approach(a,dt);const x0=a.x,y0=a.y;assert(a.z<=wallFaceZ+.075);
  a.stickY=0;a.stickX=1;wait(a,dt,.55);
  assert(a.wallRunning&&a.wallJumpReady&&a.wallDirection===1&&Math.abs(a.face-Math.PI/2)<.01&&!a.gliding);
  assert(a.x-x0>3.2&&a.x-x0<4.2&&Math.abs(a.z-wallFaceZ)<.01&&a.y<=y0&&y0-a.y<.4,'horizontal run, never ascent');
  assert(a.stamina>80&&a.stamina<93);const shared=a.stamina;a.hero=1;assert.equal(a.stamina,shared);
  const start=[a.x,a.y,a.z],at=a.time;a.jump();assert(a.wallJumpUsed&&!a.wallRunning&&a.wallJumpAt===at&&a.jumpAt===at&&a.vy===WALL_JUMP_VY);assert.deepEqual(a.jumpOrigin,start);
  a.jump();assert.equal(a.wallJumpAt,at);a.stickX=0;a.stickY=-1;
  for(let i=0;i<Math.ceil(1/dt);i++){a.update(dt);if(i===0)assert(a.z>start[2],'outward physical jump');if(a.air){a.jump();assert.equal(a.wallJumpAt,at);}if(a.z<34.85)break;}
  a.stickX=a.stickY=0;wait(a,dt,.7);assert(!a.air&&!a.wallJumpUsed&&wallTop(a.x,a.z,a.y)&&a.y===windRuin.topY);
  steer(a,21.7,34.8,dt);steer(a,ruinLanding.x,ruinLanding.z,dt);wait(a,dt,.5);assert(a.collected&(1<<17)&&a.hp===5);
  // Ordinary grounded walk is blocked. Forward jump at the marked face
  // starts a horizontal run near its apex, never a second upward jump.
  // A distinct second press is required.
  const walked=safe();walked.x=17.8;walked.z=37.05;walked.y=height(walked.x,walked.z);walked.stickY=-1;wait(walked,dt,.8);assert(walked.z>=wallFaceZ-.001&&!walked.wallRunning&&!walked.wallJumpReady);
  walked.jump();walked.jumpHeld=true;wait(walked,dt,.5);assert(walked.wallRunning&&!walked.wallJumpUsed&&walked.wallJumpAt<0&&walked.vy===-WALL_DROP);
  const both=fixture(dt),right=both.x,level=both.y;both.stickX=-1;wait(both,dt,.22);assert(both.wallRunning&&both.wallDirection===-1&&both.x<right-1&&both.y<=level&&Math.abs(both.face+Math.PI/2)<.01);
  const drained=fixture(dt),s=drained.stamina,y=drained.y,x=drained.x;drained.update(dt);assert(Math.abs(s-drained.stamina-WALL_DRAIN*dt)<1e-6&&Math.abs(drained.x-x-WALL_SPEED*dt)<.001&&Math.abs(y-drained.y-WALL_DROP*dt)<.001);
  drained.stamina=.1;drained.update(dt);assert(!drained.wallRunning&&drained.stamina===0&&drained.wallBlocked);drained.update(dt);assert(!drained.wallRunning);
  const released=fixture(dt);released.stickX=0;released.stickY=0;const before=released.stamina;released.update(dt);assert(!released.wallRunning&&released.stamina===before);
  const turned=fixture(dt);turned.stickX=0;turned.stickY=1;turned.update(dt);assert(!turned.wallRunning);
  const attacked=fixture(dt);attacked.attack();assert(!attacked.wallRunning&&attacked.plungeActive);
  const hit=fixture(dt);hit.y=height(hit.x,hit.z)+.6;hit.enemies=[{x:hit.x,z:hit.z+.4,homeX:hit.x,homeZ:hit.z+.4,hp:3,stun:0,windup:.001,cooldown:0,flash:-5,face:0}];hit.update(dt);assert(hit.hp===4&&!hit.wallRunning);
  const dashed=fixture(dt);dashed.dash();assert(!dashed.wallRunning&&dashed.dashLeft>0);
  const paused=fixture(dt);paused.jump();assert(paused.wallJumpUsed);paused.clear();paused.paused=true;assert(!paused.wallRunning&&paused.wallJumpUsed);paused.respawn();assert(!paused.wallRunning&&!paused.wallBlocked&&!paused.wallJumpUsed&&paused.wallJumpAt<0&&paused.stamina===100);
  // A fresh ground landing resets the one-jump permission; no in-air chain.
  const off=fixture(dt);off.jump();off.stickX=0;off.stickY=1;wait(off,dt,1.8);assert(!off.air&&!off.wallJumpUsed);off.stickY=-1;off.jump();assert(off.air&&!off.wallJumpUsed);
 }
 const w=windRuin;assert.deepEqual(wallCollision(13,34.8,13.4,34.8,3),[w.minX-.32,34.8]);
 assert.deepEqual(wallCollision(23,34.8,22.2,34.8,3),[w.maxX+.32,34.8]);
 assert.deepEqual(wallCollision(17,33.5,17,34.1,3),[17,w.minZ-.32]);
 assert.deepEqual(wallCollision(17,36,17,35.6,3),[17,w.maxZ+.32]);
}
console.log('PASS: true horizontal wall run both directions, one deliberate physical wall jump, shared stamina, release/exhaustion/cancel, real crystal17 route and unchanged collision at four rates');

{
 const {wallBlockFraction}=require(process.argv[2]+'/wall-run.js');
 const {enemyRecoil}=require(process.argv[2]+'/play.js');
 assert(wallBlockFraction(17,37,17,32)<.4);assert(wallBlockFraction(17,35.805,17,37)===1);
 assert(wallBlockFraction(12,37,12,32)===1);assert(wallBlockFraction(17,32,17,37)<.4);
 const [x,z]=enemyRecoil(17,37,17,32);assert(x===17&&z>35.8049&&z<35.806);
 for(const dt of [.05,1/30,1/60,1/120]){
  const g=safe();g.x=17;g.z=33.85;g.y=height(g.x,g.z);g.enemies=[{x:17,z:35.88,homeX:17,homeZ:36.4,hp:3,stun:0,windup:.01,cooldown:0,flash:-5,face:0}];
  for(let i=0;i<Math.ceil(2/dt);i++)g.update(dt);
  assert(g.enemies[0].z>=35.804&&g.hp===5,'spirit cannot cross or hit through wall');
 }
}
console.log('PASS: new ruin also blocks enemy movement, line of attack and swept recoil');
{
 const {gateOuterEdge,gateOuterBeat,gateBeat}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(const angle of [0,.73,1.8,Math.PI])for(const elevated of [false,true]){
  const e={id:158,kind:'slash',combo:3,time:0,x:3,z:-13,y:elevated?14.4:height(3,-13),angle};
  let peak=0;
  for(let i=0;i<110;i++){
   const age=i/100,m=new Mesh();gateOuterEdge(m,e,age);const data=m.finish();
   assert(data.every(Number.isFinite)&&data.length<=12500);
   if(age===0||age>=1.02||gateOuterBeat(age).power<.008){assert.equal(data.length,0);continue;}
   for(let j=0;j<data.length;j+=7){
    const x=data[j],y=data[j+1],z=data[j+2];const sideways=Math.abs(-(x-e.x)*Math.cos(angle)+(z-e.z)*Math.sin(angle));
    peak=Math.max(peak,sideways);
    assert(sideways<=gateOuterBeat(age).extent+.15);
    assert(elevated?y>e.y+.3&&y<e.y+.95:y>height(x,z)-.06);
   }
  }
  assert(peak>gateBeat(.67).spread+1.6);
  const m=new Mesh();gateOuterEdge(m,{...e,combo:2},.235);assert.equal(m.finish().length,0);
 }
 console.log('PASS: low gate pressure edge extends beyond both apertures at locked world origin, terrain/elevation, expiry and bounded mesh');
}
{
  const {mainShrine:s,shrinePosts,obstacles,height}=require(process.argv[2]+'/island.js');
  const {windShrine,shrineMarkers}=require(process.argv[2]+'/scenery.js');
  assert.deepEqual(s,{x:0,z:-20,r:2.4});
  assert(shrinePosts.every(p=>obstacles.includes(p)));
  for(const [x,z,r] of obstacles)assert(Math.hypot(x-s.x,z-s.z)>r+.32,'shrine interaction center unobstructed');
  const gate=windShrine().finish(),rose=shrineMarkers().finish();
  assert(gate.length>0&&gate.length<24000&&gate.every(Number.isFinite));
  assert(rose.length>0&&rose.length<5000&&rose.every(Number.isFinite));
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    for(let i=0;i<fps*10;i++){
      const dx=s.x-g.x,dz=s.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;
      g.update(1/fps);
      if(d<.25)break;
    }
    assert(Math.hypot(g.x-s.x,g.z-s.z)<.25,'reach shrine from spawn with live enemies');
    assert(!g.air&&Math.abs(g.y-height(g.x,g.z))<.06&&g.hp===5);
  }
  console.log('PASS: grounded shrine center and real post obstacles, finite gate and wind rose geometry, reachable from actual spawn at 20/30/60/120fps');
}
// MAIN OBJECTIVE: three actual ground crystals, explicit shrine completion.
{
 const {MAIN_CRYSTALS,MAIN_MASK,MAIN_SHRINE,mainReady,validateMain}=require(process.argv[2]+'/objective.js');
 const {freshCurrency,decodeProgress,encodeProgress,dropSpiritCoin,collectCoins}=require(process.argv[2]+'/currency.js');
 const {crystalPositions,enemySpawns}=require(process.argv[2]+'/island.js');
 const path=(a,targets,dt)=>{
  a.yaw=0;a.run=true;
  for(const p of targets){let reached=false;for(let i=0;i<Math.ceil(8/dt);i++){
   const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);if(d<.3){reached=true;break;}
   a.stickX=dx/d;a.stickY=dz/d;a.update(dt);
  }assert(reached,`walk to ${p.x},${p.z}`);}
  a.stickX=a.stickY=0;a.run=false;
 };
 for(const dt of [.05,1/30,1/60,1/120]){
  const a=safe(),[c0,c1,c3]=MAIN_CRYSTALS.map(i=>crystalPositions[i]);
  assert(!a.mainReady&&!a.finishMain());
  path(a,[{x:c0.x,z:17},c0,{x:6,z:10},{x:0,z:10},c1],dt);
  assert.equal(a.mainCount,2);assert(!a.mainReady&&!a.finishMain());
  path(a,[{x:0,z:7},{x:7,z:7},{x:13,z:8},c3],dt);
  assert(a.mainReady&&a.mainCount===3&&!a.mainComplete&&!a.finishMain());
  path(a,[{x:12,z:6},{x:8,z:0},{x:0,z:-5},{x:0,z:-15},{x:0,z:-18.5}],dt);
  assert(a.shrineNear&&a.canFinishMain&&!a.mainComplete,'all tasks open explicit final interaction');
  a.paused=true;assert(!a.finishMain());a.paused=false;a.air=true;assert(!a.finishMain());a.air=false;
  const old=a.coins;assert(a.finishMain()&&a.mainComplete&&!a.finishMain()&&a.coins===old);
  a.respawn();assert(a.mainComplete&&a.mainCount===3);
  const loaded=safe();loaded.restoreProgress(decodeProgress(encodeProgress({keeper:a.keeperQuest,currency:a.currency,main:{crystals:a.mainCrystals,complete:a.mainComplete}})));
  assert(loaded.mainComplete&&loaded.mainCount===3&&loaded.coins===old);
  assert.equal(loaded.collected,MAIN_MASK,'restore only mandatory collected bits');
 }
 const empty=safe();empty.x=MAIN_SHRINE.x;empty.z=MAIN_SHRINE.z+1;empty.y=height(empty.x,empty.z);assert(empty.shrineNear&&!empty.finishMain());
 empty.collected=MAIN_MASK;empty.attackLeft=.2;assert(!empty.finishMain());empty.attackLeft=0;assert(empty.finishMain());
 assert(!validateMain({crystals:1,complete:true}).complete);assert(!mainReady(validateMain({crystals:Infinity,complete:true}).crystals));
 assert.equal(validateMain({crystals:MAIN_MASK|0x10000,complete:true}).crystals,MAIN_MASK);
 const previous=dropSpiritCoin(freshCurrency(),0,...enemySpawns[0]);
 const currency=collectCoins(previous,enemySpawns[0][0],height(...enemySpawns[0]),enemySpawns[0][1]);
 const legacy=safe();legacy.restoreProgress(decodeProgress(encodeProgress({keeper:'complete',currency})));assert(legacy.mainCount===1&&!legacy.mainComplete&&legacy.coins===28);
 const migrated=safe();migrated.restoreProgress(decodeProgress(encodeProgress({keeper:'complete',currency,main:{crystals:MAIN_MASK,complete:true}})));assert(migrated.coins===28&&migrated.mainComplete&&migrated.keeperQuest==='complete');
 assert(!new Game().mainComplete&&new Game().mainCount===0);
}
console.log('PASS: mandatory ground crystal route at four frame rates, shrine requires explicit interaction, save v3/legacy migration, side quest and wallet preserved');
{
 const {MAIN_CRYSTALS,shrineSigil}=require(process.argv[2]+'/objective.js');
 const {crystalPositions}=require(process.argv[2]+'/island.js');
 const [c0,c1,c3]=MAIN_CRYSTALS.map(i=>crystalPositions[i]);
 for(const dt of [.05,1/30,1/60,1/120]){
  const a=new Game();a.run=true;
  for(const [x,z] of [[c0.x,17],[c0.x,c0.z],[6,10],[0,10],[c1.x,c1.z],[0,7],[7,7],[13,8],[c3.x,c3.z],[12,6],[8,0],[0,-5],[0,-15],[0,-18.5]]){
   let reached=false;for(let i=0;i<800;i++){const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);if(d<.3&&!a.air){reached=true;break;}a.stickX=dx/d;a.stickY=dz/d;a.update(dt);}assert(reached);
  }
  a.stickX=a.stickY=0;a.run=false;assert(a.mainCount===3&&a.hp===5&&a.defeated===0&&a.finishMain());
 }
 const ready=shrineSigil(false).finish(),done=shrineSigil(true).finish();assert(ready.length===done.length&&ready.length>0&&ready.length<1600&&ready.every(Number.isFinite)&&done.every(Number.isFinite));
 assert.notDeepEqual(ready,done);for(let i=0;i<ready.length;i+=7)assert(Math.hypot(ready[i],ready[i+1])<=1.031&&ready[i+2]===0);
}
console.log('PASS: full main objective without fighting live spirits at four rates; ready/completed shrine compass finite and distinct');
{
 const {plungePetalBeat,plungePetals}=require(process.argv[2]+'/dive.js');const {Mesh}=require(process.argv[2]+'/mesh.js');
 const near=plungePetalBeat(.07,0),far=plungePetalBeat(.30,0);assert(far.radius>near.radius+1&&far.reach>near.reach+.8&&far.power>0);
 for(const angle of [0,.5,2.1,Math.PI])for(const elevated of [false,true]){
  const e={id:159,kind:'plunge',time:0,x:3,z:8,y:height(3,8)+(elevated?6:0),angle,combo:1};
  let peak=0;for(let i=0;i<54;i++){
   const age=i/100,m=new Mesh();plungePetals(m,e,age);const d=m.finish();assert(d.length%21===0&&d.length<=7000&&d.every(Number.isFinite));
   if(age===0||age>=.53)assert(d.length===0);
   for(let j=0;j<d.length;j+=7){const x=d[j],y=d[j+1],z=d[j+2];const r=Math.hypot(x-e.x,z-e.z);peak=Math.max(peak,r);assert(r<5.55&&d[j+6]>=0&&d[j+6]<=1.01);assert(elevated?y>e.y-.01&&y<e.y+2.2:y>height(x,z)-.35);}
  }assert(peak>4.7);
 }
 console.log('PASS: six paired unfolding plunge petals, fixed contact/elevated anchor, bounded mesh and complete expiry');
}
{
  const {windStation:s,stationLift:l,stationPost,stationRotorPivot,obstacles,currents,height}=require(process.argv[2]+'/island.js');
  const {stationFrame,stationRotor,stationMarkers}=require(process.argv[2]+'/scenery.js');
  assert.deepEqual(s,{x:-5,z:-13,r:2.2});
  assert.equal(l.x,-3.1);assert.equal(l.z,-13);assert.equal(l.r,1.8);
  assert.equal(l.base,height(l.x,l.z)-.16);assert.equal(l.top,16.8);
  assert(!currents.includes(l),'conditional current not permanently enabled');
  assert(obstacles.includes(stationPost));
  assert(Math.hypot(s.x-stationPost[0],s.z-stationPost[1])>stationPost[2]+.32);
  assert(stationRotorPivot[1]-1.13-height(stationPost[0],stationPost[1])>1.5);
  for(const mesh of [stationFrame(),stationRotor(),stationMarkers()]){
    const a=mesh.finish();
    assert(a.length>0&&a.length<15000&&a.every(Number.isFinite));
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*8;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [{x:0,z:-10},s,l])assert(walk(q),'real spawn approach to wind station and dormant intake');
    assert(g.hp===5&&!g.inCurrent&&!g.air);
    assert(Math.abs(g.y-height(g.x,g.z))<.06);
  }
  console.log('PASS: reachable dormant wind station and lift, exact coordinate agreement, finite frame/rotor/intake mesh, live spawn traversal at 20/30/60/120fps');
}
// OPTIONAL WIND STATION: explicit activation, shared current and alternate landing.
{
 const {windStation,stationLift,platforms,currents}=require(process.argv[2]+'/island.js');
 const {freshCurrency,decodeProgress,encodeProgress,dropSpiritCoin,collectCoins}=require(process.argv[2]+'/currency.js');
 const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
 const {enemySpawns}=require(process.argv[2]+'/island.js');
 assert(!currents.includes(stationLift),'station must not be a permanent updraft');
 const platform=platforms[4];
 for(const dt of [.05,1/30,1/60,1/120]){
  const inactive=safe();inactive.x=stationLift.x;inactive.z=stationLift.z;inactive.y=height(inactive.x,inactive.z);
  for(let i=0;i<Math.ceil(.9/dt);i++)inactive.update(dt);assert(!inactive.inCurrent&&!inactive.air&&!inactive.stationActive);
  const g=new Game();g.yaw=0;g.run=true;assert(!g.startStation());
  for(const p of [{x:0,z:12},{x:0,z:6},{x:0,z:0},{x:-2,z:-6},windStation]){
   let reached=false;for(let i=0;i<Math.ceil(8/dt);i++){
    const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);if(d<.3){reached=true;break;}g.stickX=dx/d;g.stickY=dz/d;g.update(dt);
   }assert(reached,'station approach from spawn');
  }
  g.stickX=g.stickY=0;g.run=false;assert(g.stationNear&&g.hp===5&&g.canStartStation);
  g.paused=true;assert(!g.startStation());g.paused=false;g.air=true;assert(!g.startStation());g.air=false;g.attackLeft=.2;assert(!g.startStation());g.attackLeft=0;
  const coins=g.coins,quest=g.keeperQuest,main=g.mainCrystals;
  assert(g.startStation()&&!g.startStation()&&g.stationActive&&g.coins===coins&&g.keeperQuest===quest&&g.mainCrystals===main);
  g.stickX=1;for(let i=0;i<Math.ceil(.36/dt);i++)g.update(dt);g.stickX=0;
  for(let i=0;i<Math.ceil(4/dt)&&g.y<16.2;i++)g.update(dt);
  assert(g.y>=16.2&&g.inCurrent&&g.stamina===100,'station physically lifts to flight height');
  g.jumpHeld=true;g.stickX=1;for(let i=0;i<Math.ceil(3/dt)&&g.x<2.8;i++)g.update(dt);g.stickX=0;
  let glided=false;for(let i=0;i<Math.ceil(8/dt)&&g.air;i++){g.update(dt);glided||=g.gliding;}
  assert(glided&&!g.air&&Math.abs(g.y-platform.y)<.06&&Math.hypot(g.x-platform.x,g.z-platform.z)<platform.r&&g.collected&(1<<14));
  assert(g.stamina>50&&g.stamina<100&&g.hp===5);g.respawn();assert(g.stationActive&&g.stamina===100);
 }
 const currency=collectCoins(dropSpiritCoin(freshCurrency(),0,...enemySpawns[0]),enemySpawns[0][0],height(...enemySpawns[0]),enemySpawns[0][1]);
 for(const v of [1,2,3,4]){
  let raw=v===1?JSON.stringify({v:1,keeper:'complete'}):encodeProgress({keeper:'complete',currency,...(v>=3?{main:{crystals:MAIN_MASK,complete:true}}:{}),...(v===4?{station:true}:{})});
  const g=safe();g.restoreProgress(decodeProgress(raw));assert(g.stationActive===(v===4)&&g.coins===(v===1?25:28)&&g.mainComplete===(v>=3));
 }
 const bad=decodeProgress(JSON.stringify({v:4,keeper:'complete',currency,main:{crystals:MAIN_MASK,complete:true},station:'true'}));
 const g=safe();g.restoreProgress(bad);assert(!g.stationActive&&g.coins===28&&g.mainComplete);
 assert(!new Game().stationActive);
}
console.log('PASS: optional station real live route, explicit one-time interaction, gated lift and glider landing at four rates, saved v4 and legacy progress preserved');

// PARKOUR ROLL: contextual control, real movement and normal combat cancellation.
{
 const {ROLL_DURATION,ROLL_START_SPEED,ROLL_END_SPEED}=require(process.argv[2]+'/play.js');
 const {obstacles,platforms}=require(process.argv[2]+'/island.js');
 for(const dt of [.05,1/30,1/60,1/120]){
  const a=safe(),z=a.z;assert(a.parkourMode==='roll'&&a.parkourReady&&a.parkour());
  assert(a.rollLeft===ROLL_DURATION&&!a.slideLeft&&!a.parkourReady&&!a.parkour());
  let phase=0;for(let i=0;i<Math.ceil(.65/dt);i++){a.update(dt);if(a.rollLeft>0){assert(a.rollPhase>=phase);phase=a.rollPhase;}}
  assert(Math.abs(z-a.z-ROLL_DURATION*(ROLL_START_SPEED+ROLL_END_SPEED)/2)<1e-6&&a.rollLeft===0&&a.rollPhase===0&&phase>.8);
  assert(!a.air&&a.stamina===100&&a.invulnerable===0&&!a.fxEvents.length&&!a.parkourReady);
  for(let i=0;i<Math.ceil(.30/dt);i++)a.update(dt);assert(a.parkourReady);
  const direction=safe();direction.yaw=0;direction.stickX=1;assert(direction.parkour());direction.stickX=-1;
  for(let i=0;i<Math.ceil(.34/dt);i++)direction.update(dt);assert(direction.x>1.3,'roll uses deliberate start direction');
  const runner=safe();runner.run=true;runner.stickY=-1;assert(runner.parkourMode==='slide'&&!runner.parkourReady&&!runner.parkour());
  runner.pace=9;assert(runner.parkourReady&&runner.parkour()&&runner.slideLeft>0&&runner.rollLeft===0);
  const b=safe(),[ox,oz,r]=obstacles[0];b.x=ox;b.z=oz+1.5;b.y=height(b.x,b.z);b.face=Math.PI;b.parkour();
  for(let i=0;i<Math.ceil(.65/dt);i++){b.update(dt);assert(Math.hypot(b.x-ox,b.z-oz)>=r+.32-1e-8);}assert(!b.rollLeft&&b.z>oz);
  const p=platforms[3],ledge=safe();ledge.x=p.x;ledge.z=p.z-.8;ledge.y=p.y;ledge.face=Math.PI;assert(ledge.roll());
  for(let i=0;i<Math.ceil(.35/dt);i++)ledge.update(dt);assert(ledge.air&&!ledge.rollLeft);
 }
 for(const action of ['jump','dash','attack','heavyAttack','skill','ultimate']){const a=safe();a.charge=3;assert(a.roll());a[action]();assert.equal(a.rollLeft,0,action+' cancels roll');}
 const attacking=safe();attacking.attack();assert(!attacking.parkour());
 const locked=safe();locked.plungeLandAt=locked.time;assert(!locked.roll());locked.plungeLandAt=-5;locked.followUpUntil=.30;assert(!locked.roll());
 const hit=safe();hit.roll();hit.enemies=[{x:hit.x,z:hit.z-.4,homeX:hit.x,homeZ:hit.z-.4,hp:3,stun:0,windup:.01,cooldown:0,flash:-5,face:0}];hit.update(1/60);assert(hit.hp===4&&!hit.rollLeft);
 const paused=safe();paused.roll();paused.clear();paused.paused=true;assert(!paused.rollLeft&&!paused.parkourReady);paused.respawn();assert(paused.rollCooldown===0&&paused.rollLeft===0);
}
console.log('PASS: contextual roll versus running slide, fixed momentum at four rates, collision/ledges, no immunity/stamina or combat effect, action/damage cancellation');
{
  const {restNook:s,nookObstacles,obstacles,height,crystalPositions}=require(process.argv[2]+'/island.js');
  const {restPavilion,nookCarpet}=require(process.argv[2]+'/scenery.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.equal(nookObstacles.length,8);
  assert(nookObstacles.every(p=>obstacles.includes(p)));
  for(const [x,z,r] of obstacles)assert(Math.hypot(x-s.x,z-s.z)>r+.32);
  for(const p of [...coinPositions,...crystalPositions])for(const [x,z,r] of nookObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
  const a=restPavilion().finish(),b=nookCarpet().finish();
  assert(a.length>0&&a.length<75000&&a.every(Number.isFinite));
  assert(b.length>0&&b.length<4000&&b.every(Number.isFinite));
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [{x:-1,z:24},{x:-8,z:23},{x:-17,z:26},{x:-25,z:17},{x:-26,z:10},{x:-25,z:2},s])assert(walk(q),'rest pavilion accessible with no teleport');
    g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps;i++)g.update(1/fps);
    assert(g.hp===5&&!g.air&&Math.abs(g.y-height(g.x,g.z))<.06);
    assert(Math.hypot(g.x-s.x,g.z-s.z)<.35);
  }
  console.log('PASS: open village pavilion reachable at four rates from live spawn, real solid furniture, no collision with coin/crystal sites and finite geometry');
}
{
 const {stormCurtainBeat,SKY_PULL,INK_BEGIN}=require(process.argv[2]+'/storm.js');
 assert.equal(stormCurtainBeat(SKY_PULL).power,0);assert(stormCurtainBeat(1.8).power>.95);assert.equal(stormCurtainBeat(INK_BEGIN).power,0);
 assert(stormCurtainBeat(2.2).inward>stormCurtainBeat(1.7).inward);
 for(let t=148;t<=253;t++)for(const side of [-1,1]){
  const d=new WindGeometry().build(t/100,[castFixture],side,undefined,[0,3.8,0]);
  assert(d.length<160000&&d.length%21===0&&d.every(Number.isFinite));
 }
}
console.log('PASS: wide storm pressure curtains fold and fade before sharp ink cut, finite bounded geometry on both cinematic sides');

// SECOND NPC: Miro asks for the existing optional wind station.
{
 const {MECHANIC,mechanicHeight,mechanicMesh,validateMechanic}=require(process.argv[2]+'/mechanic.js');
 const {restNook,windTrail,windStation,obstacles,enemySpawns}=require(process.argv[2]+'/island.js');
 const {freshCurrency,decodeProgress,encodeProgress,dropSpiritCoin,collectCoins}=require(process.argv[2]+'/currency.js');
 const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
 assert(obstacles.every(([x,z,r])=>Math.hypot(MECHANIC.x-x,MECHANIC.z-z)>r+.4));
 assert(mechanicMesh().finish().length>100&&mechanicMesh().finish().length<150000&&mechanicMesh().finish().every(Number.isFinite));
 const route=[{x:-1,z:24},{x:-8,z:23},{x:-17,z:26},{x:-25,z:17},{x:-26,z:10},{x:-25,z:2},restNook];
 const trail=windTrail.map(([x,z])=>({x,z}));
 for(const dt of [.05,1/30,1/60,1/120]){
  const a=new Game();a.yaw=0;a.run=true;
  const travel=targets=>{for(const p of targets){let reached=false;for(let i=0;i<Math.ceil(8/dt);i++){
   const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);if(d<.3){reached=true;break;}a.stickX=dx/d;a.stickY=dz/d;a.update(dt);
  }assert(reached,`actual route ${p.x},${p.z}`);}a.stickX=a.stickY=0;};
  assert(!a.talkMechanic());travel(route);assert(a.mechanicNear&&a.hp===5&&a.canTalkMechanic);
  a.paused=true;assert(!a.talkMechanic());a.paused=false;a.air=true;assert(!a.talkMechanic());a.air=false;
  const keeper=a.keeperQuest,main=a.mainCrystals;
  assert(a.talkMechanic()&&a.mechanicQuest==='seeking'&&!a.talkMechanic());
  travel(trail);assert(a.stationNear&&a.startStation()&&a.mechanicQuest==='return'&&!a.talkMechanic());
  travel([...trail].reverse());assert(a.mechanicNear&&a.hp===5);
  const rewardBefore=a.coins;assert(a.talkMechanic()&&a.mechanicQuest==='complete'&&a.coins===rewardBefore+MECHANIC.reward&&!a.talkMechanic());
  assert(a.keeperQuest===keeper&&(a.mainCrystals&main)===main);
  const restored=safe();restored.restoreProgress(decodeProgress(encodeProgress({keeper:a.keeperQuest,currency:a.currency,main:{crystals:a.mainCrystals,complete:a.mainComplete},station:a.stationActive,mechanic:a.mechanicQuest})));
  assert(restored.mechanicQuest==='complete'&&restored.stationActive&&restored.coins===a.coins&&restored.keeperQuest===keeper);
  a.respawn();assert(a.mechanicQuest==='complete'&&a.stationActive&&a.coins===restored.coins);
 }
 const pre=safe();pre.x=windStation.x;pre.z=windStation.z;pre.y=height(pre.x,pre.z);assert(pre.startStation());
 pre.x=MECHANIC.x;pre.z=MECHANIC.z;pre.y=mechanicHeight;assert(pre.talkMechanic()&&pre.mechanicQuest==='return'&&pre.coins===0);assert(pre.talkMechanic()&&pre.coins===15&&!pre.talkMechanic());
 const c=collectCoins(dropSpiritCoin(freshCurrency(),0,...enemySpawns[0]),enemySpawns[0][0],height(...enemySpawns[0]),enemySpawns[0][1]);
 for(const v of [1,2,3,4,5]){const raw=v===1?JSON.stringify({v:1,keeper:'complete'}):encodeProgress({keeper:'complete',currency:c,...(v>=3?{main:{crystals:MAIN_MASK,complete:true}}:{}),...(v>=4?{station:true}:{}),...(v===5?{mechanic:'complete'}:{})});
  const g=safe();g.restoreProgress(decodeProgress(raw));assert(g.coins===(v===1?25:v===5?43:28)&&g.mechanicQuest===(v===5?'complete':'offered')&&g.stationActive===(v>=4)&&g.mainComplete===(v>=3));}
 assert.equal(validateMechanic('complete',false),'seeking');assert.equal(validateMechanic('fake',true),'offered');
 assert(!new Game().stationActive&&new Game().mechanicQuest==='offered'&&new Game().coins===0);
}
console.log('PASS: Miro actual live pavilion/station/return route at four rates, preactivation counts, one-time reward and v1–v5 migration');
{
  const {restNook:s,windTrail,windStation,trailSigns,signObstacles,obstacles,height,crystalPositions}=require(process.argv[2]+'/island.js');
  const {windTrailSigns}=require(process.argv[2]+'/scenery.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.deepEqual(windTrail[0],[s.x,s.z]);
  assert.deepEqual(windTrail[windTrail.length-1],[windStation.x,windStation.z]);
  assert.equal(trailSigns.length,3);
  assert(signObstacles.every(p=>obstacles.includes(p)));
  for(const p of [...coinPositions,...crystalPositions])for(const [x,z,r] of signObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
  const a=windTrailSigns().finish();
  assert(a.length===trailSigns.length*272*3*7&&a.every(Number.isFinite));
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [{x:-1,z:24},{x:-8,z:23},{x:-17,z:26},{x:-25,z:17},{x:-26,z:10},{x:-25,z:2},s])assert(walk(q),'reach pavilion');
    for(const [x,z] of windTrail.slice(1))assert(walk({x,z}),'walk marked route to station with no teleport');
    g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps;i++)g.update(1/fps);
    assert(g.hp===5&&!g.air&&Math.abs(g.y-height(g.x,g.z))<.06);
    assert(Math.hypot(g.x-windStation.x,g.z-windStation.z)<.35);
    g.run=true;
    for(const [x,z] of windTrail.slice(0,-1).reverse())assert(walk({x,z}),'return along marked route');
    assert(g.hp===5&&Math.hypot(g.x-s.x,g.z-s.z)<.35);
  }
  console.log('PASS: bidirectional wind trail from actual live spawn through pavilion and station at four rates, finite signs and existing collectible clearance');
}
{
 const {returningVeilBeat,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(returningVeilBeat(.045).power,0);assert(returningVeilBeat(.16).power>.95);assert.equal(returningVeilBeat(.46).power,0);
 assert(returningVeilBeat(.27).spread>returningVeilBeat(.12).spread);
 for(let t=0;t<=75;t++)for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6]){
  const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:2,preparedAt:0,time:.35,x:3,z:8,y:height(3,8)+elevation,angle},t/100);const d=m.finish();assert(d.length<180000&&d.every(Number.isFinite));if(t>=65)assert.equal(d.length,0);
 }
}
console.log('PASS: independent returning pressure veil folds and feathers before original second strike expiry at four angles and elevations');

// QUEST JOURNAL: tracking changes visibility, never the saved objective stage.
{
 const {trackedSide,validateTrack,journalEntries,TRACK_OPTIONS}=require(process.argv[2]+'/journal.js');
 const {MECHANIC,mechanicHeight}=require(process.argv[2]+'/mechanic.js');
 const {KEEPER,keeperHeight}=require(process.argv[2]+'/quest.js');
 const {decodeProgress,encodeProgress}=require(process.argv[2]+'/currency.js');
 const a=safe();a.x=KEEPER.x;a.z=KEEPER.z;a.y=keeperHeight;assert(a.talkKeeper());
 a.x=MECHANIC.x;a.z=MECHANIC.z;a.y=mechanicHeight;assert(a.talkMechanic());
 assert(a.keeperQuest==='seeking'&&a.mechanicQuest==='seeking');
 assert.deepEqual(TRACK_OPTIONS.map(o=>o.id),['auto','keeper','mechanic','observation','none']);
 for(const mode of TRACK_OPTIONS.map(o=>o.id)){
  assert.equal(trackedSide(mode,'keeper',a.keeperQuest),mode==='auto'||mode==='keeper');
  assert.equal(trackedSide(mode,'mechanic',a.mechanicQuest),mode==='auto'||mode==='mechanic');
  for(const id of ['keeper','mechanic'])for(const stage of ['offered','complete'])assert(!trackedSide(mode,id,stage));
 }
 for(const invalid of [null,undefined,'bad',0,{},false])assert.equal(validateTrack(invalid),'auto');
 for(const mode of TRACK_OPTIONS.map(o=>o.id))assert.equal(validateTrack(mode),mode);
 const entries=journalEntries(a);assert.deepEqual(entries.map(e=>e.id),['main','keeper','mechanic','observation']);
 assert(entries.every(e=>!e.done&&e.hint.length>0&&e.status.length>0));assert.equal(entries[0].status,'Кристаллы · 0/3');
 a.stationActive=true;a.update(1/60);assert.equal(journalEntries(a)[2].status,'Можно сдать · 1/1');
 assert(a.talkMechanic());assert(journalEntries(a)[2].done&&!journalEntries(a)[2].hint);
 const copy=safe();copy.restoreProgress(decodeProgress(encodeProgress({keeper:a.keeperQuest,currency:a.currency,main:{crystals:a.mainCrystals,complete:a.mainComplete},station:a.stationActive,mechanic:a.mechanicQuest})));
 assert(copy.mechanicQuest==='complete'&&copy.keeperQuest==='seeking'&&copy.coins===15);
 assert.equal(journalEntries(copy)[2].status,'Выполнено');
}
console.log('PASS: journal real quest statuses, one/none/auto tracking and validated preference independent of v5 quest save');
{
  const {mossGrotto:s,grottoEntrance:e,grottoRocks,grottoObstacles,obstacles,crystalPositions,height,radius}=require(process.argv[2]+'/island.js');
  const {mossGrottoMesh}=require(process.argv[2]+'/scenery.js');
  const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.equal(crystalPositions.length,23);
  assert.equal(crystalPositions[18],s);
  assert(!(MAIN_MASK&(1<<18)));
  assert(grottoObstacles.every(p=>obstacles.includes(p)));
  assert.equal(grottoRocks.length,grottoObstacles.length);
  for(const p of [...coinPositions,...crystalPositions.slice(0,18)])for(const [x,z,r] of grottoObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
  const a=mossGrottoMesh().finish();
  assert(a.length>0&&a.length<40000&&a.every(Number.isFinite));
  // No point in the full horizontal pickup radius can acquire the secret
  // from ordinary ground, including the uphill side of this natural slope.
  for(let r=0;r<=1.17;r+=.09)for(let i=0;i<64;i++){
    const t=i*Math.PI/32,x=s.x+r*Math.cos(t),z=s.z+r*Math.sin(t);
    assert(radius(x,z)<50.2);
    assert(s.y-height(x,z)-1>1.3,'secret requires rising above ground');
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [{x:0,z:-10},{x:0,z:-25},{x:16,z:-28},{x:22,z:-34},e,s])assert(walk(q),'coastal secret accessible via natural terrain');
    g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps;i++)g.update(1/fps);
    assert(!g.air&&Math.abs(g.y-height(g.x,g.z))<.06&&g.hp===5);
    assert(!(g.collected&(1<<18)));
    g.jump();for(let i=0;i<fps*2;i++)g.update(1/fps);
    assert(g.collected&(1<<18),'ordinary jump collects hidden crystal');
    assert(!(g.mainCrystals&(1<<18)));
    assert(g.hp===5&&!g.air);
  }
  console.log('PASS: hidden coastal grotto approached from actual spawn at four rates, ground cannot collect secret, one real jump collects optional index18, finite rock geometry and original collectible clearance');
}
{
 const {sealDescentBeat,sealDescendingLances}=require(process.argv[2]+'/effects.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let k=0;k<4;k++){
  assert(sealDescentBeat(.056,k).head>sealDescentBeat(.19,k).head);assert(sealDescentBeat(.10,k).power>.90);assert.equal(sealDescentBeat(.34,k).power,0);
 }
 for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5])for(let t=0;t<=35;t++){
  const e={id:218,kind:'skillburst',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};const m=new Mesh();sealDescendingLances(m,e,t/100);const d=m.finish();assert(d.length<40000&&d.every(Number.isFinite));if(t>=34)assert.equal(d.length,0);
  for(let i=0;i<d.length;i+=7)assert(Math.hypot(d[i]-e.x,d[i+2]-e.z)<8&&d[i+1]-e.y<11.5&&d[i+6]>=0&&d[i+6]<=1.01);
 }
}
console.log('PASS: descending Seal corner lances converge before existing corner forks, finite ground/elevated geometry and original expiry');

// CRYSTAL LEDGER V6: optional secret persisted independently of main progress.
{
 const {validateCollected,encodeProgress,decodeProgress,freshCurrency,dropSpiritCoin,collectCoins}=require(process.argv[2]+'/currency.js');
 const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
 const {mossGrotto:s,grottoEntrance:e,crystalPositions,enemySpawns}=require(process.argv[2]+'/island.js');
 const secret=1<<18,max=2**crystalPositions.length-1;
 assert.equal(crystalPositions[18],s);assert(!(MAIN_MASK&secret));
 assert.equal(validateCollected(0),0);assert.equal(validateCollected(max),max);assert.equal(validateCollected(secret|(1<<29)),secret);
 for(const invalid of [-1,1.3,NaN,Infinity,'262144',true,{},null,0x80000000])assert.equal(validateCollected(invalid),0);
 const walk=(g,q,dt)=>{for(let i=0;i<Math.ceil(10/dt);i++){
  const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);if(d<.25&&!g.air){g.stickX=g.stickY=0;return true;}g.stickX=dx/d;g.stickY=dz/d;g.update(dt);
 }return false;};
 const route=[{x:0,z:-10},{x:0,z:-25},{x:16,z:-28},{x:22,z:-34},e,s];
 const legacyCurrency=collectCoins(dropSpiritCoin(freshCurrency(),0,...enemySpawns[0]),enemySpawns[0][0],height(...enemySpawns[0]),enemySpawns[0][1]);
 for(const dt of [.05,1/30,1/60,1/120]){
  const g=new Game();g.run=true;
  // Valid legacy v5 completion from the existing save format, not a v6 mask.
  const legacy=encodeProgress({keeper:'complete',currency:legacyCurrency,main:{crystals:MAIN_MASK,complete:true},station:true,mechanic:'complete'});
  assert.equal(JSON.parse(legacy).v,5);g.restoreProgress(decodeProgress(legacy));assert(g.collected===MAIN_MASK&&g.coins===43&&g.stationActive&&g.mainComplete);
  for(const p of route)assert(walk(g,p,dt));g.run=false;
  for(let i=0;i<Math.ceil(.7/dt);i++)g.update(dt);assert(!(g.collected&secret)&&g.hp===5&&!g.air);
  const prior=g.collected,coins=g.coins;g.jump();for(let i=0;i<Math.ceil(2/dt);i++)g.update(dt);
  assert((g.collected&secret)!==0&&g.collected===(prior|secret)&&g.coins===coins&&g.mainComplete&&!g.air);
  const saved=encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{crystals:g.mainCrystals,complete:g.mainComplete},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected});
  assert.equal(JSON.parse(saved).v,6);
  const reload=new Game();reload.restoreProgress(decodeProgress(saved));assert.equal(reload.collected,g.collected);assert.equal(reload.coins,coins);
  assert(reload.keeperQuest==='complete'&&reload.mechanicQuest==='complete'&&reload.stationActive&&reload.mainComplete&&reload.enemies.every(x=>x.hp===3));
  reload.run=true;for(const p of route)assert(walk(reload,p,dt));reload.run=false;const duplicate=reload.collected;
  reload.jump();for(let i=0;i<Math.ceil(2/dt);i++)reload.update(dt);assert.equal(reload.collected,duplicate,'secret revisit cannot add another crystal');
  reload.respawn();assert.equal(reload.collected,duplicate);
 }
 // An incomplete v6 mask cannot erase already earned legacy bits, and a
 // collected first crystal can advance a seeking quest without awarding cash.
 const merge=safe();merge.restoreProgress(decodeProgress(JSON.stringify({v:6,keeper:'complete',currency:freshCurrency(),main:{crystals:MAIN_MASK,complete:true},station:false,mechanic:'offered',collected:secret})));
 assert.equal(merge.collected,MAIN_MASK|secret);assert.equal(merge.coins,25);
 const seeking=safe();seeking.restoreProgress(decodeProgress(JSON.stringify({v:6,keeper:'seeking',currency:freshCurrency(),collected:secret|1})));assert.equal(seeking.keeperQuest,'return');assert.equal(seeking.coins,0);
 const reset=new Game();assert.equal(reset.collected,0);assert.equal(reset.coins,0);assert(!reset.mainComplete&&!reset.stationActive);
}
console.log('PASS: v6 optional grotto crystal actual pickup/revisit at four rates, old main/quest/coins preserved, bounds, reset and respawn');
{
 const {chargedGatherBeat,WindGeometry}=require(process.argv[2]+'/effects.js');
 assert.equal(chargedGatherBeat(.18).join,1);assert.equal(chargedGatherBeat(.39).join,0);assert.equal(chargedGatherBeat(.53).power,0);
 for(let t=0;t<85;t++)for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5]){
  const b=chargedGatherBeat(t/100);assert(Object.values(b).every(Number.isFinite)&&b.join>=0&&b.join<=1);
  const e={id:218,kind:'heavy',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};const d=new WindGeometry().build(t/100,[e]);assert(d.length<180000&&d.every(Number.isFinite));
 }
}
console.log('PASS: charged outer halo joins briefly, contracts into existing core, bounded at rotated and elevated casts');
{
  const {eastHeadland:s,headlandTrail,headlandLift,headlandObstacle,obstacles,height,baseHeight,coastRavineLift,ruinApproachLift,northCapeLift,northTerraceHeight,westValleyHeight,northMoorHeight,satelliteHeight,radius,crystalPositions}=require(process.argv[2]+'/island.js');
  const {headlandBeacon,terrain,meadow}=require(process.argv[2]+'/scenery.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert(obstacles.includes(headlandObstacle));
  assert.equal(crystalPositions.length,23);
  assert(height(s.x,s.z)-baseHeight(s.x,s.z)>5.39);
  for(let x=-55;x<=55;x+=.625)for(let z=-55;z<=55;z+=.625){
    const q=((x-s.x)/s.width)**2+((z-s.z)/s.depth)**2;
    if(q>=1||radius(x,z)>=50.1){assert.equal(headlandLift(x,z),0);assert.equal(height(x,z),northMoorHeight(x,z,westValleyHeight(x,z,northTerraceHeight(x,z,Math.max(baseHeight(x,z)+coastRavineLift(x,z)+ruinApproachLift(x,z)+northCapeLift(x,z),satelliteHeight(x,z))))));}
    else assert(height(x,z)>=baseHeight(x,z));
  }
  for(const p of [...coinPositions,...crystalPositions.slice(0,20)]){
    assert.equal(height(p.x,p.z),baseHeight(p.x,p.z),'no previous collectible terrain height changes');
    assert(Math.hypot(p.x-headlandObstacle[0],p.z-headlandObstacle[1])>1+headlandObstacle[2]);
  }
  const a=headlandBeacon().finish();
  assert(a.length>0&&a.length<9000&&a.every(Number.isFinite));
  assert(terrain().finish().every(Number.isFinite));
  assert(meadow().every(x=>x.mesh.finish().every(Number.isFinite)));
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    const route=[{x:0,z:20},{x:2,z:27},{x:14,z:29},{x:23.6,z:27.5},{x:29,z:20},{x:34,z:13},...headlandTrail.map(([x,z])=>({x,z}))];
    for(const q of route.slice(1))assert(walk(q),'walk up connected natural ridge');
    g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps;i++)g.update(1/fps);
    assert(g.hp===5&&!g.air&&Math.abs(g.y-height(g.x,g.z))<.06);
    assert(g.y>7&&Math.hypot(g.x-s.x,g.z-s.z)<.35);
    g.run=true;
    for(const q of route.slice(0,-1).reverse())assert(walk(q),'return down natural ridge');
    assert(g.hp===5&&Math.hypot(g.x,g.z-20)<.35);
  }
  console.log('PASS: real elevated east headland at four rates and return to spawn, unchanged original terrain and collectible coordinates outside compact footprint, finite beacon/terrain/meadow');
}

// CHARGED WIND STATION: actual committed strike only, both heroes.
{
 const {stationRotorPivot,windStation,skyIslet,platformBodyDepth,platformBodyRadius,platforms,crystalPositions}=require(process.argv[2]+'/island.js');
 const {chargedWindHitsStation}=require(process.argv[2]+'/station-strike.js');
 const {encodeProgress,decodeProgress,validateCollected}=require(process.argv[2]+'/currency.js');
 const aim=g=>g.face=Math.atan2(stationRotorPivot[0]-g.x,stationRotorPivot[2]-g.z);
 const fixture=(x=-6.55,z=-9)=>{const a=safe();a.x=x;a.z=z;a.y=height(x,z);aim(a);return a;};
 const strike=(g,dt=1/60)=>{g.heavyAttack();for(let i=0;i<Math.ceil(.43/dt);i++)g.update(dt);assert(!g.stationActive&&!g.heavyHit,'no start on windup');while(g.heavyLeft>0&&!g.heavyHit)g.update(dt);};
 const route=[{x:5,z:18},{x:8,z:12},{x:8,z:0},{x:8,z:-13},{x:5,z:-20},{x:0,z:-18},{x:-1.2,z:-11.2}];
 for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
  const a=fixture();a.hero=hero;a.mechanicQuest='seeking';const coins=a.coins;strike(a,dt);
  assert(a.heavyHit&&a.stationActive&&a.mechanicQuest==='return'&&a.coins===coins);
  const load=safe();load.restoreProgress(decodeProgress(encodeProgress({keeper:a.keeperQuest,currency:a.currency,station:a.stationActive,mechanic:a.mechanicQuest,collected:a.collected})));assert(load.stationActive&&load.mechanicQuest==='return'&&load.coins===coins);
  // Live spirits remain intact: take eastern trail and hold attack exactly
  // as the mobile user does, allowing the ordinary combo to queue the thrust.
  const live=new Game();live.hero=hero;live.run=true;
  for(const p of route){let ok=false;for(let i=0;i<Math.ceil(8/dt);i++){
   const dx=p.x-live.x,dz=p.z-live.z,d=Math.hypot(dx,dz);if(d<.23){ok=true;break;}live.stickX=dx/d;live.stickY=dz/d;live.update(dt);
  }assert(ok,'actual approach to safe wind strike');}
  live.run=false;live.stickX=live.stickY=0;aim(live);live.pressAttack();let seenHeavy=false;
  for(let i=0;i<Math.ceil(2/dt)&&!live.stationActive;i++){live.update(dt);seenHeavy||=live.heavyLeft>0;}
  live.releaseAttack();assert(seenHeavy&&live.stationActive&&live.heavyHit&&live.hp===5&&!live.defeated);
 }
 for(const [x,z] of [[-3.5,-9.5],[-6.55,-4],[-6.55,-15]]){const a=fixture(x,z);strike(a);assert(!a.stationActive,'blocked, too far, or behind rotor');}
 const away=fixture();away.face+=Math.PI;strike(away);assert(!away.stationActive);
 const raised=fixture();raised.y+=7;assert(!chargedWindHitsStation(raised.x,raised.y,raised.z,raised.face));
 const counter=fixture();counter.heavyAttack();counter.counterMode=true;for(let i=0;i<80;i++)counter.update(1/60);assert(!counter.stationActive);
 const cancelled=fixture();cancelled.heavyAttack();cancelled.update(.05);cancelled.respawn();for(let i=0;i<80;i++)cancelled.update(1/60);assert(!cancelled.stationActive);
 const explicit=fixture(windStation.x,windStation.z);assert(explicit.startStation());const started=explicit.stationStarted;explicit.x=-6.55;explicit.z=-9;explicit.y=height(explicit.x,explicit.z);aim(explicit);explicit.heavyAttack();for(let i=0;i<80;i++)explicit.update(1/60);assert.equal(explicit.stationStarted,started);
 // New floating body's tapered deep collision; ordinary discs unchanged.
 assert.equal(crystalPositions.length,23);assert.equal(validateCollected(1<<19),1<<19);assert.equal(platformBodyDepth(platforms[0]),1.25);assert.equal(platformBodyRadius(platforms[0],0),platforms[0].r);
 const body=safe(),bottom=skyIslet.y-platformBodyDepth(skyIslet);body.y=skyIslet.y-3;body.x=skyIslet.x+skyIslet.r+.5;body.z=skyIslet.z;
 const limit=platformBodyRadius(skyIslet,body.y+1.5)+.3;for(let i=0;i<25;i++)body.move(-Math.PI/2,4,.025);assert(body.x>=skyIslet.x+limit-1e-8&&body.x<skyIslet.x+skyIslet.r+.3);
 body.y=bottom-1.6;body.x=skyIslet.x+1;body.move(-Math.PI/2,3,.1);assert(body.x<skyIslet.x+.8,'free movement below floating body');
}
console.log('PASS: committed charged rotor activation, actual live held attack with both heroes at four rates, occlusion/direction/height/cancel guards, v6 and islet tapered collision');
{
  const {skyIslet:p,skyIsletDepth,platformBodyDepth,platformBodyRadius,platforms,millLift:c,ridgeApproach:a,crystalPositions,radius,height}=require(process.argv[2]+'/island.js');
  const {floatingIsletMesh}=require(process.argv[2]+'/scenery.js');
  const {windPlatforms}=require(process.argv[2]+'/wind.js');
  assert.equal(platforms[10],p);
  assert.equal(crystalPositions.length,23);
  assert.deepEqual(crystalPositions[19],{x:p.x,z:p.z,y:p.y+1.08});
  assert.equal(platformBodyDepth(p),skyIsletDepth);
  for(const old of platforms.slice(0,10)){assert.equal(platformBodyDepth(old),1.25);assert.equal(platformBodyRadius(old,old.y-1),old.r);}
  assert.equal(platformBodyRadius(p,p.y),p.r);
  assert(platformBodyRadius(p,p.y-2)<platformBodyRadius(p,p.y-1));
  assert(platformBodyRadius(p,p.y-skyIsletDepth)<.5);
  const mesh=floatingIsletMesh().finish(),combined=windPlatforms().finish();
  assert(mesh.length>0&&mesh.length<25000&&mesh.every(Number.isFinite));
  assert(combined.length>mesh.length&&combined.every(Number.isFinite));
  for(let i=0;i<mesh.length;i+=7){
    const x=mesh[i],y=mesh[i+1],z=mesh[i+2],rad=Math.hypot(x-p.x,z-p.z);
    assert(radius(x,z)<50.2&&rad<=p.r+.002&&y>=p.y-skyIsletDepth-.002);
    if(y<=p.y+.001)assert(rad<platformBodyRadius(p,y)+.002,'physical rock body encloses visible geology');
    for(let k=0;k<3;k++)assert.equal(combined[combined.length-mesh.length+i+k],mesh[i+k],'custom body replaces generic disc in same draw');
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const steer=q=>{const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;return d};
    const walk=q=>{for(let i=0;i<fps*10;i++){let d=steer(q);g.update(1/fps);if(d<.25)return true;}return false};
    const route=[{x:0,z:20},{x:-1,z:23},{x:-1,z:8},{x:-.5,z:-12},{x:-7,z:-14},{x:-15,z:-20},a];
    for(const q of route.slice(1))assert(walk(q),'walk to mill from real spawn');
    let rose=false;
    for(let i=0;i<fps*5;i++){steer(c);g.update(1/fps);if(g.inCurrent && g.y>c.top-.1){rose=true;break;}}
    assert(rose,'existing current achieves flight height');
    g.jumpHeld=true;let glided=false;
    for(let i=0;i<fps*7;i++){const d=steer(p);if(d<.25)g.jumpHeld=false;g.update(1/fps);glided||=g.gliding;if(!g.air&&Math.abs(g.y-p.y)<.06&&d<.3)break;}
    assert(glided&&!g.air&&Math.abs(g.y-p.y)<.06&&g.hp===5);
    assert(g.collected&(1<<19)&&g.stamina<99&&g.stamina>60);
    g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps*2;i++)g.update(1/fps);
    g.jump();g.jumpHeld=true;g.run=true;
    const landing={x:-23.5,z:-17.8};let returnGlided=false;
    for(let i=0;i<fps*10;i++){const d=steer(landing);if(d<.25)g.jumpHeld=false;g.update(1/fps);returnGlided||=g.gliding;if(!g.air&&d<.3)break;}
    assert(returnGlided&&!g.air&&Math.abs(g.y-height(g.x,g.z))<.06&&Math.hypot(g.x-landing.x,g.z-landing.z)<.35);
    for(const q of route.slice(0,-1).reverse())assert(walk(q),'return to spawn after flying back');
    assert(g.hp===5&&Math.hypot(g.x,g.z-20)<.35);
  }
  console.log('PASS: real floating natural islet from live spawn, lift/glide/landing/crystal and return at four rates; tapered body bounds match visible geometry, original platform collision unchanged');
}
{
 const {riftFissureBeat,drawFissures}=require(process.argv[2]+'/rift.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert(riftFissureBeat(.40,2.15,0).head>.8);assert(riftFissureBeat(.50,2.15,0).power>.9);assert.equal(riftFissureBeat(1.24,2.15,0).power,0);
 for(let t=0;t<162;t++)for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:218,kind:'burst',time:0,x:3,z:8,y:height(3,8)+elevation,angle,combo:0};const m=new Mesh();drawFissures(m,e,t/100);const d=m.finish();assert(d.length<50000&&d.every(Number.isFinite));if(t>=124)assert.equal(d.length,0);
  for(let i=0;i<d.length;i+=7)assert(d[i+6]>=0&&d[i+6]<=1.01);
 }
}
console.log('PASS: lateral rupture fissures follow actual terrain/elevated anchor, finite geometry, retract and expire before original scar');
{
 const {counterSwordCue}=require(process.argv[2]+'/animation.js');
 const start=counterSwordCue(0),hit=counterSwordCue(.4305),end=counterSwordCue(1.05);
 assert.equal(start.weight,0);assert.equal(end.weight,0);assert.equal(end.lift,0);
 assert(hit.weight>.98&&hit.float>.95&&Math.abs(hit.bearing)<.35);
 assert(counterSwordCue(.20).bearing>1.3&&counterSwordCue(.64).bearing<-1.4);
 for(let i=0;i<1050;i++){
   const a=counterSwordCue(i/1000),b=counterSwordCue((i+1)/1000);
   assert(Object.values(a).every(Number.isFinite)&&a.weight>=0&&a.weight<=1&&a.lift>=0&&a.lift<.41);
   for(const k of Object.keys(a))assert(Math.abs(a[k]-b[k])<.025,'continuous counter follow-through');
   assert(b.bearing<=a.bearing+1e-8);
 }
}
console.log('PASS: counter grip sweep crosses the committed impact, raised preparation, asymmetric follow-through and continuous visual recovery');
{
  const {hubPlaza:s,hubApproach:a,hubGates,hubGatePosts,hubObstacles,obstacles,height,crystalPositions}=require(process.argv[2]+'/island.js');
  const {hubGatewayMesh,hubPlazaMesh}=require(process.argv[2]+'/scenery.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.equal(crystalPositions.length,23);
  assert.equal(hubGates.length,2);
  assert.equal(hubGatePosts.length,4);
  assert(hubObstacles.every(p=>obstacles.includes(p)));
  for(const [x,z,r] of obstacles)assert(Math.hypot(x-s.x,z-s.z)>r+.32);
  for(const p of [...coinPositions,...crystalPositions])for(const [x,z,r] of hubObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
  const gates=hubGatewayMesh().finish(),plaza=hubPlazaMesh().finish();
  assert(gates.length>0&&gates.length<60000&&gates.every(Number.isFinite));
  assert(plaza.length>0&&plaza.length<11000&&plaza.every(Number.isFinite));
  for(let i=0;i<plaza.length;i+=21)for(let j=0;j<=4;j++)for(let k=0;k<=4-j;k++){
    const u=j/4,v=k/4,w=1-u-v,x=plaza[i]*u+plaza[i+7]*v+plaza[i+14]*w,y=plaza[i+1]*u+plaza[i+8]*v+plaza[i+15]*w,z=plaza[i+2]*u+plaza[i+9]*v+plaza[i+16]*w;
    assert(y-height(x,z)>.035&&y-height(x,z)<.18,'flat decorative paving conforms to ground');
  }
  for(const [x,z,r] of hubGatePosts){
    const g=new Game();g.enemies=[];g.x=x-1.1;g.z=z;g.y=height(g.x,g.z);
    for(let i=0;i<20;i++)g.move(Math.PI/2,5.25,.05);
    assert(Math.hypot(g.x-x,g.z-z)>=r+.319&&g.x<x,'real collision at gate posts');
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [a,s,hubGates[1],{x:1.75,z:29.5},s,hubGates[0],{x:-7.7,z:29.5},s,a,{x:0,z:20}])assert(walk(q),'both reserved gates physically traversable from actual spawn');
    assert(g.hp===5&&Math.hypot(g.x,g.z-20)<.35);
  }
  console.log('PASS: open central hub forecourt, genuine post collisions and ground-conforming paving; both gate openings and return at four rates with live enemies; previous collectible clearance');
}
// EXPANDED MAP: true coordinates, filters and secret-safe disclosure.
{
 const {defaultMapFilters,explorationMarkers,crystalPublic,mapLandmarks,coastPath,mainTrailPath,windTrailPath,mapX,mapY}=require(process.argv[2]+'/exploration-map.js');
 const {crystalPositions,mossGrotto,skyIslet,hubPlaza,windStation,enemySpawns}=require(process.argv[2]+'/island.js');
 const {MAIN_CRYSTALS,MAIN_MASK,MAIN_SHRINE}=require(process.argv[2]+'/objective.js');
 const {MECHANIC}=require(process.argv[2]+'/mechanic.js');
 const {KEEPER}=require(process.argv[2]+'/quest.js');
 const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
 assert(coastPath.startsWith('M')&&coastPath.endsWith('Z')&&!coastPath.includes('NaN'));assert(mainTrailPath.length>400&&windTrailPath.length>100);
 const {WORLD_MAP}=require(process.argv[2]+'/world-regions.js');assert.equal(mapX(WORLD_MAP.minX),0);assert.equal(mapY(WORLD_MAP.minZ),0);assert.equal(mapX(0),-WORLD_MAP.minX);assert.equal(mapY(0),-WORLD_MAP.minZ);assert.deepEqual(mapLandmarks.hubPlaza,hubPlaza);
 assert(!crystalPublic(18)&&crystalPositions[18]===mossGrotto&&crystalPublic(19)&&crystalPositions[19].x===skyIslet.x);
 const a=new Game();const snapshot=()=>({...a,enemyMarkers:enemyMarkerSnapshot(a.enemies).enemyMarkers});
 let markers=explorationMarkers(snapshot(),defaultMapFilters());
 assert(!markers.some(m=>m.id==='crystal-18'),'unfound secret is not revealed');assert(markers.some(m=>m.id==='spirit-6'&&m.kind==='sentry'));
 for(const i of MAIN_CRYSTALS){const m=markers.find(m=>m.id==='crystal-'+i);assert(m&&m.category==='objectives'&&m.x===crystalPositions[i].x&&m.z===crystalPositions[i].z);}
 for(const [id,p] of [['shrine',MAIN_SHRINE],['keeper',KEEPER],['mechanic',MECHANIC],['station',windStation]]){const m=markers.find(m=>m.id===id);assert(m&&m.x===p.x&&m.z===p.z);}
 assert.equal(markers.filter(m=>m.category==='spirits').length,enemySpawns.length);a.enemies[0].hp=0;
 a.collected=MAIN_MASK|(1<<18);a.keeperQuest='return';a.mechanicQuest='seeking';a.stationActive=true;
 markers=explorationMarkers(snapshot(),defaultMapFilters());assert(markers.find(m=>m.id==='crystal-18').state==='done');assert(markers.find(m=>m.id==='shrine').state==='ready');assert(markers.find(m=>m.id==='keeper').state==='ready');assert(markers.find(m=>m.id==='station').state==='done');assert(!markers.some(m=>m.id==='spirit-0'));
 for(const filter of ['objectives','npc','crystals','spirits']){const f=defaultMapFilters();f[filter]=false;const visible=explorationMarkers(snapshot(),f);assert(!visible.some(m=>m.category===filter));assert.equal(visible.length,markers.filter(m=>m.category!==filter).length);}
 assert.deepEqual(explorationMarkers(snapshot(),{objectives:false,npc:false,crystals:false,spirits:false}),[]);
 assert(a.collected===(MAIN_MASK|(1<<18))&&a.keeperQuest==='return'&&a.stationActive);
}
console.log('PASS: expanded map accurate island and world markers, quest/filter states, hidden secret only after pickup, no gameplay mutation');
{
 const {recallFinishCue}=require(process.argv[2]+'/animation.js');
 const a=recallFinishCue(.17,3,0),b=recallFinishCue(.39,3,0);
 assert(a.gather>.98&&a.release===0&&b.gather===0&&b.release>.98);
 for(const count of [1,2,3])for(const pace of [0,.9,1.8]){
  let prev=recallFinishCue(0,count,pace);
  for(let i=1;i<=700;i++){
   const cur=recallFinishCue(i/1000,count,pace);
   for(const k of ['gather','release'])assert(Math.abs(cur[k]*cur.weight-prev[k]*prev.weight)<.025);
   prev=cur;
  }
  assert.equal(prev.weight,0);
 }
}
console.log('PASS: recall catching turn precedes the delayed crest release; continuous bounded visual weight and motion override');
{
  const {coastRavineRidges,coastRavineLift,coastRavineTrail,coastWindow:s,coastWindowObstacles,obstacles,height,baseHeight,headlandLift,ruinApproachLift,northCapeLift,northTerraceHeight,westValleyHeight,northMoorHeight,satelliteHeight,radius,crystalPositions}=require(process.argv[2]+'/island.js');
  const {coastWindowMesh,terrain,meadow}=require(process.argv[2]+'/scenery.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.equal(crystalPositions.length,23);
  assert(coastWindowObstacles.every(p=>obstacles.includes(p)));
  for(const p of [...coinPositions,...crystalPositions]){assert.equal(coastRavineLift(p.x,p.z),0);for(const [x,z,r] of coastWindowObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);}
  for(let x=-55;x<=55;x+=.625)for(let z=-55;z<=55;z+=.625){
    if(x < -44 || x > -32.5 || z < 7.3 || z > 21.5 || radius(x,z)>=50.1)
      assert.equal(height(x,z),northMoorHeight(x,z,westValleyHeight(x,z,northTerraceHeight(x,z,Math.max(baseHeight(x,z)+headlandLift(x,z)+ruinApproachLift(x,z)+northCapeLift(x,z),satelliteHeight(x,z))))),'only authored local ravine, satellite and northern terrace and western valley terrain may change');
    assert(coastRavineLift(x,z)>=0);
  }
  for(const p of coastRavineRidges)assert(height(p.x,p.z)-baseHeight(p.x,p.z)>3.5);
  for(const [x,z] of coastRavineTrail){
    assert(height(x,z)>1.8&&radius(x,z)<48);
    assert(coastRavineLift(x,z)<.06,'passage follows original safe floor');
  }
  const m=coastWindowMesh().finish();
  assert(m.length>0&&m.length<33000&&m.every(Number.isFinite));
  assert(terrain().finish().every(Number.isFinite)&&meadow().every(x=>x.mesh.finish().every(Number.isFinite)));
  for(const [x,z,r] of coastWindowObstacles){
    const g=new Game();g.enemies=[];g.x=x+1.4;g.z=z;g.y=height(g.x,g.z);
    for(let i=0;i<20;i++)g.move(-Math.PI/2,5.25,.05);
    assert(Math.hypot(g.x-x,g.z-z)>=r+.319&&g.x>x,'real collision at sea-window stone');
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    const route=[{x:0,z:20},{x:-1,z:24},{x:-8,z:23},{x:-17,z:26},{x:-25,z:17},...coastRavineTrail.map(([x,z])=>({x,z}))];
    for(const q of route.slice(1))assert(walk(q),'walk actual ravine from live spawn');
    g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps;i++)g.update(1/fps);
    assert(g.hp===5&&!g.air&&Math.abs(g.y-height(g.x,g.z))<.06);
    assert(g.y>1.8&&Math.hypot(g.x-s.x,g.z-s.z)<.35);
    g.run=true;
    for(const q of route.slice(0,-1).reverse())assert(walk(q),'return through ravine');
    assert(g.hp===5&&Math.hypot(g.x,g.z-20)<.35);
  }
  console.log('PASS: actual west-coast ravine terrain and safe sea-window approach/return at four rates, old collectible heights and terrain outside compact footprint unchanged, finite mesh');
}
// SHORE RECOVERY: walk and fly to actual water; only recent dry terrain checkpoints.
{
 const {radius,startZ}=require(process.argv[2]+'/island.js');
 const steer=(g,x,z,dt,limit=20)=>{
  const serial=g.shoreRecoveryCount;for(let i=0;i<Math.ceil(limit/dt);i++){
   const d=Math.hypot(x-g.x,z-g.z);if(d<.2||g.shoreRecoveryCount!==serial)break;
   g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);
  }
  g.stickX=g.stickY=0;
 };
 for(const hz of [20,30,60,120]){
  const dt=1/hz,g=new Game();
  // Approach along the outside of the expanded tea hall, not through its new closed body.
  for(const [x,z] of [[.8,24.4],[2.5,27.7],[5,27.7],[12,27.7],[20,27],[30,27],[34,25]])steer(g,x,z,dt);
  assert(Math.hypot(g.x-34,g.z-25)<.25&&g.hp===5&&!g.air);
  for(let i=0;i<Math.ceil(.4/dt);i++)g.update(dt);
  assert(g.safeShore[0]>25,'real recent dry checkpoint');
  g.hp=3;g.charge=2;g.stamina=67;g.keeperQuest='complete';g.mainComplete=true;g.collected|=11;
  const before={coins:g.coins,collected:g.collected,enemies:g.enemies.map(e=>e.hp)};
  steer(g,44,28,dt);
  assert.equal(g.shoreRecoveryCount,1);assert(g.shoreRecoveryNotice&&!g.air&&g.hp===3&&g.charge===2&&g.coins===before.coins&&g.collected===before.collected&&g.mainComplete&&g.keeperQuest==='complete');
  assert.deepEqual(g.enemies.map(e=>e.hp),before.enemies);assert(radius(g.x,g.z)<46&&g.x>25&&g.y===height(g.x,g.z));
  assert(g.stamina>=67&&g.stamina<=100&&g.stickX===0&&g.stickY===0);
  const pos=[g.x,g.y,g.z];for(let i=0;i<Math.ceil(2.4/dt);i++)g.update(dt);
  assert.equal(g.shoreRecoveryCount,1);assert.deepEqual([g.x,g.y,g.z],pos);assert(!g.shoreRecoveryNotice);
  // High air over the sea must not trigger until actual water contact.
  const flying=safe();flying.x=35;flying.z=24;flying.y=height(35,24);
  for(let i=0;i<Math.ceil(.4/dt);i++)flying.update(dt);
  flying.x=43;flying.z=28;flying.y=11;flying.air=true;flying.vy=-1;flying.jumpHeld=true;
  for(let i=0;i<Math.ceil(.8/dt);i++)flying.update(dt);
  assert(flying.air&&flying.shoreRecoveryCount===0&&flying.y>5&&flying.gliding);
  flying.jumpHeld=false;for(let i=0;i<Math.ceil(3/dt)&&!flying.shoreRecoveryCount;i++)flying.update(dt);
  assert.equal(flying.shoreRecoveryCount,1);assert(Math.hypot(flying.x-35,flying.z-24)<.1&&!flying.air);
  // No checkpoint while on elevated landing, airborne, or close to a spirit.
  const unsafe=safe();const original=unsafe.safeShore.slice();const p=platforms[4];unsafe.x=p.x;unsafe.z=p.z;unsafe.y=p.y;
  for(let i=0;i<Math.ceil(.5/dt);i++)unsafe.update(dt);assert.deepEqual(unsafe.safeShore,original);
  unsafe.x=10;unsafe.z=30;unsafe.y=height(10,30)+4;unsafe.air=true;
  for(let i=0;i<Math.ceil(.3/dt);i++)unsafe.update(dt);assert.deepEqual(unsafe.safeShore,original);
  unsafe.respawn();assert.deepEqual(unsafe.safeShore,[0,height(0,startZ),startZ]);assert(unsafe.hp===5&&!unsafe.shoreRecoveryNotice);
 }
 console.log('PASS: live walk to sea and glide/fall recovery at 20/30/60/120fps, no unsafe checkpoints, no repeated recovery, unchanged progress/combat death');
}
// SATELLITE FLIGHT: a real round trip with safe checkpoints on both dry islands.
{
 const {eastHeadland,headlandTrail,satelliteLanding,satelliteLift,satelliteBounds,satelliteDry, radius,height}=require(process.argv[2]+'/island.js');
 const steer=(g,x,z,dt,limit=20)=>{
  const serial=g.shoreRecoveryCount;for(let i=0;i<Math.ceil(limit/dt);i++){
   const d=Math.hypot(x-g.x,z-g.z);if(d<.2||g.shoreRecoveryCount!==serial)break;
   g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);
  }
  g.stickX=g.stickY=0;
 };
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 for(const hz of [20,30,60,120]){
  const dt=1/hz,g=new Game();
  for(const [x,z] of [[2,27],[14,29],[23.6,27.5],[29,20],[34,13],...headlandTrail])steer(g,x,z,dt);
  wait(g,dt,.5);assert(g.hp===5&&!g.air&&g.safeShore[0]>40&&g.y>7);
  // Ordinary walk cannot cross the genuine sea gap.
  steer(g,satelliteLanding.x,satelliteLanding.z,dt);assert(g.shoreRecoveryCount===1&&g.x>40&&g.x<46&&!g.air);
  g.jump();g.jumpHeld=true;steer(g,satelliteLanding.x,satelliteLanding.z,dt,10);
  assert(g.air&&g.gliding&&g.stamina>60&&g.stamina<85&&g.x>59&&g.shoreRecoveryCount===1);
  g.jumpHeld=false;wait(g,dt,2);assert(!g.air&&satelliteDry(g.x,g.z)&&g.y===height(g.x,g.z)&&g.safeShore[0]>55&&g.hp===5);
  assert(g.collected&(1<<20),'new satellite crystal collected by actual landing');
  // A second fall recovers to the visited island, never the mainland/spawn.
  const coins=g.coins,collected=g.collected;steer(g,53.5,5,dt);
  assert.equal(g.shoreRecoveryCount,2);assert(satelliteDry(g.x,g.z)&&!g.air&&g.hp===5&&g.coins===coins&&g.collected===collected);
  wait(g,dt,1);assert.equal(g.shoreRecoveryCount,2);
  steer(g,satelliteLift.x,satelliteLift.z,dt);
  for(let i=0;i<Math.ceil(5/dt)&&g.y<13.7;i++)g.update(dt);
  assert(g.inCurrent&&g.air&&g.y>=13.7&&g.shoreRecoveryCount===2);
  g.jumpHeld=true;steer(g,eastHeadland.x,eastHeadland.z,dt,10);
  assert(g.air&&g.gliding&&g.stamina>55&&g.stamina<85&&g.x<43&&g.shoreRecoveryCount===2);
  g.jumpHeld=false;wait(g,dt,3);assert(!g.air&&g.y>7&&g.hp===5&&Math.hypot(g.x-eastHeadland.x,g.z-eastHeadland.z)<.35);
  // Outside the local corridor/ellipse the previous mainland constraint
  // remains. No ability, including dash, unlocks broader ocean space.
  const blocked=safe();blocked.x=51;blocked.z=-6;blocked.y=10;blocked.air=true;
  for(let i=0;i<Math.ceil(.5/dt);i++)blocked.move(Math.PI/2,22,dt);
  assert(radius(blocked.x,blocked.z)<52&&!satelliteBounds(blocked.x,blocked.z));
 }
 console.log('PASS: live mainland-to-satellite glide and return updraft, each dry island checkpoint, walking sea-gap rejection, old ocean boundary, shared stamina and no combat changes at four rates');
}
{
  const {oceanIslet:s,satelliteLanding:l,satelliteLift:c,satelliteCrystal:p,satelliteBounds,satelliteDry,satelliteHeight,satelliteObstacles,obstacles,baseHeight,headlandLift,coastRavineLift,ruinApproachLift,northCapeLift,northTerraceHeight,westValleyHeight,northMoorHeight,height,radius,crystalPositions,currents}=require(process.argv[2]+'/island.js');
  const {satelliteTerrain,satelliteScenery}=require(process.argv[2]+'/scenery.js');
  const {satelliteCoastPath,crystalPublic,mapLandmarks,mapX,mapY}=require(process.argv[2]+'/exploration-map.js');
  assert.equal(crystalPositions.length,23);
  assert.equal(crystalPositions[20],p);
  assert.equal(currents[2],c);
  assert(satelliteObstacles.every(o=>obstacles.includes(o)));
  assert(satelliteDry(l.x,l.z)&&satelliteDry(c.x,c.z));
  assert(radius(s.x,s.z)>52&&height(l.x,l.z)===satelliteHeight(l.x,l.z));
  assert(height(l.x,l.z)>1.8&&c.base===height(c.x,c.z)-.16);
  // Real separated dry terrain: there is no walkable bridge of hidden land.
  for(let x=50;x<=55;x+=.25)assert(height(x,5)<0&&satelliteBounds(x,5)&&!satelliteDry(x,5));
  assert(!satelliteBounds(58,15)&&!satelliteBounds(68,5)&&!satelliteBounds(61,-7));
  for(let x=-55;x<=55;x+=.625)for(let z=-55;z<=55;z+=.625){
    if(x<54.65||z<.1||z>9.9)assert.equal(height(x,z),northMoorHeight(x,z,westValleyHeight(x,z,northTerraceHeight(x,z,baseHeight(x,z)+headlandLift(x,z)+coastRavineLift(x,z)+ruinApproachLift(x,z)+northCapeLift(x,z)))));
  }
  for(const crystal of crystalPositions.slice(0,20))assert.equal(height(crystal.x,crystal.z),baseHeight(crystal.x,crystal.z)+headlandLift(crystal.x,crystal.z)+coastRavineLift(crystal.x,crystal.z));
  const mesh=satelliteTerrain().finish(),nature=satelliteScenery().finish();
  assert(mesh.length>0&&mesh.length<27000&&mesh.every(Number.isFinite));
  assert(nature.length>0&&nature.length<22000&&nature.every(Number.isFinite));
  for(let i=0;i<mesh.length;i+=7)assert(Math.abs(mesh[i+1]-height(mesh[i],mesh[i+2]))<.001,'rendered land exactly samples shared support height');
  assert(satelliteCoastPath.startsWith('M')&&satelliteCoastPath.endsWith('Z')&&!satelliteCoastPath.includes('NaN'));
  for(const [,X,Z] of satelliteCoastPath.matchAll(/[ML](\d+\.\d+),(\d+\.\d+)/g)){
    const x=Number(X)-mapX(0),z=Number(Z)-mapY(0);
    assert(Math.abs(height(x,z))<.035,'map coast follows actual waterline');
    const {MAP_EXTENT}=require(process.argv[2]+'/map-view.js');assert(Number(X)<MAP_EXTENT&&Number(Z)<MAP_EXTENT);
  }
  assert(crystalPublic(20)&&!crystalPublic(18)&&mapLandmarks.satelliteLift===c);
  // Compact minimap's translated .72 scale fits even the eastern end of
  // the approved movement envelope, including the player glyph tip.
  const compactX=52+.72*(s.x+s.rx*1.15-7.5);
  assert(compactX+.72*10<103);
  console.log('PASS: separate actual satellite mesh and dry/water geometry, bounded local corridor, old terrain/IDs intact, public crystal and map coastline aligned, compact minimap fits');
}
{
 const {cutPressureProfile,drawStroke}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const a=cutPressureProfile(.4,.8,.2,.3),tail=cutPressureProfile(.2,.8,.2,.3),tip=cutPressureProfile(.8,.8,.2,.3);
 assert(a.width>tail.width*2&&a.edge>tip.edge*3);
 assert(cutPressureProfile(.4,.8,.2,.9).width<a.width);
 for(const combo of [1,2])for(const angle of [0,.8,Math.PI,4.7])for(const elevation of [0,6]){
  for(let i=0;i<66;i++){
   const age=i/100,m=new Mesh();
   drawStroke(m,{id:20,kind:'slash',combo,preparedAt:0,time:.3,x:3,z:8,y:height(3,8)+elevation,angle},age);
   const v=m.finish();assert(v.every(Number.isFinite)&&v.length<(combo===1?90000:180000));
   if(age>=(combo===1?.44:.65))assert.equal(v.length,0);
  }
 }
 for(let q=0;q<100;q++)for(let u=0;u<100;u++){
  const p=cutPressureProfile(q/100,Math.min(1,u/28),Math.max(0,(u-32)/68),u/100);
  assert(Object.values(p).every(Number.isFinite)&&p.width>=.35&&p.width<=1.17&&p.edge>.008&&p.edge<.047);
 }
}
console.log('PASS: moving blade pressure crest narrows leading and trailing tips, rolls the feathered face, original mesh limits and expiry');
{
  const {windPuzzle:c,puzzleMechanisms,puzzleApproaches,puzzleReward,puzzleMechanismObstacles,puzzleObstacles,obstacles,crystalPositions,height}=require(process.argv[2]+'/island.js');
  const {puzzleCourtyard,puzzleCourtyardFloor,puzzleRotor}=require(process.argv[2]+'/scenery.js');
  const {crystalPublic,explorationMarkers,defaultMapFilters}=require(process.argv[2]+'/exploration-map.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
  assert.equal(crystalPositions.length,23);
  assert.equal(crystalPositions[21],puzzleReward);
  assert(!(MAIN_MASK&(1<<21)));
  assert.equal(puzzleMechanisms.length,2);assert(puzzleMechanisms.every(p=>Math.hypot(p.x-c.x,p.z-c.z)<c.r));
  assert(puzzleObstacles.every(p=>obstacles.includes(p)));
  for(const [i,p] of puzzleMechanisms.entries()){
    assert.deepEqual(puzzleMechanismObstacles[i],[p.x,p.z,p.bodyR]);
    assert.deepEqual(p.pivot,[p.x,height(p.x,p.z)+2.35,p.z+.47]);
    assert(p.pivot[1]-.78-height(p.x,p.z)>1.5);
    const a=puzzleApproaches[i];
    assert(Math.hypot(a.x-p.x,a.z-p.z)<p.r);
    assert(obstacles.every(([x,z,r])=>Math.hypot(a.x-x,a.z-z)>r+.32));
  }
  for(const p of [...coinPositions,...crystalPositions.slice(0,21)])for(const [x,z,r] of puzzleObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
  const a=puzzleCourtyard().finish(),b=puzzleCourtyardFloor().finish(),r=puzzleRotor().finish();
  assert(a.length>0&&a.length<27000&&a.every(Number.isFinite));
  assert(b.length>0&&b.length<15000&&b.every(Number.isFinite));
  assert(r.length>0&&r.length<13000&&r.every(Number.isFinite));
  for(let i=0;i<r.length;i+=7)assert(Math.hypot(r[i],r[i+1])<=.781&&Math.abs(r[i+2])<=.11);
  for(let i=0;i<b.length;i+=21)for(let j=0;j<=4;j++)for(let k=0;k<=4-j;k++){
    const u=j/4,v=k/4,w=1-u-v,x=b[i]*u+b[i+7]*v+b[i+14]*w,y=b[i+1]*u+b[i+8]*v+b[i+15]*w,z=b[i+2]*u+b[i+9]*v+b[i+16]*w;
    assert(y-height(x,z)>.035&&y-height(x,z)<.18);
  }
  assert(!crystalPublic(21)&&!crystalPublic(21,1)&&!crystalPublic(21,2)&&crystalPublic(21,3)&&!crystalPublic(18,3));
  const g=new Game();
  for(const mask of [0,1,2,3]){
    const markers=explorationMarkers({...g,collected:0,puzzleMask:mask,enemyMarkers:[]},defaultMapFilters());
    assert.equal(markers.some(v=>v.id==='crystal-21'),mask===3);
    for(let i=0;i<2;i++)assert.equal(markers.find(v=>v.id==='puzzle-'+i).state,mask&(1<<i)?'done':'open');
  }
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    const route=[{x:0,z:20},{x:0,z:12},{x:0,z:0},{x:7,z:-7},{x:16,z:-3},...puzzleApproaches,puzzleReward];
    for(const q of route.slice(1))assert(walk(q),'both wind puzzle approaches and reward center accessible');
    for(const q of route.slice(0,-1).reverse())assert(walk(q),'puzzle courtyard return route');
    assert(g.hp===5&&Math.hypot(g.x,g.z-20)<.35);
  }
  console.log('PASS: two reachable puzzle mechanisms from live spawn at four rates and return; exact rotor pivots, collision circles and ground-conforming channels; map only reveals crystal after mask=3');
}
// TWO WIND MECHANISMS: actual walk, proximity and aimed charged pulse, single crystal, v7 persistence.
{
 const {puzzleMechanisms,puzzleReward,height}=require(process.argv[2]+'/island.js');
 const {puzzleRewardIndex,puzzleRewardBit,validatePuzzle,chargedWindHitsPuzzle}=require(process.argv[2]+'/wind-puzzle.js');
 const {decodeProgress,encodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const bit=puzzleRewardBit();assert.equal(puzzleRewardIndex(),21);assert(bit===1<<21);
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const steer=(g,x,z,dt)=>{for(let i=0;i<Math.ceil(20/dt);i++){const d=Math.hypot(x-g.x,z-g.z);if(d<.2)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);}g.stickX=g.stickY=0;};
 const saved=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask});
 for(const hz of [20,30,60,120])for(const hero of [0,1])for(const held of [false,true]){
  const dt=1/hz,g=new Game();g.hero=hero;
  for(const [x,z] of [[.8,24.4],[2.5,27.7],[5,27.7],[12,27.7],[20,27],[29,20],[34,13],[32,5],[29,-1],[25,-1],[21,-1],[18.5,-3.15]])steer(g,x,z,dt);
  assert(g.hp===5&&g.puzzleNear===0&&g.canStartPuzzle&&!g.crystalUnlocked(21));
  g.paused=true;assert(!g.startPuzzle());g.paused=false;g.jump();assert(!g.startPuzzle());wait(g,dt,1.2);
  assert(g.startPuzzle()&&g.puzzleMask===1&&!g.startPuzzle()&&!g.crystalUnlocked(21));
  // The actual reward position is accessible but cannot grant anything yet.
  const partial=safe();partial.restoreProgress(decodeProgress(saved(g)));assert(partial.puzzleMask===1&&!partial.crystalUnlocked(21)&&partial.collected===g.collected&&partial.coins===g.coins);
  partial.x=puzzleReward.x;partial.z=puzzleReward.z;partial.y=height(partial.x,partial.z);wait(partial,dt,.4);
  assert(!(partial.collected&bit)&&partial.puzzleMask===1);
  steer(g,21,-3,dt);steer(g,23.5,.1,dt);g.face=Math.PI;
  assert(!g.canStartPuzzle&&chargedWindHitsPuzzle(g.x,g.y,g.z,Math.PI,1));
  if(held)g.pressAttack();else g.heavyAttack();wait(g,dt,.2);assert.equal(g.puzzleMask,1,'no early activation during preparation');
  wait(g,dt,held?1.5:1);if(held)g.releaseAttack();assert(g.puzzleMask===3&&g.crystalUnlocked(21)&&g.hp===5);
  steer(g,21,-3,dt);steer(g,puzzleReward.x,puzzleReward.z,dt);wait(g,dt,.4);
  assert(g.collected&bit);const collected=g.collected,coins=g.coins;
  wait(g,dt,1);assert.equal(g.collected,collected);assert.equal(g.coins,coins);
  const restored=safe(),raw=saved(g);assert.equal(JSON.parse(raw).v,7);restored.restoreProgress(decodeProgress(raw));
  assert(restored.puzzleMask===3&&restored.collected===collected&&restored.coins===coins);
  restored.respawn();assert(restored.puzzleMask===3&&restored.collected===collected);
 }
 // Bad direction, reverse side, unrelated/elevated/too-far and cancelled
 // pulse must not turn a rotor, and a manual interaction works at either one.
 const p=puzzleMechanisms[0],x=p.x,z=p.z+5.1,y=height(x,z);
 assert(chargedWindHitsPuzzle(x,y,z,Math.PI,0));assert(!chargedWindHitsPuzzle(x,y,z,0,0));assert(!chargedWindHitsPuzzle(x,y+3,z,Math.PI,0));
 assert(!chargedWindHitsPuzzle(x,height(x,z+8),z+8,Math.PI,0));assert(!chargedWindHitsPuzzle(x,height(x,p.z-3),p.z-3,0,0));assert(!chargedWindHitsPuzzle(x,y,z,Math.PI,1));
 const cancelled=safe();cancelled.x=x;cancelled.z=z;cancelled.y=y;cancelled.face=Math.PI;cancelled.heavyAttack();cancelled.update(.05);cancelled.respawn();wait(cancelled,1/60,1.2);assert.equal(cancelled.puzzleMask,0);
 const manual=safe();for(let i=1;i>=0;i--){const p=puzzleMechanisms[i];manual.x=p.x;manual.z=p.z+1.9;manual.y=height(manual.x,manual.z);assert(manual.startPuzzle());assert(!manual.startPuzzle());}assert(manual.puzzleMask===3);
 for(const v of [-1,4,1.2,'3',null,NaN])assert.equal(validatePuzzle(v),0);
 const legacy={keeper:'complete',currency:freshCurrency(),main:{complete:true,crystals:11},station:true,mechanic:'complete',collected:11|(1<<20)|bit};
 const old=safe();old.restoreProgress(decodeProgress(encodeProgress(legacy)));assert(old.puzzleMask===0&&old.collected===(11|(1<<20))&&old.coins===40&&old.mainComplete&&old.stationActive);
 const corrupt=safe();corrupt.restoreProgress(decodeProgress(encodeProgress({...legacy,puzzle:7})));assert(corrupt.puzzleMask===0&&!(corrupt.collected&bit)&&corrupt.coins===40);
 console.log('PASS: actual two-rotor path both heroes and four rates, explicit and charged at committed impact, locked reward, one-time collection, v7 migration and invalid states');
}
{
  const {windRuin:w,ruinWallLaunch:l,ruinLaunchBank:b,ruinLanding:p,ruinApproachLift,height,baseHeight,headlandLift,coastRavineLift,northCapeLift,northTerraceHeight,westValleyHeight,northMoorHeight,satelliteHeight,crystalPositions}=require(process.argv[2]+'/island.js');
  const {windRuinMesh,ruinMarkers,terrain,meadow}=require(process.argv[2]+'/scenery.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.equal(crystalPositions.length,23);
  assert.deepEqual(crystalPositions[17],{x:22.9,z:35.6,y:8.23});
  assert.deepEqual(p,{x:22.9,z:35.6,y:7.15,r:1.65});
  assert(height(l.x,l.z)-baseHeight(l.x,l.z)>1.84);
  // A single ordinary jump cannot reach the original roof from this
  // approach. A deliberate wall-jump is needed after the horizontal run.
  let highest=0;
  for(let x=b.x-b.width;x<=b.x+b.width;x+=.05)for(let z=b.z-b.depth;z<=b.z+b.depth;z+=.05)
    highest=Math.max(highest,height(x,z));
  assert(highest+8.8**2/(2*19)<w.topY-.75);
  for(let x=-55;x<=55;x+=.625)for(let z=-55;z<=55;z+=.625){
    const q=((x-b.x)/b.width)**2+((z-b.z)/b.depth)**2;
    if(q>=1)assert.equal(height(x,z),northMoorHeight(x,z,westValleyHeight(x,z,northTerraceHeight(x,z,Math.max(baseHeight(x,z)+headlandLift(x,z)+coastRavineLift(x,z)+northCapeLift(x,z),satelliteHeight(x,z))))));
  }
  for(const p of [...coinPositions,...crystalPositions])assert.equal(ruinApproachLift(p.x,p.z),0);
  const a=windRuinMesh().finish(),m=ruinMarkers().finish();
  assert(a.length>0&&a.length<30000&&a.every(Number.isFinite));
  assert(m.length>0&&m.length<3000&&m.every(Number.isFinite));
  assert(terrain().finish().every(Number.isFinite)&&meadow().every(x=>x.mesh.finish().every(Number.isFinite)));
  for(const fps of [20,30,60,120]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [{x:2,z:27},{x:12,z:28},{x:12,z:36.7},l])assert(walk(q),'walk to real earthen wall launch bank');
    g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps;i++)g.update(1/fps);
    assert(g.hp===5&&!g.air&&Math.abs(g.y-height(g.x,g.z))<.06&&g.y>4.0);
    assert(Math.hypot(g.x-l.x,g.z-l.z)<.35);
  }
  console.log('PASS: real raised approach bank at four rates, original roof/crystal preserved, ordinary jump alone insufficient, all former collectible heights unchanged, finite horizontal-wall geometry');
}
{
 const {ultimateRecoveryBeat,ULT_RETURN_BEGIN,ULT_RETURN_SETTLED,ruptureShot}=require(process.argv[2]+'/cinema.js');
 assert.deepEqual(ultimateRecoveryBeat(ULT_RETURN_BEGIN),{orbit:0,focus:0,lens:0});
 assert.deepEqual(ultimateRecoveryBeat(ULT_RETURN_SETTLED),{orbit:1,focus:1,lens:1});
 let prior=ultimateRecoveryBeat(4.8);
 for(let i=1;i<=1300;i++){
  const t=4.8+i/1000,b=ultimateRecoveryBeat(t);
  for(const k of ['orbit','focus','lens'])assert(b[k]>=prior[k]&&b[k]<=1&&b[k]-prior[k]<.003);
  assert(b.focus>=b.orbit&&b.lens>=b.orbit);prior=b;
 }
 for(let i=0;i<16;i++)for(const turn of [-2.7,0,2.7]){
  const angle=i*Math.PI/8,cast={...groundCast,angle};
  const idleAngle=angle+turn,idle={eye:[cast.x+Math.sin(idleAngle)*6,cast.y+5,cast.z+Math.cos(idleAngle)*6],target:[cast.x,cast.y+1.6,cast.z],roll:.035,fov:1};
  const side=chooseSide(cast);let prev=ruptureShot(cast,4.89,side,idle);
  for(let n=1;n<=1080;n++){
   const age=4.89+n/1000,a=ruptureShot(cast,age,side,idle);
   assert([...a.eye,...a.target,a.fov,a.roll].every(Number.isFinite));
   assert(Math.hypot(a.eye[0]-cast.x,a.eye[2]-cast.z)>4.4);
   assert(Math.hypot(...a.eye.map((x,j)=>x-prev.eye[j]))<.08);prev=a;
  }
  for(const age of [ULT_RETURN_SETTLED,6.0,6.05]){
   const a=ruptureShot(cast,age,side,idle);
   assert(Math.hypot(...a.eye.map((x,j)=>x-idle.eye[j]))<1e-6);
   assert(Math.hypot(...a.target.map((x,j)=>x-idle.target[j]))<1e-6&&Math.abs(a.fov-idle.fov)<1e-6&&Math.abs(a.roll-idle.roll)<1e-6);
  }
 }
}
console.log('PASS: camera focus, lens and stance settle before ultimate HUD/input return, smooth orbital path through 48 headings/turns, no change to sharp impact shots');
{
  const {traversalTrial:s,trialCheckpoints,trialPosts,obstacles,crystalPositions,height}=require(process.argv[2]+'/island.js');
  const {trialCourseFlags,trialCourseFloor,trialRingMesh}=require(process.argv[2]+'/scenery.js');
  const {explorationMarkers,defaultMapFilters,trialPath}=require(process.argv[2]+'/exploration-map.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.equal(crystalPositions.length,23);
  assert.equal(s.duration,8);assert.equal(s.reward,12);
  assert.equal(trialCheckpoints.length,4);
  assert(trialPosts.every(p=>obstacles.includes(p)));
  for(const p of [...coinPositions,...crystalPositions])for(const [x,z,r] of trialPosts)assert(Math.hypot(p.x-x,p.z-z)>r+1);
  for(const p of [s,...trialCheckpoints]){
    assert(height(p.x,p.z)>.75);
    assert(obstacles.every(([x,z,r])=>Math.hypot(p.x-x,p.z-z)>r+.32));
  }
  const flags=trialCourseFlags().finish(),floor=trialCourseFloor().finish();
  assert(flags.length>0&&flags.length<6000&&flags.every(Number.isFinite));
  assert(floor.length>0&&floor.length<17000&&floor.every(Number.isFinite));
  for(let i=-1;i<trialCheckpoints.length;i++){
    const p=i===-1?s:trialCheckpoints[i],ring=trialRingMesh(i).finish();
    assert(ring.length>0&&ring.length<4000&&ring.every(Number.isFinite));
    for(let j=0;j<ring.length;j+=7){
      const x=ring[j],y=ring[j+1],z=ring[j+2];
      assert(Math.abs(y-height(x,z)-.145)<.002);
      assert(Math.hypot(x-p.x,z-p.z)<=p.r*1.025+.002);
    }
  }
  assert(trialRingMesh(4).finish().length===0);
  assert(trialPath.startsWith('M')&&!trialPath.includes('NaN'));
  const mock=new Game();
  for(const [active,next,done] of [[false,0,false],[true,0,false],[true,2,false],[false,4,true]]){
    const markers=explorationMarkers({...mock,enemyMarkers:[],trialActive:active,trialNext:next,trialCompleted:done},defaultMapFilters());
    assert.equal(markers.find(m=>m.id==='trial-start').state,done?'done':'open');
    assert.equal(markers.some(m=>m.id==='trial-next'),active);
    if(active)assert.equal(markers.find(m=>m.id==='trial-next').x,trialCheckpoints[next].x);
  }
  for(const fps of [20,30,60,120])for(const sprint of [false,true]){
    const g=new Game();g.run=true;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    for(const q of [{x:2,z:27},s])assert(walk(q),'reach trial start from actual spawn');
    g.run=sprint;const start=g.time;
    for(const q of trialCheckpoints)assert(walk(q),'physical timed course waypoints reachable');
    assert(g.hp===5&&g.time-start<s.duration);
  }
  console.log('PASS: grounded wind course from live spawn at four rates, normal walk and sprint within eight seconds, finite static rings and active overlay, optional map state and old collectible clearance');
}
// TIMED MEADOW TRIAL: actual sequential gates, accessible timer, one-time reward and v8 migration.
{
 const {traversalTrial:t,trialCheckpoints:points,height}=require(process.argv[2]+'/island.js');
 const {TRIAL_COUNT,TRIAL_SECONDS,TRIAL_REWARD,trialGateOccupied,validateTrial}=require(process.argv[2]+'/traversal-trial.js');
 const {decodeProgress,encodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const steer=(g,x,z,dt)=>{for(let i=0;i<Math.ceil(15/dt);i++){const d=Math.hypot(x-g.x,z-g.z);if(d<.17)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);}g.stickX=g.stickY=0;};
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const saved=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask,trial:g.trialCompleted});
 const fixture=()=>{const g=safe();g.x=t.x;g.z=t.z;g.y=height(t.x,t.z);assert(g.canStartTrial);return g;};
 assert.equal(TRIAL_COUNT,4);assert.equal(TRIAL_SECONDS,8);assert.equal(TRIAL_REWARD,12);
 for(const hz of [20,30,60,120])for(const hero of [0,1]){
  const dt=1/hz,g=new Game();g.hero=hero;assert(!g.startTrial());
  steer(g,2,25,dt);steer(g,t.x,t.z,dt);assert(g.hp===5&&g.canStartTrial&&g.trialNear&&!g.trialCompleted);
  const coins=g.coins;g.paused=true;assert(!g.startTrial());g.paused=false;
  assert(g.startTrial()&&g.trialActive&&g.trialNext===0&&g.trialRemaining===TRIAL_SECONDS&&!g.startTrial());
  wait(g,dt,.2);const time=g.trialTimeLeft;g.paused=true;wait(g,dt,10);assert(g.trialActive&&g.trialTimeLeft===time&&g.trialNext===0);g.paused=false;
  // Ordinary walk (hero0) or sprint (hero1) both finish safely with live enemies.
  g.run=hero===1;for(let i=0;i<points.length;i++){steer(g,points[i].x,points[i].z,dt);assert(g.trialNext===i+1,`gate ${i+1}`);}
  g.run=false;assert(g.trialStatus==='won'&&!g.trialActive&&g.trialCompleted&&g.trialRewardedNow&&g.hp===5&&g.coins===coins+TRIAL_REWARD&&g.trialElapsed<6);
  const raw=saved(g);assert.equal(JSON.parse(raw).v,8);const loaded=safe();loaded.restoreProgress(decodeProgress(raw));assert(loaded.trialCompleted&&loaded.trialStatus==='idle'&&loaded.coins===g.coins&&loaded.collected===g.collected);
  // Real replay from the same start cannot pay again, even after reload.
  steer(loaded,2,25,dt);steer(loaded,t.x,t.z,dt);assert(loaded.startTrial());for(const p of points)steer(loaded,p.x,p.z,dt);
  assert(loaded.trialStatus==='won'&&loaded.trialCompleted&&!loaded.trialRewardedNow&&loaded.coins===g.coins);
  const failure=fixture();assert(failure.startTrial());wait(failure,dt,TRIAL_SECONDS+.1);assert(failure.trialStatus==='failed'&&failure.trialFailure==='time'&&!failure.trialCompleted&&failure.coins===0);assert(failure.startTrial()&&failure.trialNext===0&&failure.trialRemaining===TRIAL_SECONDS);
  assert(failure.cancelTrial()&&failure.trialFailure==='cancel'&&!failure.cancelTrial());assert(failure.startTrial());failure.respawn();assert(failure.trialFailure==='death'&&!failure.trialCompleted&&failure.coins===0);
  const fall=fixture();fall.startTrial();fall.x=52;fall.z=0;fall.y=0;fall.air=true;fall.update(dt);assert(fall.trialStatus==='failed'&&fall.trialFailure==='fall'&&!fall.trialCompleted&&fall.coins===0);
  const order=fixture();order.startTrial();order.x=points[2].x;order.z=points[2].z;order.y=height(order.x,order.z);order.update(dt);assert(order.trialNext===0,'skipped gate cannot count');
  order.x=points[0].x;order.z=points[0].z;order.y=height(order.x,order.z)+3;order.air=true;order.vy=0;order.update(dt);assert(order.trialNext===0,'flight high above gate cannot count');
  const abandoned=safe();abandoned.restoreProgress(decodeProgress(saved(order)));assert(!abandoned.trialCompleted&&!abandoned.trialActive&&abandoned.trialNext===0&&abandoned.coins===0);
  assert(!trialGateOccupied(99,0,0,0));
 }
 const legacy={keeper:'complete',currency:freshCurrency(),main:{complete:true,crystals:11},station:true,mechanic:'complete',collected:11|(1<<20)|(1<<21),puzzle:3};
 const old=safe();old.restoreProgress(decodeProgress(encodeProgress(legacy)));assert(old.puzzleMask===3&&old.collected===legacy.collected&&old.coins===40&&!old.trialCompleted&&old.mainComplete&&old.stationActive);
 const bad=safe();bad.restoreProgress(decodeProgress(encodeProgress({...legacy,trial:'true'})));assert(!bad.trialCompleted&&bad.coins===40);
 const won=safe();won.restoreProgress(decodeProgress(encodeProgress({...legacy,trial:true})));assert(won.trialCompleted&&won.coins===52&&won.collected===legacy.collected&&won.puzzleMask===3);won.respawn();assert(won.trialCompleted&&won.coins===52);Object.assign(won,new Game());assert(!won.trialCompleted&&won.coins===0&&won.trialStatus==='idle');
 assert(!validateTrial(1)&&!validateTrial('true')&&validateTrial(true));
 console.log('PASS: real meadow trial walk/sprint both heroes four rates, explicit ordered ground gates, pause/fail/retry/abort, one-time coins and v8 legacy preservation');
}

// LEIA OBSERVATION QUEST: explicit post visits, either order, return and v9 one-time coins.
{
 const {LEIA,observationCount,validateObservation,leiaMesh}=require(process.argv[2]+'/observation.js');
 const {observationPosts,height}=require(process.argv[2]+'/island.js');
 const {decodeProgress,encodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const {trackedSide,validateTrack,journalEntries}=require(process.argv[2]+'/journal.js');
 const steer=(g,x,z,dt)=>{for(let i=0;i<Math.ceil(25/dt);i++){const d=Math.hypot(x-g.x,z-g.z);if(d<.17)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);}g.stickX=g.stickY=0;};
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const saved=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask,trial:g.trialCompleted,observation:{stage:g.observationQuest,mask:g.observationMask}});
 const way=[[-6.12,29.5],[-8.5,32.6],[-12.5,33.3],[-15,29]];
 for(const hz of [20,30,60,120])for(const hero of [0,1]){
  const dt=1/hz,g=new Game();g.hero=hero;g.run=hero===1;
  // Before acceptance, passing either flag cannot mark anything.
  const early=safe();early.x=observationPosts[0].x;early.z=observationPosts[0].z;early.y=height(early.x,early.z);wait(early,dt,.4);assert(!early.observeWindPost()&&early.observationPostNear<0&&early.observationMask===0);
  for(const [x,z] of [[-2.6,25.6],[LEIA.x,LEIA.z]])steer(g,x,z,dt);assert(g.observationNear&&g.canTalkObservation&&g.hp===5&&!g.observationMask);
  g.paused=true;assert(!g.talkObservation());g.paused=false;g.jump();assert(!g.talkObservation());wait(g,dt,1.3);
  assert(g.talkObservation()&&g.observationQuest==='seeking'&&g.observationMask===0&&!g.talkObservation());
  const coins=g.coins;for(const [x,z] of way)steer(g,x,z,dt);wait(g,dt,.5);assert(g.observationPostNear===0&&g.observationMask===0,'no automatic mark');
  if(hero===1){steer(g,observationPosts[1].x,observationPosts[1].z,dt);wait(g,dt,.5);}
  const first=hero===1?1:0;assert(g.observationPostNear===first&&g.canObservePost);
  g.paused=true;assert(!g.observeWindPost());g.paused=false;
  assert(g.observeWindPost()&&g.observationMask===(1<<first)&&!g.observeWindPost()&&observationCount(g.observationMask)===1&&g.coins===coins);
  const partial=safe();partial.restoreProgress(decodeProgress(saved(g)));assert(partial.observationQuest==='seeking'&&partial.observationMask===g.observationMask&&partial.coins===coins);
  const next=observationPosts[1-first];steer(g,next.x,next.z,dt);wait(g,dt,.5);assert(g.observeWindPost()&&g.observationQuest==='return'&&g.observationMask===3&&!g.observeWindPost()&&g.coins===coins);
  if(hero===0)for(const [x,z] of [[-20,32.4],[-16,34.2]])steer(g,x,z,dt);
  for(const [x,z] of [[-11.8,34.2],[-8.5,32.6],[-6.12,29.5],[LEIA.x,LEIA.z]])steer(g,x,z,dt);wait(g,dt,.5);assert(g.observationNear&&g.canTalkObservation&&g.hp===5);
  assert(g.talkObservation()&&g.observationQuest==='complete'&&g.coins===coins+LEIA.reward&&!g.talkObservation());
  const raw=saved(g);assert.equal(JSON.parse(raw).v,9);const loaded=safe();loaded.restoreProgress(decodeProgress(raw));assert(loaded.observationQuest==='complete'&&loaded.observationMask===3&&loaded.coins===g.coins&&loaded.collected===g.collected);
  loaded.respawn();assert(loaded.observationQuest==='complete'&&loaded.observationMask===3&&loaded.coins===g.coins);
  Object.assign(loaded,new Game());assert(loaded.observationQuest==='offered'&&loaded.observationMask===0&&loaded.coins===0);
 }
 assert.deepEqual(validateObservation({stage:'offered',mask:3}),{stage:'offered',mask:0});assert.deepEqual(validateObservation({stage:'complete',mask:1}),{stage:'seeking',mask:1});
 assert.deepEqual(validateObservation({stage:'seeking',mask:3}),{stage:'return',mask:3});assert.deepEqual(validateObservation({stage:'return',mask:'3'}),{stage:'seeking',mask:0});
 const legacy={keeper:'complete',currency:freshCurrency(),main:{complete:true,crystals:11},station:true,mechanic:'complete',collected:11|(1<<20)|(1<<21),puzzle:3,trial:true};
 const old=safe();old.restoreProgress(decodeProgress(encodeProgress(legacy)));assert(old.observationQuest==='offered'&&old.observationMask===0&&old.coins===52&&old.mainComplete&&old.stationActive&&old.trialCompleted&&old.puzzleMask===3);
 const won=safe();won.restoreProgress(decodeProgress(encodeProgress({...legacy,observation:{stage:'complete',mask:3}})));assert(won.coins===70&&won.collected===legacy.collected&&won.observationQuest==='complete');
 assert.equal(validateTrack('observation'),'observation');assert(trackedSide('auto','observation','seeking'));assert(trackedSide('observation','observation','return'));assert(!trackedSide('keeper','observation','return'));assert(!trackedSide('auto','observation','complete'));
 assert.equal(journalEntries(old)[3].status,'Не принято');assert(journalEntries(old)[3].hint.includes('площад'));assert(journalEntries(won)[3].done&&!journalEntries(won)[3].hint);
 const mesh=leiaMesh().finish();assert(mesh.length>0&&mesh.length<120000&&mesh.every(Number.isFinite));
 console.log('PASS: live Leia observations both hero/orders four rates, explicit accepted marks, no repeat award, v9 migration, journal and distinct finite mesh');
}
{
 const {recallRibbonProfile}=require(process.argv[2]+'/dive.js');
 const start=recallRibbonProfile(.72,0,0),open=recallRibbonProfile(.72,.30,0),late=recallRibbonProfile(.20,.93,0);
 assert(start.mask<.001&&open.mask>.6&&late.mask<.001);
 for(const k of [0,1,2])for(let i=0;i<=100;i++)for(let j=0;j<=40;j++){
   const p=recallRibbonProfile(i/100,j/40,k);
   assert(Object.values(p).every(Number.isFinite));
   assert(p.mask>=0&&p.mask<=1&&p.width>=0&&p.width<=1&&p.lip>=.29&&p.lip<=1);
 }
 for(const u of [0,.2,.4,.6,.8,1]){
  assert(recallRibbonProfile(0,u,0).width<1e-8);
  assert(recallRibbonProfile(1,u,0).width<1e-8);
 }
}
console.log('PASS: recall crest grows in its direction of travel, clears its tail, tapers both ends and remains finite');
{
  const {observationPosts,observationTrail,observationReturnTrail,observationPoleObstacles,obstacles,crystalPositions,height}=require(process.argv[2]+'/island.js');
  const {observationPennants,observationMarkers}=require(process.argv[2]+'/scenery.js');
  const {coinPositions}=require(process.argv[2]+'/currency.js');
  assert.equal(crystalPositions.length,23);
  assert.deepEqual(observationPosts,[{x:-15,z:29,r:1.55},{x:-25,z:29,r:1.55}]);
  assert(observationPoleObstacles.every(p=>obstacles.includes(p)));
  for(const [i,p] of observationPosts.entries()){
    assert.deepEqual(observationPoleObstacles[i],[p.x,p.z-1,.21]);
    assert(height(p.x,p.z)>.75);
    assert(obstacles.every(([x,z,r])=>Math.hypot(p.x-x,p.z-z)>r+.32));
  }
  assert(obstacles.every(([x,z,r])=>Math.hypot(-4-x,30.5-z)>r+.32),'Leia center clear');
  for(const p of [...coinPositions,...crystalPositions])for(const [x,z,r] of observationPoleObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
  const a=observationPennants().finish(),b=observationMarkers().finish();
  assert(a.length>0&&a.length<13000&&a.every(Number.isFinite));
  assert(b.length>0&&b.length<7000&&b.every(Number.isFinite));
  assert(Array.from({length:a.length/7},(_,i)=>a[i*7+6]).some(v=>v>0),'new pennant fabric has actual wind weights');
  for(let i=0;i<b.length;i+=21)for(let j=0;j<=4;j++)for(let k=0;k<=4-j;k++){
    const u=j/4,v=k/4,w=1-u-v,x=b[i]*u+b[i+7]*v+b[i+14]*w,y=b[i+1]*u+b[i+8]*v+b[i+15]*w,z=b[i+2]*u+b[i+9]*v+b[i+16]*w;
    assert(y-height(x,z)>.035&&y-height(x,z)<.18,'ground marker follows actual ground');
  }
  for(const fps of [20,30,60,120])for(const sprint of [false,true]){
    const g=new Game();g.run=sprint;
    const walk=q=>{for(let i=0;i<fps*10;i++){
      const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);
      g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);
      if(d<.25)return true;
    }return false};
    const stop=()=>{g.stickX=g.stickY=0;for(let i=0;i<fps;i++)g.update(1/fps)};
    for(const q of [{x:-2.6,z:25.6},{x:-4,z:30.5},...observationTrail.map(([x,z])=>({x,z}))]){
      assert(walk(q),'reach both real observation locations from spawn');
      if(q.x===-4||observationPosts.some(p=>p.x===q.x&&p.z===q.z))stop();
    }
    for(const q of [...observationReturnTrail.slice(1).map(([x,z])=>({x,z})),{x:-4,z:30.5},{x:-2.6,z:25.6},{x:0,z:20}])assert(walk(q),'safe southern return arc');
    assert(g.hp===5&&Math.hypot(g.x,g.z-20)<.35);
  }
  console.log('PASS: two real wind observation posts and open interaction/NPC centers, finite wind pennants and ground markers, live normal/sprint loop at four rates with one-second observation stops, old collectible clearance');
}
{
 const {explorationMarkers,defaultMapFilters}=require(process.argv[2]+'/exploration-map.js');
 const {LEIA}=require(process.argv[2]+'/observation.js');
 const filters=defaultMapFilters(),g=new Game();
 const state={x:g.x,z:g.z,face:g.face,collected:0,mainComplete:false,keeperQuest:'offered',mechanicQuest:'offered',stationActive:false,enemyMarkers:[]};
 const m=(quest,mask,f=filters)=>explorationMarkers({...state,observationQuest:quest,observationMask:mask},f);
 assert(m('offered',0).some(p=>p.id==='observer'&&p.x===LEIA.x&&p.z===LEIA.z&&p.state==='locked'));
 assert(!m('offered',0).some(p=>p.kind==='observation'));
 assert.equal(m('seeking',0).filter(p=>p.kind==='observation'&&p.state==='ready').length,2);
 assert(m('seeking',1).some(p=>p.id==='observation-0'&&p.state==='done'));
 assert(m('seeking',1).some(p=>p.id==='observation-1'&&p.state==='ready'));
 assert(m('return',3).some(p=>p.id==='observer'&&p.state==='ready'));
 assert(!m('complete',3).some(p=>p.kind==='observation'));
 assert(!m('seeking',0,{...filters,objectives:false}).some(p=>p.kind==='observation'));
 assert(!m('offered',0,{...filters,npc:false}).some(p=>p.id==='observer'));
}
console.log('PASS: observation map is optional, uses exact authored coordinates and hides unaccepted/completed post targets');

// TWO-WAY TRAVEL GATES: real primary unlock, explicit transfer, isolated bounds and v9 progress.
{
 const {hubTravelGate:h,isletTravelGate:e,travelCrystal:c,travelIsletBounds,travelIsletDry,crystalPositions,height,radius,startZ}=require(process.argv[2]+'/island.js');
 const {travelArrival,TRAVEL_COOLDOWN,travelBounds,travelCrystalIndex,travelCrystalBit}=require(process.argv[2]+'/travel.js');
 const {MAIN_CRYSTALS,MAIN_MASK}=require(process.argv[2]+'/objective.js');
 const {encodeProgress,decodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const [c0,c1,c3]=MAIN_CRYSTALS.map(i=>crystalPositions[i]);
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const steer=(g,x,z,dt,run=true)=>{g.run=run;const serial=g.shoreRecoveryCount;for(let i=0;i<Math.ceil(20/dt);i++){
  const d=Math.hypot(x-g.x,z-g.z);if(d<.3&&!g.air||g.shoreRecoveryCount!==serial)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);
 }g.stickX=g.stickY=0;g.run=false;};
 const saved=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask,trial:g.trialCompleted,observation:{stage:g.observationQuest,mask:g.observationMask}});
 assert.equal(travelCrystalIndex,22);assert.equal(travelCrystalBit,1<<22);assert.equal(TRAVEL_COOLDOWN,.75);
 assert(!travelBounds('mainland',0,61)&&travelBounds('islet',0,61)&&!travelBounds('islet',0,26.5));
 for(const hz of [20,30,60,120])for(const hero of [0,1]){
  const dt=1/hz,g=new Game();g.hero=hero;
  steer(g,-2.6,25.6,dt);steer(g,h.x,h.z,dt);assert(g.travelNear&&g.travelBlocked==='locked'&&!g.canTravel&&!g.travel()&&!g.crystalUnlocked(22));
  // The actual gate does NOT activate by passing through it, even unlocked.
  for(const [x,z] of [[0,20],[c0.x,17],[c0.x,c0.z],[6,10],[0,10],[c1.x,c1.z],[0,7],[7,7],[13,8],[c3.x,c3.z],[12,6],[8,0],[0,-5],[0,-15],[0,-18.5]])steer(g,x,z,dt);
  assert(g.mainCount===3&&g.hp===5&&g.finishMain()&&g.crystalUnlocked(22));
  for(const [x,z] of [[0,-15],[0,-5],[8,0],[8,12],[5,18],[0,22],[-2.6,25.6],[h.x,h.z]])steer(g,x,z,dt);
  assert(g.hp===5&&g.travelZone==='mainland'&&g.travelCount===0&&g.travelNear&&g.canTravel);
  g.paused=true;assert(!g.travel());g.paused=false;g.air=true;assert(!g.travel());g.air=false;
  g.trialStatus='running';assert(!g.travel()&&g.travelBlocked==='trial');g.trialStatus='idle';
  g.attackLeft=.2;assert(!g.travel()&&g.travelBlocked==='busy');g.attackLeft=0;
  g.hit=g.time;assert(!g.travel()&&g.travelBlocked==='combat');g.hit=-5;
  // A transfer is not a heal, recharge, reset, reward or alteration of enemies.
  g.hp=3;g.stamina=67;g.charge=2;g.skillCooldown=1.5;g.heavyCooldown=.8;g.rollCooldown=.4;g.stickX=.8;g.run=true;g.attackQueued=true;
  const enemyState=g.enemies.map(q=>({...q})),coins=g.coins,prior=g.collected;
  assert(g.travel()&&g.travelZone==='islet'&&g.travelCount===1&&g.travelNotice&&g.travelNear&&!g.canTravel&&g.travelBlocked==='cooldown');
  assert.deepEqual({x:g.x,z:g.z,y:g.y},travelArrival('islet'));assert(g.hp===3&&g.stamina===67&&g.charge===2&&g.skillCooldown===1.5&&g.heavyCooldown===.8&&g.rollCooldown===.4&&g.coins===coins&&g.collected===prior);
  assert.deepEqual(g.enemies,enemyState);assert(g.stickX===0&&!g.run&&!g.attackQueued&&!g.air);assert(!g.travel(),'no double tap');
  steer(g,c.x,c.z,dt,false);wait(g,dt,.5);assert(g.collected&travelCrystalBit);const collected=g.collected;
  steer(g,0,68,dt,false);assert.equal(g.shoreRecoveryCount,1);assert(g.travelZone==='islet'&&travelIsletDry(g.x,g.z)&&!g.air&&g.hp===3&&g.charge===2&&g.collected===collected&&g.coins===coins);
  wait(g,dt,1);assert.equal(g.shoreRecoveryCount,1);steer(g,e.x,e.z,dt,false);wait(g,dt,.5);
  assert(g.travelNear&&g.canTravel&&g.travel()&&g.travelZone==='mainland'&&g.travelCount===2&&g.collected===collected&&g.coins===coins&&g.hp===3);
  assert.deepEqual({x:g.x,z:g.z,y:g.y},travelArrival('mainland'));assert(!g.travel());
  const raw=saved(g);assert.equal(JSON.parse(raw).v,9);const loaded=safe();loaded.restoreProgress(decodeProgress(raw));assert(loaded.travelZone==='mainland'&&loaded.x===0&&loaded.z===startZ&&loaded.mainComplete&&loaded.collected===collected&&loaded.coins===coins);
  // Save reload/defeat resets only the session zone, not collected reward.
  const f=safe();f.restoreProgress(decodeProgress(raw));f.x=h.x;f.z=h.z;f.y=height(h.x,h.z);assert(f.travel());f.respawn();assert(f.travelZone==='mainland'&&f.z===startZ&&f.mainComplete&&f.collected===collected);
 }
 // Local movement remains genuinely separate at either boundary, and a
 // dry reward cannot be collected by positioning a non-unlocked fixture.
 const blocked=safe();blocked.x=0;blocked.z=50;blocked.y=10;blocked.air=true;for(let i=0;i<120;i++)blocked.move(0,22,1/60);assert(radius(blocked.x,blocked.z)<52&&!travelIsletBounds(blocked.x,blocked.z));
 const invalid=safe();invalid.x=c.x;invalid.z=c.z;invalid.y=height(c.x,c.z);invalid.update(1/60);assert(!(invalid.collected&travelCrystalBit));invalid.mainComplete=true;invalid.update(1/60);assert(!(invalid.collected&travelCrystalBit));
 const threat=safe();threat.mainComplete=true;threat.x=h.x;threat.z=h.z;threat.y=height(h.x,h.z);threat.enemies=[{x:h.x+.5,z:h.z,homeX:h.x+.5,homeZ:h.z,hp:3,stun:0,windup:.2,cooldown:0,flash:-5,face:0}];assert(!threat.travel()&&threat.travelBlocked==='combat');
 const legacy=safe();legacy.restoreProgress(decodeProgress(encodeProgress({keeper:'complete',currency:freshCurrency(),main:{complete:true,crystals:MAIN_MASK},station:true,mechanic:'complete',collected:MAIN_MASK|(1<<20)|(1<<21),puzzle:3,trial:true,observation:{stage:'complete',mask:3}})));assert(legacy.mainComplete&&legacy.travelZone==='mainland'&&legacy.coins===70&&legacy.collected===(MAIN_MASK|(1<<20)|(1<<21)));
 console.log('PASS: real locked/unlocked two-way gates, isolated islet, local water recovery, persistent crystal22, motion/cooldown/combat guards and prior progression four rates both heroes');
}
{
 const {evadeRimProfile,evadeBeat,WindGeometry}=require(process.argv[2]+'/effects.js');
 for(const age of [0,.08,.19,.30,.42,.55,.58])for(let i=0;i<64;i++){
  const p=evadeRimProfile(age,i*Math.PI*2/64);
  assert(Object.values(p).every(Number.isFinite));
  assert(p.primary>=0&&p.primary<=1&&p.cross>=0&&p.cross<=1&&p.width>=.010&&p.width<=.035);
 }
 assert(evadeRimProfile(.19,.8).primary>.9);
 assert(evadeRimProfile(.19,.8).cross<evadeRimProfile(.19,.8).primary);
 const peak=evadeBeat(.19),late=evadeBeat(.50);
 assert(peak.gold>late.gold);
 for(const a of [-2.4,-.8,0,1.4,2.7]){
  const e={id:500,kind:'perfectdodge',time:0,x:3,y:7,z:4,angle:a,combo:0};
  const g=new WindGeometry(true);
  for(let i=0;i<=36;i++){
   const d=g.build(i/60,[e]);
   assert(d.every(Number.isFinite)&&d.length<260000);
   if(i===12)assert(d.length>100);
   if(i===36)assert.equal(d.length,0);
  }
 }
}
console.log('PASS: perfect dodge full pale-gold rim, restrained cross-plane, progressive angular release and unchanged expiry');
{
 const {travelIslet,travelIsletDry,travelIsletBounds,travelIsletHeight,travelCrystal,hubTravelGate,isletTravelGate,travelGatePosts,travelObstacles,obstacles,crystalPositions,height,baseHeight,headlandLift,coastRavineLift,ruinApproachLift,northCapeLift,satelliteHeight}=require(process.argv[2]+'/island.js');
 const {travelGateMesh,travelGateFloor,travelIsletTerrain,travelIsletScenery}=require(process.argv[2]+'/scenery.js');
 assert.equal(crystalPositions[22],travelCrystal);assert(travelIsletBounds(travelIslet.x,travelIslet.z));
 assert(travelIsletDry(0,59.7)&&travelIsletDry(travelCrystal.x,travelCrystal.z)&&travelIsletDry(isletTravelGate.x,isletTravelGate.z));
 for(let z=51;z<=55;z+=.1)assert(height(0,z)<0,'island must not be joined to mainland');
 for(let z=54;z<69;z+=.25)for(let x=-14;x<=14;x+=.25){
   if(!travelIsletBounds(x,z))assert.equal(travelIsletHeight(x,z),baseHeight(x,z));
   if(!travelIsletBounds(x,z))assert.equal(height(x,z),Math.max(baseHeight(x,z)+headlandLift(x,z)+coastRavineLift(x,z)+ruinApproachLift(x,z)+northCapeLift(x,z),satelliteHeight(x,z)));
 }
 assert(!travelIsletBounds(0,52)&&!travelIsletBounds(13,61)&&!travelIsletBounds(-13,61)&&!travelIsletBounds(0,69));
 assert(travelIsletDry(8,61)&&travelIsletDry(-8,61),'new residential shoulders must be real dry land');
 assert(travelObstacles.every(p=>obstacles.includes(p)));
 for(const g of [hubTravelGate,isletTravelGate]){
   for(const [x,z,r] of travelGatePosts)assert(Math.hypot(x-g.x,z-g.z)>g.r+r+.1);
 }
 for(const p of crystalPositions.slice(0,22))for(const [x,z,r] of travelObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
 for(const [f,max] of [[travelGateMesh,1500],[travelGateFloor,320],[travelIsletTerrain,3200],[travelIsletScenery,2200]]){
   const data=f().finish();assert(data.length>0&&data.length/21<=max&&data.every(Number.isFinite));
 }
 // Test hub approach and return with the real v171 Game and enemies.
 for(const fps of [20,30,60,120])for(const sprint of [false,true]){
   const g=new Game();g.run=sprint;
   const walk=(x,z)=>{for(let i=0;i<fps*10;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);if(d<.25)return;}assert.fail('travel gate not walkable');};
   walk(-2.6,25.6);walk(hubTravelGate.x,hubTravelGate.z);walk(-4,30.5);walk(-2.6,25.6);walk(0,20);
   g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps;i++)g.update(1/fps);
   assert.equal(g.hp,5);assert(!g.air);
 }
 console.log('PASS portal pair, independent dry-land terrain, modest finite meshes and old hub route (20/30/60/120dt, walk/run)');
}
{
 const {travelGateCenter,travelGateRim,travelGateFlow}=require(process.argv[2]+'/travel-glow.js');
 const {travelCoastPath,explorationMarkers,defaultMapFilters,crystalPublic}=require(process.argv[2]+'/exploration-map.js');
 const {hubTravelGate,isletTravelGate,height,travelCrystal,crystalPositions}=require(process.argv[2]+'/island.js');
 const idx=crystalPositions.indexOf(travelCrystal);
 assert.equal(idx,22);assert(!crystalPublic(idx,0,false)&&crystalPublic(idx,0,true));
 const d=travelGateRim().finish(),f=travelGateFlow().finish();
 for(const arr of [d,f]){assert(arr.length>0&&arr.length<24000&&arr.every(Number.isFinite));for(let i=0;i<arr.length;i+=7)assert(arr[i+6]>=0&&arr[i+6]<=1);}
 for(const p of [hubTravelGate,isletTravelGate]){
  const center=travelGateCenter(p),spring=Math.max(height(p.x-2,p.z),height(p.x+2,p.z),height(p.x,p.z))+2.15;
  assert.deepEqual(center,[p.x,spring-.47,p.z-.02]);
  assert(center[1]+1.70+.095<spring+1.79*.75);
 }
 assert.equal((travelCoastPath.match(/[ML]/g)||[]).length,176);assert(!travelCoastPath.includes('NaN'));
 const state={x:0,z:20,face:0,collected:0,mainComplete:false,keeperQuest:'offered',mechanicQuest:'offered',stationActive:false,enemyMarkers:[]};
 const m=(done,f=defaultMapFilters())=>explorationMarkers({...state,mainComplete:done},f);
 assert(m(false).some(p=>p.id==='hub-travel'&&p.state==='locked'));
 assert(!m(false).some(p=>p.id==='islet-travel'||p.id==='crystal-22'));
 assert(m(true).some(p=>p.id==='hub-travel'&&p.state==='ready'));
 assert(m(true).some(p=>p.id==='islet-travel'&&p.x===isletTravelGate.x&&p.z===isletTravelGate.z));
 assert(m(true).some(p=>p.id==='crystal-22'&&p.x===travelCrystal.x&&p.z===travelCrystal.z));
 assert(!m(true,{...defaultMapFilters(),objectives:false}).some(p=>p.kind==='travel'));
}
console.log('PASS: accurately anchored open travel rims, local coastline, gate and reward map visibility tied to real unlock');
// Sentry encounter: fixed telegraph and release, local arena leash, no projectile.
{
 const {SENTRY_WINDUP,SENTRY_PULSE_RADIUS}=require(process.argv[2]+'/play.js');
 const {enemySpawns,obstacles,windRuin}=require(process.argv[2]+'/island.js');
 const {decodeProgress,freshCurrency,dropSpiritCoin,encodeProgress,SPIRIT_TOKEN_VALUE}=require(process.argv[2]+'/currency.js');
 const spawn=new Game();assert.equal(spawn.enemies.length,7);
 assert.deepEqual(enemySpawns[6],[-2,-36]);
 assert(spawn.enemies.slice(0,6).every(e=>e.kind===undefined));
 assert.equal(spawn.enemies[6].kind,'sentry');
 const place=(g,x,z,y=height(x,z))=>{g.x=x;g.z=z;g.y=y;g.vy=0;g.air=y>height(x,z)+.1;};
 for(const dt of [.05,1/30,1/60,1/120]){
   const wait=(g,condition,limit=5)=>{
     for(let i=0;i<Math.ceil(limit/dt)&&!condition();i++)g.update(dt);
     assert(condition(),'condition reached at '+(1/dt)+'fps');
   };
   const make=(offset=6)=>{
     const g=new Game(),e=g.enemies[6];g.enemies=[e];place(g,e.x,e.z+offset);return {g,e};
   };
   const {g,e}=make();
   wait(g,()=>e.windup>0);
   assert(e.z>e.homeZ+1.5&&e.z<e.homeZ+3.4,'slow real approach');
   assert.equal(e.windup,SENTRY_WINDUP);
   const armedAt=g.time,origin=[e.x,e.z];
   for(let i=0;i<Math.floor(.65/dt);i++){
     g.update(dt);assert.equal(g.hp,5);assert(!e.pulseAt);assert.deepEqual([e.x,e.z],origin);
   }
   wait(g,()=>e.pulseAt!==undefined);
   assert.equal(g.hp,4);assert(g.time-armedAt>=SENTRY_WINDUP-1e-8&&g.time-armedAt<=SENTRY_WINDUP+dt+1e-8);
   assert.deepEqual([e.pulseX,e.pulseZ],origin);
   place(g,e.homeX,e.homeZ+12);wait(g,()=>Math.hypot(e.x-e.homeX,e.z-e.homeZ)<.16,7);
   assert.equal(g.hp,4);assert(Math.hypot(e.x-e.homeX,e.z-e.homeZ)<=5.7);
   // Normal dodge by walking outside the telegraphed ring.
   const walk=make(3.2);wait(walk.g,()=>walk.e.windup>0);walk.g.yaw=0;walk.g.stickY=1;
   wait(walk.g,()=>walk.e.pulseAt!==undefined);
   assert.equal(walk.g.hp,5);assert(Math.hypot(walk.g.x-walk.e.pulseX,walk.g.z-walk.e.pulseZ)>SENTRY_PULSE_RADIUS);
   // Roll is displacement, not invulnerability: leave the radius in time.
   const roll=make(3.2);wait(roll.g,()=>roll.e.windup>0);roll.g.face=0;assert(roll.g.roll());
   wait(roll.g,()=>roll.e.pulseAt!==undefined);assert.equal(roll.g.hp,5);
   assert(Math.hypot(roll.g.x-roll.e.pulseX,roll.g.z-roll.e.pulseZ)>SENTRY_PULSE_RADIUS);
   // Perfect dash against the sentry at its own longer threat radius.
   const evade=make(3.2);wait(evade.g,()=>evade.e.windup>0&&evade.e.windup<=.22);
   evade.g.face=Math.PI;evade.g.dash();
   assert(evade.g.fxEvents.some(f=>f.kind==='perfectdodge'));
   evade.g.attack();
   wait(evade.g,()=>evade.g.fxEvents.some(f=>f.kind==='counterstrike'));
   assert.equal(evade.g.hp,5);assert.equal(evade.e.hp,1);
   // Leap over the ring, without a false grounded strike.
   const air=make(.45);wait(air.g,()=>air.e.windup>0&&air.e.windup<.48);
   air.g.jump();wait(air.g,()=>air.e.pulseAt!==undefined);
   assert(air.g.y-height(air.e.x,air.e.z)>=1.6);assert.equal(air.g.hp,5);
   // Existing terrain obstacle between origin and target blocks release.
   // Commit first, then enter cover. A fixture recreates this arrangement
   // against a real island obstacle outside the new authored arena.
   const block=make(3.2);
   const [cx,cz,r]=obstacles.find(([x,z,r])=>Math.abs(x)<20&&Math.abs(z)<20&&r<1.5);
   block.e.x=cx-r-.7;block.e.z=cz;block.e.homeX=block.e.x;block.e.homeZ=cz;
   place(block.g,cx+r+.7,cz);block.e.windup=.12;
   assert(Math.hypot(block.g.x-block.e.x,block.g.z-block.e.z)<SENTRY_PULSE_RADIUS);
   wait(block.g,()=>block.e.pulseAt!==undefined);
   assert.equal(block.g.hp,5);
   // The existing ruin wall is solid cover too, even against a committed ring.
   const wall=make(3.2),wx=(windRuin.minX+windRuin.maxX)/2;
   wall.e.x=wx;wall.e.z=windRuin.minZ-.7;wall.e.homeX=wx;wall.e.homeZ=wall.e.z;
   place(wall.g,wx,windRuin.maxZ+.7);wall.e.windup=.12;
   assert(Math.hypot(wall.g.x-wall.e.x,wall.g.z-wall.e.z)<SENTRY_PULSE_RADIUS);
   assert(Math.abs(wall.g.y-height(wall.e.x,wall.e.z))<1.6);
   wait(wall.g,()=>wall.e.pulseAt!==undefined);assert.equal(wall.g.hp,5);
   // Real attacks defeat it, grant charge and unique reward; no repeat.
   const defeat=make(2.5);
   defeat.g.face=Math.PI;defeat.g.skill();
   wait(defeat.g,()=>defeat.e.hp<3);
   wait(defeat.g,()=>defeat.g.skillLeft<=0);
   defeat.e.stun=0;defeat.g.attack();
   wait(defeat.g,()=>defeat.e.hp===0);
   const drop=defeat.g.currency.spirits[6];assert(drop&&!drop.taken);assert.equal(defeat.g.defeated,1);assert(defeat.g.charge>=2);
   place(defeat.g,drop.x,drop.z);defeat.g.update(dt);
   assert.equal(defeat.g.coins,SPIRIT_TOKEN_VALUE);assert(defeat.g.currency.spirits[6].taken);
   assert.strictEqual(dropSpiritCoin(defeat.g.currency,6,...enemySpawns[6]),defeat.g.currency);
 }
 const old=freshCurrency();old.spirits[0]={x:enemySpawns[0][0],z:enemySpawns[0][1],taken:true};
 const legacy={v:9,keeper:'offered',currency:{...old,spirits:old.spirits.slice(0,6)}};
 const migrated=decodeProgress(JSON.stringify(legacy));assert.equal(migrated.currency.spirits.length,7);assert.equal(migrated.currency.spirits[6],null);assert.deepEqual(migrated.currency.spirits.slice(0,6),legacy.currency.spirits);
 const restored=decodeProgress(encodeProgress(migrated));assert.deepEqual(restored.currency,migrated.currency);
}
console.log('PASS: authored wind sentry approach, exact telegraph/pulse, walking/roll escape, perfect evade/counter, jump, tree and wall cover, leash, real defeat/one-time currency, legacy v9 at 20/30/60/120fps');
{
 const {chargedArcBeat,chargedArcProfile,heavyReleaseBeat}=require(process.argv[2]+'/effects.js');
 assert(chargedArcBeat(.03,0).fade>0&&chargedArcBeat(.03,1).fade===0);
 assert(chargedArcBeat(.16,0).front>chargedArcBeat(.16,1).front);
 assert.equal(chargedArcBeat(1.05,0).fade,0);assert.equal(chargedArcBeat(1.05,1).fade,0);
 assert(heavyReleaseBeat(.29).front>7.7);
 for(let k=0;k<2;k++)for(let i=0;i<=100;i++)for(let j=0;j<=50;j++){
  const p=chargedArcProfile(i/100,j/50,k);
  assert(Object.values(p).every(Number.isFinite)&&p.width>=0&&p.width<=1.19&&p.bevel>=.018&&p.bevel<=.046);
  if(i===0||i===100)assert(p.width<1e-8);
 }
}
console.log('PASS: independently travelling charged twin arc bevels, staggered visual release, finite tapered tips, unchanged main hit clock');
{
 const {sentryBody,sentryTelegraph,sentryPulse,sentryTelegraphBeat,sentryPulseBeat}=require(process.argv[2]+'/sentry-visual.js');
 const {sentryArena,height}=require(process.argv[2]+'/island.js'),{Mesh}=require(process.argv[2]+'/mesh.js');
 const radius=3.6,duration=.82,m=new Mesh(),a=sentryBody().finish();
 assert(a.length>0&&a.length<180000&&a.every(Number.isFinite));
 for(const left of [.82,.61,.41,.13,.01]){
  m.clear();sentryTelegraph(m,sentryArena.x,sentryArena.z,left,duration,radius);
  const d=m.finish();assert(d.length>0&&d.length<140000&&d.every(Number.isFinite));
  let reach=0;
  for(let i=0;i<d.length;i+=7){assert(d[i+6]>=0&&d[i+6]<=1);reach=Math.max(reach,Math.hypot(d[i]-sentryArena.x,d[i+2]-sentryArena.z));assert(Math.abs(d[i+1]-height(d[i],d[i+2]))<.20);}
  assert(Math.abs(reach-radius-.08)<.001,'actual outer radius fixed throughout warning');
 }
 for(let i=0;i<=48;i++){
  const age=i/100;m.clear();sentryPulse(m,sentryArena.x,sentryArena.z,age,radius);const d=m.finish();assert(d.every(Number.isFinite)&&d.length<140000);
  if(i>=46)assert.equal(d.length,0);
  else if(i===14)assert(d.length>100);
  for(let j=0;j<d.length;j+=7)assert(d[j+6]>=0&&d[j+6]<=1);
 }
 assert(sentryTelegraphBeat(.12,duration).front>sentryTelegraphBeat(.63,duration).front);
 assert.equal(sentryPulseBeat(.15,radius).r,radius);
}
console.log('PASS: distinct sentry mesh, terrain-following exact radius warning, fixed release pulse and expiry');
// FORMATION: independently validated preference, guarded edit, ordinary quick swap.
{
 const {defaultFormation,validateFormation,decodeFormation}=require(process.argv[2]+'/party.js');
 assert.deepEqual(decodeFormation(null),defaultFormation());
 for(const corrupt of ['broken','{}','{"members":[],"active":1}','{"members":[0,0],"active":0}','{"members":[1,2],"active":1}'])assert.deepEqual(decodeFormation(corrupt),defaultFormation());
 assert.deepEqual(validateFormation({members:[1],active:0}),{members:[1],active:1});
 assert.deepEqual(decodeFormation('{"members":[1,0],"active":1}'),{members:[1,0],active:1});
 for(const dt of [.05,1/30,1/60,1/120]){
  const g=safe(),resources=()=>[g.hp,g.stamina,g.charge,g.skillCooldown,g.heavyCooldown,g.coins,g.collected,g.currency];
  g.hp=3;g.stamina=44;g.charge=2;g.skillCooldown=1;g.heavyCooldown=1.2;
  const before=resources();assert.deepEqual(g.formationParty,defaultFormation());
  // Edit only in settings/pause. Ordinary switching does not need pause
  // or safe state, and never resets shared resources.
  assert(!g.togglePartyMember(0));assert(g.switchHero());assert.equal(g.hero,1);
  assert.deepEqual(resources(),before);
  g.paused=true;assert.equal(g.partyBlocked,null);assert(!g.switchHero());
  assert(g.togglePartyMember(1));assert.deepEqual(g.formationParty,{members:[0],active:0});
  assert(!g.togglePartyMember(0));assert(!g.selectPartyLead(1));assert.equal(g.nextHero,undefined);
  g.paused=false;assert(!g.switchHero());g.paused=true;
  assert(g.togglePartyMember(1));assert(g.selectPartyLead(1));assert.deepEqual(g.formationParty,{members:[0,1],active:1});
  assert.deepEqual(resources(),before);
  g.paused=false;g.restoreParty(decodeFormation(JSON.stringify(g.formationParty)));assert.equal(g.hero,1);
  assert.deepEqual(resources(),before);
  // Real combat state and an actual nearby living spirit block changes.
  const fight=new Game();fight.enemies=[fight.enemies[0]];fight.x=fight.enemies[0].x;fight.z=fight.enemies[0].z+3;fight.y=height(fight.x,fight.z);
  fight.update(dt);assert.equal(fight.partyBlocked,'combat');
  const fightBefore=fight.hero;assert(fight.switchHero());assert.notEqual(fight.hero,fightBefore);
  fight.paused=true;assert(!fight.togglePartyMember(1));assert(!fight.selectPartyLead(fightBefore));fight.paused=false;
  fight.ultimateLeft=1;assert(!fight.switchHero());fight.ultimateLeft=0;
  fight.enemies=[];fight.attack();assert.equal(fight.partyBlocked,'combat');
  fight.paused=true;assert(!fight.togglePartyMember(1));
  // A full movement action, including paused/cancelled rolls, is unsafe.
  const movement=safe();movement.jump();movement.update(dt);assert.equal(movement.partyBlocked,'movement');
  movement.paused=true;assert(!movement.togglePartyMember(1));movement.paused=false;
  const roll=safe();assert(roll.roll());roll.partyPauseBlock=roll.partyBlocked;roll.clear();roll.paused=true;
  assert.equal(roll.partyBlocked,'movement');assert(!roll.togglePartyMember(1));
 }
}
console.log('PASS: validated two/solo party preference, pause-only guarded edits, lead selection, live combat swaps, unsafe state locks, shared resources unchanged at 20/30/60/120fps');
{
 const {prismAirPressureBeat}=require(process.argv[2]+'/combat-light.js');
 assert.equal(prismAirPressureBeat(.285).strength,0);
 assert(prismAirPressureBeat(.43).strength>.041);
 assert(prismAirPressureBeat(.62).radius>prismAirPressureBeat(.39).radius+2);
 assert.equal(prismAirPressureBeat(.84).strength,0);
 let radius=0;for(let i=0;i<120;i++){const p=prismAirPressureBeat(i/100);assert(Object.values(p).every(Number.isFinite)&&p.radius>=radius&&p.radius<=6.8+1e-8&&p.strength>=0&&p.strength<=.043&&p.height>=1.32&&p.height<=1.68+1e-8);radius=p.radius;}
}
console.log('PASS: prism spherical air pressure grows from committed contact, capped strength and full expiry');
{
 const {wayfarerShelter:c,wayfarerPosts,wayfarerBenches,wayfarerObstacles,obstacles}=require(process.argv[2]+'/island.js'),{wayfarerShelterMesh,wayfarerShelterFloor}=require(process.argv[2]+'/scenery.js');
 assert.equal(wayfarerPosts.length,4);assert.equal(wayfarerBenches.length,2);assert.equal(wayfarerObstacles.length,10);assert(wayfarerObstacles.every(o=>obstacles.includes(o)));
 const mesh=wayfarerShelterMesh().finish(),floor=wayfarerShelterFloor().finish();assert(mesh.length>10000&&mesh.length<45000&&mesh.every(Number.isFinite));assert(floor.length>1000&&floor.every(Number.isFinite));
 for(let k=0;k<floor.length;k+=7)assert(floor[k+1]-height(floor[k],floor[k+2])>.06&&floor[k+1]-height(floor[k],floor[k+2])<.09);
 for(const hero of [0,1])for(const dt of [.05,1/30,1/60,1/120]){
  const g=new Game();g.hero=hero;
  for(const [x,z] of [[-3,29.5],[c.x,32.35],[c.x,c.z],[c.x,37.5],[c.x,32.35],[-3,29.5],[0,20]]){
   g.yaw=0;g.run=true;let reached=false;
   for(let i=0;i<Math.ceil(15/dt);i++){
    const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.23&&!g.air){reached=true;break;}
    g.stickX=dx/d;g.stickY=dz/d;g.update(dt);
   }
   g.stickX=g.stickY=0;g.run=false;assert(reached,JSON.stringify([hero,dt,x,z,g.x,g.z]));assert.equal(g.hp,5);
  }
 }
}
console.log('PASS: wayfarer shelter finite grounded paving, collidable supports and access/return at 4 frame rates on both heroes');
// OPTIONAL SPIRIT TRIAL: actual traversal from the initial spawn and real
// attacks. Temporary challenge enemies cannot mint ordinary spirit coins.
{
 const {COMBAT_TRIAL,COMBAT_TRIAL_WAVES,insideCombatTrial}=require(process.argv[2]+'/combat-trial.js');
 const {enemySpawns,obstacles,platforms}=require(process.argv[2]+'/island.js');
 const {decodeProgress,encodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const {explorationMarkers,defaultMapFilters}=require(process.argv[2]+'/exploration-map.js');
 const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
 for(const wave of COMBAT_TRIAL_WAVES)for(const [x,z] of wave){
  assert(insideCombatTrial(x,z));assert(height(x,z)>.75);assert(obstacles.every(([a,b,r])=>Math.hypot(x-a,z-b)>r+.65));assert(platforms.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+.65));
 }
 const legacy=decodeProgress(JSON.stringify({v:9,keeper:'offered',currency:freshCurrency(),observation:{stage:'offered',mask:0}}));
 assert.equal(legacy.combatTrial,undefined);assert.equal(new Game().combatTrialCompleted,false);
 assert.equal(decodeProgress(JSON.stringify({v:9,keeper:'offered',currency:freshCurrency(),combatTrial:'true'})).combatTrial,false);
 const marker=g=>explorationMarkers({...g,combatTrialActive:g.combatTrialActive,...enemyMarkerSnapshot(g.enemies)},defaultMapFilters()).find(m=>m.id==='combat-trial-start');
 for(const dt of [.05,1/30,1/60,1/120]){
  const wait=(g,condition,limit=15)=>{for(let i=0;i<Math.ceil(limit/dt)&&!condition();i++)g.update(dt);assert(condition(),'condition reached at '+1/dt+' fps')};
  const move=(g,x,z)=>{
   wait(g,()=>{
    const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<=.4)return true;
    g.stickX=dx/d;g.stickY=dz/d;g.run=d>1;return false;
   });g.stickX=g.stickY=0;g.run=false;
  };
  const walkRoute=g=>{for(const [x,z] of [[0,0],[0,-14],[7,-14],[7,-21],[12,-21],[12,-30.8]])move(g,x,z);wait(g,()=>g.canStartCombatTrial,3)};
  const placeStart=g=>{g.x=COMBAT_TRIAL.startX;g.z=COMBAT_TRIAL.startZ;g.y=height(g.x,g.z);g.air=false;g.vy=0;};
  for(const hero of [0,1]){
   const g=new Game();g.hero=hero;
   assert(!g.startCombatTrial());assert.equal(marker(g).state,'open');
   walkRoute(g);assert.equal(g.hp,5);const initialCount=g.enemies.length,ledger=g.currency.spirits.slice(),coins=g.coins,defeated=g.defeated;
   assert(g.startCombatTrial());assert(!g.startCombatTrial());assert.equal(g.combatTrialStage,1);assert.equal(g.combatTrialRemaining,1);assert.equal(g.enemies.length,initialCount+1);assert.equal(marker(g).state,'ready');
   assert.equal(g.partyBlocked,'combat');assert(!g.canTravel);
   let stage2=false,gap=false;
   for(let i=0;i<Math.ceil(25/dt)&&g.combatTrialActive;i++){
    stage2||=g.combatTrialStage===2;gap||=g.combatTrialIntermission;
    if(!g.combatTrialIntermission&&g.combatTrialRemaining>0){
     if(g.combatTrialStage===2&&g.charge===3&&g.ultimateLeft<=0&&g.attackLeft<=0&&g.skillLeft<=0)g.ultimate();
     else if(g.ultimateLeft<=0&&g.skillLeft<=0&&i%Math.max(1,Math.floor(.22/dt))===0)g.attack();
    }
    g.update(dt);
   }
   assert(stage2&&gap);assert.equal(g.combatTrialStatus,'won');assert(g.combatTrialCompleted&&g.combatTrialRewardedNow);assert.equal(marker(g).state,'done');
   assert.equal(g.coins,coins+COMBAT_TRIAL.reward);assert.deepEqual(g.currency.spirits,ledger);assert.equal(g.defeated,defeated);assert.equal(g.enemies.length,initialCount);
   const p={keeper:g.keeperQuest,currency:g.currency,observation:{stage:g.observationQuest,mask:g.observationMask},combatTrial:g.combatTrialCompleted};
   const restored=new Game();restored.restoreProgress(decodeProgress(encodeProgress(p)));
   assert(restored.combatTrialCompleted);assert.equal(restored.coins,coins+COMBAT_TRIAL.reward);assert.equal(restored.combatTrialStatus,'idle');assert.equal(restored.enemies.length,enemySpawns.length);
   // Replay after reload with the reward already collected. Real hits still
   // advance both waves, without producing a second coin reward.
   placeStart(restored);assert(restored.startCombatTrial());let retryStage2=false;
   for(let i=0;i<Math.ceil(25/dt)&&restored.combatTrialActive;i++){
    retryStage2||=restored.combatTrialStage===2;
    if(!restored.combatTrialIntermission&&restored.combatTrialRemaining>0){
     if(restored.combatTrialStage===2&&restored.charge===3&&restored.ultimateLeft<=0&&restored.attackLeft<=0)restored.ultimate();
     else if(restored.ultimateLeft<=0&&i%Math.max(1,Math.floor(.22/dt))===0)restored.attack();
    }
    restored.update(dt);
   }
   assert(retryStage2);assert.equal(restored.combatTrialStatus,'won');assert(!restored.combatTrialRewardedNow);
   assert.equal(restored.coins,coins+COMBAT_TRIAL.reward);assert.equal(restored.defeated,0);
  }
  const cancel=new Game();placeStart(cancel);const originals=cancel.enemies.slice();assert(cancel.startCombatTrial());assert(cancel.cancelCombatTrial());assert.deepEqual(cancel.enemies,originals);assert.equal(cancel.coins,0);assert(!cancel.combatTrialCompleted);assert.equal(cancel.combatTrialFailure,'cancel');assert(cancel.startCombatTrial());
  cancel.stickY=1;cancel.run=true;
  wait(cancel,()=>!cancel.combatTrialActive,3);assert.equal(cancel.combatTrialFailure,'left');assert.equal(cancel.enemies.length,enemySpawns.length);assert.equal(cancel.coins,0);
  const death=new Game();placeStart(death);assert(death.startCombatTrial());death.hp=1;wait(death,()=>!death.combatTrialActive,6);assert.equal(death.combatTrialFailure,'death');assert.equal(death.hp,5);assert.equal(death.enemies.length,enemySpawns.length);assert.equal(death.coins,0);
  const blocked=new Game();placeStart(blocked);blocked.enemies[0].x=blocked.x;blocked.enemies[0].z=blocked.z+3;assert(!blocked.startCombatTrial());
  // The actual long-range ultimate would normally reach this northern
  // sentry; trial aiming/impact must leave the ordinary encounter intact.
  const isolation=new Game();placeStart(isolation);assert(isolation.startCombatTrial());
  const sentry=isolation.enemies[6],dx=sentry.x-isolation.x,dz=sentry.z-isolation.z,d=Math.hypot(dx,dz);
  assert(d<19);isolation.charge=3;isolation.stickX=dx/d;isolation.stickY=dz/d;isolation.ultimate();isolation.stickX=isolation.stickY=0;
  wait(isolation,()=>isolation.ultimateHit);assert.equal(sentry.hp,3);assert.equal(isolation.defeated,0);assert(isolation.currency.spirits.every(p=>p===null));
  // Even an ordinary foe that has wandered to the ring while the
  // challenge is running cannot target/damage its participant.
  const intruder=new Game();placeStart(intruder);assert(intruder.startCombatTrial());
  const normal=intruder.enemies[0],guard=intruder.enemies[6];
  for(const enemy of [normal,guard]){enemy.x=intruder.x;enemy.z=intruder.z;enemy.windup=.001;}
  intruder.update(dt);assert.equal(intruder.hp,5);assert.equal(normal.hp,3);assert.equal(guard.hp,3);
  assert(intruder.cancelCombatTrial());assert.equal(intruder.enemies.length,enemySpawns.length);assert.equal(intruder.charge,0);assert.equal(intruder.coins,0);
  const reset=new Game();placeStart(reset);assert(reset.startCombatTrial());reset.restoreProgress(legacy);assert.equal(reset.combatTrialStatus,'idle');assert.equal(reset.enemies.length,enemySpawns.length);assert(!reset.combatTrialCompleted);
 }
}
console.log('PASS: live route from spawn for both heroes at 20/30/60/120fps, authored 1→2 spirit combat waves with real attacks/ultimate, map marker, v9 migration and once-only reward, replay, cancel, exit, death/reset, no normal spirit reward/count pollution');

{
 const {riftAirWakeBeat,drawRiftAirWake,riftBeat}=require(process.argv[2]+'/rift.js'),{Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(riftAirWakeBeat(.07,16,6).power,0);assert(riftAirWakeBeat(.29,7.9,2).power>.8);
 for(let k=0;k<8;k++)for(let i=0;i<125;i++){const t=i/100,d=4.1+Math.floor(k/2)*3.8+(k%2?.9:0),b=riftAirWakeBeat(t,d,k);assert(Object.values(b).every(Number.isFinite)&&b.power>=0&&b.power<=1&&b.spread<=8.1+1e-8&&b.lift<=4.25+1e-8);if(riftBeat(t).front<d)assert.equal(b.power,0);}
 for(const angle of [0,.9,Math.PI,4.7])for(const eY of [0,7])for(const age of [0,.15,.25,.35,.55,.72,1.05]){const m=new Mesh(),e={id:5,x:0,z:13,y:height(0,13)+eY,angle};drawRiftAirWake(m,e,age);const f=m.finish();assert(f.every(Number.isFinite)&&f.length<40000);if(age===0||age===1.05)assert.equal(f.length,0);if(age===.35)assert(f.length>100);}
}
console.log('PASS: independent elevated rift wake sheets wait for travelling front, curl outward and expire with finite bounded geometry');

{
const {Game}=require(process.argv[2]+'/play.js');
const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js');
const {coinPositions}=require(process.argv[2]+'/currency.js');
const assert=require('node:assert/strict');
for(const p of [...A.crystalPositions,...coinPositions])assert.equal(A.cottageRidgeLift(p.x,p.z),0);
for(const [x,z,r] of A.obstacles)assert(Math.hypot(x-A.combatTrialSite.x,z-A.combatTrialSite.z)-r>A.combatTrialSite.r);
for(let x=5.5;x<=18.5;x+=.5)for(let z=-39.5;z<=-26.5;z+=.5)assert.equal(A.cottageRidgeLift(x,z),0);
for(const f of [S.cottageMesh,S.combatTrialFloor]){const v=f(32.6,-25.8,0).finish();assert(v.length>0&&v.every(Number.isFinite));}
for(const hz of [20,30,60,120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;
 function steer(x,z){
   g.run=true;
   for(let i=0;i<20*hz;i++){let dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.3&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}
   throw Error('blocked '+[x,z,g.x,g.z,g.hp,g.air]);
 }
 const road=[[5,18],[8,12],[8,0],[8,-8],[9,-13],[11,-13],[13,-13],[15,-13],[16.5,-11],[20,-11],[24,-14],...A.cottageTrail];
 for(const p of road)steer(...p);assert.equal(g.hp,5);
 assert(g.y>A.height(24,-15.6)+1.4);
 for(const p of road.slice().reverse())steer(...p);steer(0,20);assert.equal(g.hp,5);
}
console.log('PASS: new actual cottage ridge approach and return with both heroes at four frame rates, old collectible heights and trial site unchanged, finite cottage and trial mesh');

}
{
 const {WindGeometry}=require(process.argv[2]+'/effects.js');
 for(const hero of [0,1])for(const kind of ['seal','charged']){
  const g=new Game();g.hero=hero;g.enemies=[];if(kind==='seal')g.skill();else g.heavyAttack();
  const geo=new WindGeometry(true);let peak=0;
  for(let i=0;i<130;i++){g.update(1/60);const a=geo.build(g.time,g.fxEvents),b=geo.solidData();assert(a.every(Number.isFinite)&&b.every(Number.isFinite));peak=Math.max(peak,(a.length+b.length)/7);}
  assert(peak>5000&&peak<(kind==='seal'?45000:18000),JSON.stringify({kind,hero,peak}));
 }
}
console.log('PASS: bounded active Seal/charged dynamic mesh peak for both heroes, finite all actual game samples');
// OPT-IN DIAGNOSTICS: measure actual timestamp intervals and assign them
// to the rendered PREVIOUS action, keep local stats across pauses, and
// separate mixed effects rather than guessing which caused a slow frame.
{
 const {FrameMeter,frameActivity,FRAME_ACTIVITIES}=require(process.argv[2]+'/performance.js');
 const m=new FrameMeter();
 m.frame(0,'exploration');m.frame(16.7,'charge');m.frame(66.7,'seal');m.frame(126.7,'ultimate');m.frame(136.7,'normal');m.frame(156.7,'mixed');m.frame(196.7,'exploration');
 const s=m.activityStats();
 assert.deepEqual(s.exploration,{rate:60,p95:17,slow:0,count:1});
 assert.deepEqual(s.charge,{rate:20,p95:50,slow:0,count:1});
 assert.deepEqual(s.seal,{rate:17,p95:60,slow:1,count:1});
 assert.deepEqual(s.ultimate,{rate:100,p95:10,slow:0,count:1});
 assert.deepEqual(s.normal,{rate:50,p95:20,slow:0,count:1});
 assert.deepEqual(s.mixed,{rate:25,p95:40,slow:0,count:1});
 m.pause();m.frame(100000,'seal');assert.deepEqual(m.activityStats(),s);
 m.frame(100032,'seal');assert.equal(m.activityStats().seal.count,2);assert.equal(m.activityStats().seal.slow,1);
 m.frame(NaN,'seal');m.frame(200000,'seal');assert.equal(m.activityStats().seal.count,2);
 m.frame(199999,'seal');m.frame(200019,'seal');assert.equal(m.activityStats().seal.count,3);
 m.reset();assert.deepEqual(m.activityStats(),{});
 // Real active stall counts in mean and slow count, even above histogram
 // ceiling. A session histogram does not store unbounded raw frames.
 m.frame(0,'charge');m.frame(2500,'charge')
 assert.deepEqual(m.activityStats().charge,{rate:0,p95:1000,slow:1,count:1});
 m.reset();
 for(let i=0;i<100001;i++)m.frame(i*16.667,'exploration');
 assert.deepEqual(m.activityStats().exploration,{rate:60,p95:17,slow:0,count:100000});
 m.reset();m.frame(0);m.frame(1000);assert.deepEqual(m.activityStats(),{},'global-only meter still works without per-action labels');
 // Ordinary real game input timelines, including lingering visual tail.
 for(const dt of [.05,1/30,1/60,1/120]){
  for(const [command,label] of [['attack','normal'],['heavyAttack','charge'],['skill','seal'],['ultimate','ultimate']]){
   const g=safe();g.charge=3;assert.equal(frameActivity(g),'exploration');g[command]();
   let active=false,late=false;
   for(let i=0;i<Math.ceil(12/dt);i++){
    const a=frameActivity(g);assert(FRAME_ACTIVITIES.includes(a));active||=a===label;
    if(label==='normal'&&g.attackLeft===0||label==='charge'&&g.heavyLeft===0||label==='seal'&&g.skillLeft===0||label==='ultimate'&&g.ultimateLeft===0)late||=a===label;
    g.update(dt);
   }
   assert(active,'observed real action '+label);assert(late,'effect tail included '+label);assert.equal(frameActivity(g),'exploration');
  }
 }
 const g=safe();
 const e={id:1,kind:'heavy',time:0,x:0,y:0,z:0,angle:0,combo:0};
 g.fxEvents=[e,{...e,kind:'skill'}];g.time=.2;assert.equal(frameActivity(g),'mixed');
 g.fxEvents=[{...e,kind:'shadow'},{...e,time:1},{...e,kind:'skill',time:-20}];assert.equal(frameActivity(g),'exploration');
 g.fxEvents=[];g.heavyLeft=.5;g.counterMode=true;assert.equal(frameActivity(g),'normal');
 g.skillLeft=.6;assert.equal(frameActivity(g),'mixed');g.ultimateLeft=.5;assert.equal(frameActivity(g),'ultimate');
}
console.log('PASS: opt-in previous-frame activity attribution, 6 local buckets, pause/invalid clock gaps, true active stalls, bounded session statistics, and live action/tail classification at 20/30/60/120fps');

{
const dir=process.argv[2];
const {partitionStaticTriangles,clipFrustum,staticBounds,staticVisible,visibleStaticRanges}=require(dir+'/static-visibility.js');
const {terrain,meadow,village}=require(dir+'/scenery.js');
// Final clip matrices sampled from actual v176 WebGL cameras: idle side/rear, hub, village, ridge, glide, Seal and both ultimate phases.
const mat=[{"matrix":[0.8458414673805237,0,0,0,0,1.8155128955841064,-0.12767736613750458,-0.12765076756477356,0,-0.2336631566286087,-0.9920258522033691,-0.9918192028999329,0,-4.7884202003479,25.606996536254883,25.751646041870117]},{"matrix":[0.000673566188197583,0.23366308212280273,0.9920254945755005,0.9918188452720642,0,1.8155128955841064,-0.12767736613750458,-0.12765076756477356,0.8458412289619446,-0.00018607221136335284,-0.000789976678788662,-0.0007898121257312596,-16.916824340820312,-9.457962036132812,5.782278060913086,5.931057929992676]},{"matrix":[-0.8458403944969177,0.00037214430631138384,0.0015799527755007148,0.00157962366938591,0,1.8155128955841064,-0.12767736613750458,-0.12765076756477356,0.0013471317943185568,0.23366285860538483,0.9920245409011841,0.9918178915977478,-0.02694263681769371,-14.134940147399902,-14.074013710021973,-13.921096801757812]},{"matrix":[0.779071569442749,0.18325357139110565,0.3764083981513977,0.3763299882411957,0,1.7689650058746338,-0.2571341395378113,-0.2570805549621582,0.3293861746788025,-0.43343546986579895,-0.8902896046638489,-0.8901041150093079,-6.587723731994629,-0.5503864288330078,24.2469425201416,24.391876220703125]},{"matrix":[-0.12573492527008057,0.23465730249881744,0.9807497262954712,0.9805454015731812,0,1.8150418996810913,-0.12966115772724152,-0.12963414192199707,0.8364439606666565,0.035273876041173935,0.14742708206176758,0.14739637076854706,-5.652705192565918,-2.331366777420044,29.75560760498047,29.89939308166504]},{"matrix":[0.8416157960891724,0.023689841851592064,0.09901164472103119,0.0989910140633583,0,1.8150418996810913,-0.12966115772724152,-0.12963414192199707,0.08444324135780334,-0.2361082136631012,-0.9868137836456299,-0.9866082072257996,-22.827768325805664,-15.817230224609375,-15.458230018615723,-15.305025100708008]},{"matrix":[0.8458414673805237,0,0,0,0,1.7502336502075195,-0.29291561245918274,-0.29285457730293274,0,-0.5360667109489441,-0.9563562273979187,-0.9561569690704346,0,-14.887341499328613,29.52861976623535,29.672452926635742]},{"matrix":[0.8142912983894348,0.033071283251047134,0.2713314890861511,0.27127495408058167,-0.00013093982124701142,1.8272079229354858,-0.06589479744434357,-0.06588106602430344,0.23005124926567078,-0.11601939797401428,-0.9604446291923523,-0.9602445363998413,-4.380166053771973,-25.77735137939453,27.567909240722656,27.71215057373047]},{"matrix":[0.688677191734314,-0.2532792389392853,-0.5157157182693481,-0.5156082510948181,0.01706676371395588,1.7140346765518188,-0.23623126745224,-0.2361820489168167,-0.43601930141448975,-0.3329545855522156,-0.8238014578819275,-0.8236298561096191,7.324901580810547,-3.1738481521606445,24.126657485961914,24.271615982055664]},{"matrix":[-0.42576825618743896,-0.1257520616054535,-0.8777021169662476,-0.8775192499160767,-0.08665724098682404,1.929718255996704,-0.021176757290959358,-0.02117234468460083,-0.7837092876434326,-0.14505739510059357,0.4791736304759979,0.47907379269599915,17.09955406188965,-15.012825965881348,5.463550090789795,5.612396240234375]}];
const a=terrain().finish(),p=partitionStaticTriangles(a);
const u32=x=>new Uint32Array(x.buffer,x.byteOffset,x.length);
const keys=x=>{const d=u32(x),r=[];for(let i=0;i<d.length;i+=21)r.push(d.slice(i,i+21).join(','));return r.sort()};
assert.equal(p.data.length,a.length);assert.deepEqual(keys(p.data),keys(a),'every triangle and attribute bit-identical');
assert(p.ranges.every(r=>!(r.first%3)&&!(r.count%3)&&r.bounds.count===r.count));assert.equal(p.ranges.reduce((n,r)=>n+r.count,0),a.length/7);
let boundsForAll=[...p.ranges.map(r=>({data:p.data.subarray(r.first*7,(r.first+r.count)*7),bounds:r.bounds})),...meadow().map(t=>({data:t.mesh.finish(),bounds:staticBounds(t.mesh.finish())})),...village().crowns.map(t=>({data:t.mesh.finish(),bounds:staticBounds(t.mesh.finish())}))];
const {archipelago}=require(dir+'/landscape.js');
const spans=[],horizon=archipelago(spans).finish();
assert.deepEqual(horizon,archipelago().finish(),'horizon original triangle order unchanged');
assert.equal(spans.reduce((n,r)=>n+r.count,0),horizon.length/7);
let cursor=0;
const hr=spans.map(r=>{assert.equal(r.first,cursor);cursor+=r.count;const data=horizon.subarray(r.first*7,(r.first+r.count)*7),bounds=staticBounds(data);boundsForAll.push({data,bounds});return {...r,bounds};});
let culled=0,samples=0;
for(const camera of mat){
 const m=camera.matrix,planes=clipFrustum(m);
 for(const {data,bounds} of boundsForAll)for(const rift of [0,1]){
  const visible=staticVisible(bounds,planes,rift);if(visible)continue;culled++;
  const pad=.05+1.63*bounds.maxWind+.90*rift;
  // Independently verify all corners of every vertex displacement envelope
  // lie outside a common homogeneous clip plane, not merely centers.
  assert(planes.some(plane=>{
   let [x,y,z,w]=plane;
   for(let i=0;i<data.length;i+=7){
    const support=x*data[i]+y*data[i+1]+z*data[i+2]+w+pad*(Math.abs(x)+Math.abs(y)+Math.abs(z));
    if(support>=0)return false;samples++;
   }return true;
  }));
 }
 const r=visibleStaticRanges(p.ranges,planes,1);
 assert(r.every(v=>v.first%3===0&&v.count%3===0));
 const expected=p.ranges.filter(r=>staticVisible(r.bounds,planes,1)).reduce((n,r)=>n+r.count,0);
 assert.equal(r.reduce((n,v)=>n+v.count,0),expected);
 const hs=visibleStaticRanges(hr,planes,0,3);
 assert(hs.length<=3);
 for(const x of hr.filter(r=>staticVisible(r.bounds,planes)))assert(hs.some(y=>x.first>=y.first&&x.first+x.count<=y.first+y.count),'draw budget must retain every potentially visible span');
}
assert(staticVisible(staticBounds(Float32Array.from([0,0,0,1,1,1,0])),clipFrustum(new Float32Array(16).fill(NaN))));
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
assert(!staticVisible(staticBounds(Float32Array.from([2,0,0,1,1,1,0])),clipFrustum(identity)));
const perspective=[1,0,0,0,0,1,0,0,0,0,-1.002002,-1,0,0,-.2002002,0];
const pc=clipFrustum(perspective);
assert(staticVisible(staticBounds(Float32Array.from([0,0,-2,1,1,1,0])),pc),'in front of perspective camera');
assert(!staticVisible(staticBounds(Float32Array.from([0,0,2,1,1,1,0])),pc),'fully behind perspective camera');
assert(staticVisible(staticBounds(Float32Array.from([0,0,-.035,1,1,1,0,0,0,-.16,1,1,1,0])),pc),'crosses perspective near plane; must not disappear');

assert(staticVisible(staticBounds(Float32Array.from([1.8,0,0,1,1,1,.5])),clipFrustum(identity)),'wind-shifted candidate must be preserved');
assert(staticVisible(staticBounds(Float32Array.from([1.8,0,0,1,1,1,0])),clipFrustum(identity),1),'rift-shifted candidate must be preserved');
console.log('PASS bitwise-identical triangle multiset, merged exact ranges, conservative real matrices + vertex envelope checks', {chunks:p.ranges.length,culled,samples});

}
{
 const {openingEdgeProfile}=require(process.argv[2]+'/duel.js');
 const start=openingEdgeProfile(0),crest=openingEdgeProfile(.10),end=openingEdgeProfile(.437);
 assert(crest.inner<start.inner&&crest.edgeScale>start.edgeScale&&crest.halo<start.halo);
 assert.deepEqual(end,start);
 for(let i=0;i<60;i++){
  const p=openingEdgeProfile(i/100);
  assert(p.inner>=.19&&p.inner<=.28&&p.shoulder>=.37&&p.shoulder<=.54&&p.edgeScale>=1&&p.edgeScale<=1.31&&p.halo>=3.3&&p.halo<=3.8);
 }
}
console.log('PASS: narrow opening silver edge, original translucent silhouette and continuous pressure envelope');

{
const dir=process.argv[2];const A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),{Game}=require(dir+'/play.js'),{coinPositions}=require(dir+'/currency.js'),assert=require('node:assert/strict');
const c=A.coastTerraceLookout;

assert(A.coastTerraceLift(c.x,c.z)>4);
for(const p of [...A.crystalPositions,...coinPositions,...A.observationPosts,A.coastWindow,A.hubPlaza,A.mainShrine]){
 assert.equal(A.coastTerraceLift(p.x,p.z),0,'previous mark unchanged');
 for(const [x,z,r] of A.coastTerraceObstacles)assert(Math.hypot(x-p.x,z-p.z)>r+1);
}
for(const p of A.coastRavineTrail)assert.equal(A.coastTerraceLift(...p),0);
for(const [x,z] of A.coastTerraceTrail)for(const [X,Z,r] of A.obstacles)assert(Math.hypot(x-X,z-Z)>r+.32);
for(const [x,z,r] of A.coastTerraceObstacles){
 const g=new Game();g.enemies=[];g.x=x+r+.85;g.z=z;g.y=A.height(g.x,g.z);
 for(let i=0;i<20;i++)g.move(-Math.PI/2,4.2,.05);
 assert(Math.hypot(g.x-x,g.z-z)>r+.319,'visible rock has physical collision');
}
const m=S.coastTerraceScenery().finish();assert(m.length>0&&m.length<20000&&m.every(Number.isFinite));
let min=Infinity,max=0;
for(let i=1;i<A.coastTerraceTrail.length;i++){
 const a=A.coastTerraceTrail[i-1],b=A.coastTerraceTrail[i];
 for(let j=0;j<=16;j++){let t=j/16,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);min=Math.min(min,A.height(x,z));max=Math.max(max,A.height(x,z));assert(A.height(x,z)>.75&&A.radius(x,z)<48);}
}

for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 function steer(x,z){
   g.run=sprint;
   for(let i=0;i<30*hz;i++){let dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.3&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}
   throw Error('blocked '+[x,z,g.x,g.z,g.hp,g.air]);
 }
 const road=[[-2.6,25.6],[-4,30.5],[-6.12,29.5],[-8.5,32.6],[-11.8,34.2],[-16,34.2],[-20,32.4],[-25,29],...A.coastTerraceTrail];
 for(const p of road)steer(...p);assert.equal(g.hp,5);
 assert(g.y>A.height(-26.65,29.3)+2.5);
 for(const p of A.coastTerraceTrail.slice().reverse())steer(...p);
 for(const p of [[-25,29],[-20,32.4],[-16,34.2],[-11.8,34.2],[-8.5,32.6],[-6.12,29.5],[-4,30.5],[-2.6,25.6],[0,20]])steer(...p);
 assert.equal(g.hp,5);

}

console.log('PASS: actual two-level west terrace access and return, both heroes four rates walk and sprint, unchanged old route/collectibles, finite low-cost decor and genuine rock collision');

}
// LEIA FOLLOW-UP: a genuinely optional northern patrol, two persistent
// encounter goals in either order, explicit return and separate reward.
{
 const {NORTH_WATCH,NORTH_SENTRY,NORTH_TRIAL,NORTH_ALL,northObjectiveMask,validateNorthQuest}=require(process.argv[2]+'/northern-watch.js');
 const {LEIA}=require(process.argv[2]+'/observation.js');
 const {sentryArena,observationPosts,enemySpawns,height}=require(process.argv[2]+'/island.js');
 const {COMBAT_TRIAL}=require(process.argv[2]+'/combat-trial.js');
 const {encodeProgress,decodeProgress,freshCurrency,dropSpiritCoin}=require(process.argv[2]+'/currency.js');
 const {journalEntries,trackedSide}=require(process.argv[2]+'/journal.js');
 const {explorationMarkers,defaultMapFilters}=require(process.argv[2]+'/exploration-map.js');
 const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
 const sid=enemySpawns.findIndex(([x,z])=>x===sentryArena.x&&z===sentryArena.z);
 const saved=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask,trial:g.trialCompleted,observation:{stage:g.observationQuest,mask:g.observationMask},combatTrial:g.combatTrialCompleted,northQuest:g.northQuest});
 const marker=(g,id)=>explorationMarkers({...g,northQuest:g.northQuest,northMask:g.northMask,combatTrialActive:g.combatTrialActive,...enemyMarkerSnapshot(g.enemies)},defaultMapFilters()).find(m=>m.id===id);
 const journal=g=>journalEntries({...g,mainCount:g.mainCount,northMask:g.northMask}).find(e=>e.id==='north-watch');
 const spawnRoute=[[0,0],[0,-14]];
 const sentinelRoute=[...spawnRoute,[0,-25],[-2,-30.8]];
 const challengeRoute=[...spawnRoute,[7,-14],[7,-21],[12,-21],[COMBAT_TRIAL.startX,COMBAT_TRIAL.startZ]];
 const returnRoute=[[0,-14],[0,20],[-2.6,25.6],[LEIA.x,LEIA.z]];
 const guardToHub=[[0,-25],...returnRoute];
 const trialToHub=[[12,-21],[7,-21],[7,-14],...returnRoute];
 for(const dt of [.05,1/30,1/60,1/120]){
  const wait=(g,condition,limit=15)=>{for(let i=0;i<Math.ceil(limit/dt)&&!condition();i++)g.update(dt);assert(condition(),'condition reached at '+1/dt+' fps')};
  const delay=(g,t)=>{for(let i=0;i<Math.ceil(t/dt);i++)g.update(dt);};
  const move=(g,x,z,run=true)=>{
   wait(g,()=>{
    const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<=.27)return true;
    g.stickX=dx/d;g.stickY=dz/d;g.run=run&&d>1;return false;
   },30);g.stickX=g.stickY=0;g.run=false;
  };
  const walk=(g,points,run=true)=>{for(const [x,z] of points)move(g,x,z,run);};
  const settle=g=>delay(g,.5);
  const observation=(g,hero)=>{
   walk(g,[[-2.6,25.6],[LEIA.x,LEIA.z]],hero===1);settle(g);
   assert(g.canTalkObservation&&!g.canTalkNorth&&!g.northAvailable&&!journal(g));
   assert(g.talkObservation());walk(g,[[-6.12,29.5],[-8.5,32.6],[-12.5,33.3],[-15,29]],hero===1);settle(g);
   if(hero===1){move(g,observationPosts[1].x,observationPosts[1].z,true);settle(g);}
   const first=hero===1?1:0;assert(g.observeWindPost());assert.equal(g.observationMask,1<<first);
   const p=observationPosts[1-first];move(g,p.x,p.z,hero===1);settle(g);assert(g.observeWindPost());
   if(hero===0)walk(g,[[-20,32.4],[-16,34.2]],false);
   walk(g,[[-11.8,34.2],[-8.5,32.6],[-6.12,29.5],[LEIA.x,LEIA.z]],hero===1);settle(g);
   assert(g.talkObservation()&&g.northAvailable&&!g.talkObservation());
  };
  const guard=g=>{
   walk(g,sentinelRoute);settle(g);
   const e=g.enemies[sid];assert(e.hp===3&&e.kind==='sentry');
   const startDefeated=g.defeated;
   g.skill();wait(g,()=>e.hp<3,4);wait(g,()=>g.skillLeft<=0,3);
   g.face=Math.atan2(e.x-g.x,e.z-g.z);
   for(let i=0;i<Math.ceil(8/dt)&&e.hp>0;i++){if(i%Math.max(1,Math.floor(.22/dt))===0)g.attack();g.update(dt);}
   assert.equal(e.hp,0);assert.equal(g.defeated,startDefeated+1);assert(g.currency.spirits[sid]);assert(g.northMask&NORTH_SENTRY);
   wait(g,()=>g.attackLeft<=0&&g.skillLeft<=0,4);
  };
  const challenge=g=>{
   walk(g,challengeRoute);settle(g);wait(g,()=>g.canStartCombatTrial,4);
   const coins=g.coins,oldKills=g.defeated;assert(g.startCombatTrial());
   let sawTwo=false;
   for(let i=0;i<Math.ceil(25/dt)&&g.combatTrialActive;i++){
    sawTwo||=g.combatTrialStage===2;
    if(!g.combatTrialIntermission&&g.combatTrialRemaining>0){
     if(g.combatTrialStage===2&&g.charge===3&&g.ultimateLeft<=0&&g.attackLeft<=0&&g.skillLeft<=0)g.ultimate();
     else if(g.ultimateLeft<=0&&g.skillLeft<=0&&i%Math.max(1,Math.floor(.22/dt))===0)g.attack();
    }
    g.update(dt);
   }
   assert(sawTwo&&g.combatTrialStatus==='won'&&g.combatTrialCompleted);assert.equal(g.coins,coins+COMBAT_TRIAL.reward);
   assert.equal(g.defeated,oldKills);assert(g.northMask&NORTH_TRIAL);
   wait(g,()=>g.ultimateLeft<=0&&g.attackLeft<=0,8);
  };
  for(const hero of [0,1]){
   let g=new Game();g.hero=hero;
   observation(g,hero);
   assert.equal(journal(g).status,'Не принято');assert.equal(marker(g,'observer').state,'ready');assert.equal(marker(g,'spirit-'+sid).state,'open');assert.equal(marker(g,'combat-trial-start').state,'open');
   const before=g.coins;g.paused=true;assert(!g.talkNorth());g.paused=false;
   assert(g.talkNorth());assert.equal(g.northQuest,'seeking');assert.equal(g.northMask,0);assert.equal(g.coins,before);assert(!g.talkNorth());
   assert.equal(marker(g,'spirit-'+sid).state,'ready');assert.equal(marker(g,'combat-trial-start').state,'ready');
   assert(trackedSide('observation','observation',g.northQuest));assert(!trackedSide('observation','observation',g.observationQuest));
   walk(g,[[-2.6,25.6],[0,20]]);
   if(hero===0)guard(g);else challenge(g);
   assert.equal(g.northQuest,'seeking');assert.equal(g.northMask,hero===0?NORTH_SENTRY:NORTH_TRIAL);
   assert.equal(journal(g).status,'В процессе · 1/2');assert(!g.talkNorth());
   const raw=saved(g),coins=g.coins,mask=g.northMask;g=new Game();g.hero=hero;g.restoreProgress(decodeProgress(raw));
   assert.equal(g.northQuest,'seeking');assert.equal(g.northMask,mask);assert.equal(g.coins,coins);
   if(hero===0){assert.equal(marker(g,'spirit-'+sid).state,'open');challenge(g);walk(g,trialToHub);}
   else{assert.equal(marker(g,'combat-trial-start').state,'done');guard(g);walk(g,guardToHub);}
   settle(g);assert(g.northAvailable&&g.canTalkNorth&&g.hp>0);
   assert.equal(g.northQuest,'return');assert.equal(g.northMask,NORTH_ALL);assert.equal(journal(g).status,'Можно сдать · 2/2');
   assert.equal(marker(g,'observer').state,'ready');
   const payout=g.coins;assert(g.talkNorth());assert.equal(g.northQuest,'complete');assert.equal(g.coins,payout+NORTH_WATCH.reward);assert(!g.talkNorth());
   assert(journal(g).done&&!journal(g).hint);assert(!trackedSide('auto','observation',g.northQuest));assert.equal(marker(g,'observer').state,'done');
   const loaded=new Game();loaded.restoreProgress(decodeProgress(saved(g)));assert.equal(loaded.northQuest,'complete');assert.equal(loaded.coins,g.coins);loaded.respawn();assert.equal(loaded.coins,g.coins);assert.equal(loaded.northQuest,'complete');
  }
 }
 // Existing achievements in a v9 save are credited, but accepting and
 // collecting remain two distinct interactions. No migration adds coins.
 const currency=dropSpiritCoin(freshCurrency(),sid,...enemySpawns[sid]);
 assert.equal(northObjectiveMask(currency,true),NORTH_ALL);
 const prior=decodeProgress(encodeProgress({keeper:'offered',currency,observation:{stage:'complete',mask:3},combatTrial:true}));
 assert.equal(prior.northQuest,undefined);
 const legacy=new Game();legacy.restoreProgress(prior);const total=legacy.coins;
 legacy.x=LEIA.x;legacy.z=LEIA.z;legacy.y=height(LEIA.x,LEIA.z);
 assert(legacy.talkNorth());assert.equal(legacy.northQuest,'return');assert.equal(legacy.coins,total);assert(legacy.talkNorth());assert.equal(legacy.coins,total+NORTH_WATCH.reward);assert(!legacy.talkNorth());
 assert.equal(validateNorthQuest('complete',false,NORTH_ALL),'offered');assert.equal(validateNorthQuest('complete',true,NORTH_SENTRY),'seeking');
 const corrupt=decodeProgress(JSON.stringify({v:9,keeper:'offered',currency:freshCurrency(),observation:{stage:'complete',mask:3},combatTrial:false,northQuest:'complete'}));
 const invalid=new Game();invalid.restoreProgress(corrupt);assert.equal(invalid.northQuest,'seeking');assert.equal(invalid.coins,LEIA.reward);
}
console.log('PASS: live Leia observations then northern watch from spawn, both orders/heroes and four frame rates, actual sentry/combat trial, partial/reward reload, explicit one-time +12, old achievements credited, invalid save guards, journal/map tracking');
{
const dir=process.argv[2];const A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),{Game}=require(dir+'/play.js'),{coinPositions}=require(dir+'/currency.js'),assert=require('node:assert/strict');
const L=A.northArchLookout;
for(const p of [...A.crystalPositions,...coinPositions,...A.observationPosts,A.coastTerraceLookout,A.coastWindow,A.hubPlaza,A.mainShrine,A.skyIslet,A.millLift,A.ridgeLanding,A.travelIslet,A.oceanIslet]){
 for(const [x,z,r] of A.northArchObstacles)assert(Math.hypot(x-p.x,z-p.z)>r+1);
}
for(const [x,z] of A.northArchTrail)for(const [X,Z,r] of A.obstacles)assert(Math.hypot(x-X,z-Z)>r+.32);
for(const [x,z,r] of A.northArchObstacles){
 const g=new Game();g.enemies=[];g.x=x+r+.85;g.z=z;g.y=A.height(g.x,g.z);
 for(let i=0;i<20;i++)g.move(-Math.PI/2,4.2,.05);
 assert(Math.hypot(g.x-x,g.z-z)>r+.319,'visible masonry has physical collision');
}
const m=S.northArchScenery().finish();assert(m.length>0&&m.length<50000&&m.every(Number.isFinite));
let min=Infinity,max=0;
for(let i=1;i<A.northArchTrail.length;i++){
 const a=A.northArchTrail[i-1],b=A.northArchTrail[i];
 for(let j=0;j<=16;j++){let t=j/16,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);min=Math.min(min,A.height(x,z));max=Math.max(max,A.height(x,z));assert(A.height(x,z)>.75&&A.radius(x,z)<48);for(const [X,Z,r] of A.obstacles)assert(Math.hypot(x-X,z-Z)>r+.32);}
}

for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 function steer(x,z){
   g.run=sprint;
   for(let i=0;i<30*hz;i++){let dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.3&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}
   throw Error('blocked '+[x,z,g.x,g.z,g.hp,g.air]);
 }
 const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-13,-22],[-17,-22],[-19,-20],[-21,-18],...A.northArchTrail];
 for(const p of road)steer(...p);assert.equal(g.hp,5);
 assert(Math.hypot(g.x-L.x,g.z-L.z)<.35);
 for(const p of road.slice().reverse())steer(...p);steer(0,20);
 assert.equal(g.hp,5);

}

console.log('PASS: actual north-west wind-road arch and coastal approach/return, both heroes four rates walk and sprint, unchanged previous marks, genuine masonry post collision and finite decor');
}
// OPTIONAL WESTERN WIND CACHE: a repeatable environmental updraft and
// one hidden aerial reward, collected only by using the glider.
{
 const {WIND_CACHE_START:S,WIND_CACHE_LIFT:L,WIND_CACHE_RING:R,WIND_CACHE_SECONDS,WIND_CACHE_REWARD,windCacheStartNearby,windCacheRingOccupied,validateWindCache,windCacheMarkerMesh,windCacheRingMesh}=require(process.argv[2]+'/wind-cache.js');
 const {coastTerraceTrail,coastTerraceLookout,obstacles,platforms,height,radius}=require(process.argv[2]+'/island.js');
 const {encodeProgress,decodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const {explorationMarkers,defaultMapFilters}=require(process.argv[2]+'/exploration-map.js');
 const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
 const marker=(g,id)=>explorationMarkers({...g,windCacheActive:g.windCacheActive,...enemyMarkerSnapshot(g.enemies)},defaultMapFilters()).find(m=>m.id===id);
 assert.deepEqual([S.x,S.z],[coastTerraceLookout.x,coastTerraceLookout.z]);
 assert(height(S.x,S.z)>.75&&radius(S.x,S.z)<48&&radius(R.x,R.z)<48);
 assert(R.y-height(R.x,R.z)>5,'ordinary ground jump cannot reach the ring');
 assert(obstacles.every(([a,b,r])=>Math.hypot(S.x-a,S.z-b)>r+L.r+.2));
 assert(platforms.every(p=>Math.hypot(R.x-p.x,R.z-p.z)>p.r+R.r));
 for(const m of [windCacheMarkerMesh(),windCacheRingMesh()])assert(m.finish().length>0&&m.finish().length<15000&&m.finish().every(Number.isFinite));
 const old=decodeProgress(encodeProgress({keeper:'offered',currency:freshCurrency(),observation:{stage:'offered',mask:0},combatTrial:false}));
 assert.equal(old.windCache,undefined);assert.equal(validateWindCache('bad'),'hidden');
 const makeSave=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask,trial:g.trialCompleted,observation:{stage:g.observationQuest,mask:g.observationMask},combatTrial:g.combatTrialCompleted,northQuest:g.northQuest,windCache:g.windCacheProgress});
 const route=[[-2.6,25.6],[-4,30.5],[-6.12,29.5],[-8.5,32.6],[-11.8,34.2],[-16,34.2],[-20,32.4],[-25,29],...coastTerraceTrail];
 for(const dt of [.05,1/30,1/60,1/120]){
  const wait=(g,condition,limit=15)=>{for(let i=0;i<Math.ceil(limit/dt)&&!condition();i++)g.update(dt);assert(condition(),'condition reached at '+1/dt+' fps')};
  const delay=(g,t)=>{for(let i=0;i<Math.ceil(t/dt);i++)g.update(dt);};
  const move=(g,x,z,sprint=true)=>{wait(g,()=>{
    const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<=.27)return true;
    g.stickX=dx/d;g.stickY=dz/d;g.run=sprint&&d>1;return false;
  },30);g.stickX=g.stickY=0;g.run=false;};
  const placeStart=g=>{g.x=S.x;g.z=S.z;g.y=height(g.x,g.z);g.air=false;g.vy=0;};
  const fly=g=>{
    wait(g,()=>g.y>=L.top-.08,3);assert(g.air&&g.inCurrent||g.y>=L.top);
    const previous=g.stamina;g.jumpHeld=true;
    wait(g,()=>{
      if(g.windCacheProgress==='complete'&&g.windCacheRewardedNow)return true;
      const dx=R.x-g.x,dz=R.z-g.z,d=Math.hypot(dx,dz);if(d>.27){g.stickX=dx/d;g.stickY=dz/d;}else g.stickX=g.stickY=0;
      return false;
    },5);
    assert(g.air&&g.gliding&&g.stamina<previous&&windCacheRingOccupied(g.x,g.y,g.z));
    g.jumpHeld=false;g.stickX=g.stickY=0;
  };
  for(const hero of [0,1]){
    const g=new Game();g.hero=hero;
    assert.equal(g.windCacheProgress,'hidden');assert(!g.startWindCache()&&!marker(g,'wind-cache-start')&&!marker(g,'wind-cache-target'));
    for(const [x,z] of route)move(g,x,z,hero===1);delay(g,.5);
    assert(g.hp===5&&g.windCacheNear&&g.canStartWindCache&&g.windCacheProgress==='hidden','reachable lookout; no automatic reveal');
    const before=g.coins;
    g.paused=true;assert(!g.startWindCache());g.paused=false;
    assert(g.startWindCache());assert(!g.startWindCache());assert(g.windCacheActive&&g.windCacheProgress==='discovered');
    assert.equal(g.windCacheRemaining,WIND_CACHE_SECONDS);assert.equal(marker(g,'wind-cache-start').state,'ready');assert(marker(g,'wind-cache-target'));
    g.paused=true;const rest=g.windCacheRemaining;delay(g,.5);assert.equal(g.windCacheRemaining,rest);g.paused=false;
    // Loading after discovery preserves exploration state, not the live
    // wind or any coins that have not actually been reached.
    const loaded=new Game();loaded.restoreProgress(decodeProgress(makeSave(g)));
    assert.equal(loaded.windCacheProgress,'discovered');assert(!loaded.windCacheActive&&!marker(loaded,'wind-cache-target'));assert.equal(marker(loaded,'wind-cache-start').state,'open');assert.equal(loaded.coins,before);
    fly(g);assert.equal(g.windCacheProgress,'complete');assert.equal(g.coins,before+WIND_CACHE_REWARD);assert.equal(marker(g,'wind-cache-start').state,'done');assert(!marker(g,'wind-cache-target'));
    const restored=new Game();restored.restoreProgress(decodeProgress(makeSave(g)));assert.equal(restored.windCacheProgress,'complete');assert.equal(restored.coins,before+WIND_CACHE_REWARD);assert(!restored.windCacheActive&&!restored.windCacheRewardedNow);
    // Air pocket remains useful after the secret is collected but never
    // pays a second reward, even with repeated glide traversal.
    placeStart(restored);assert(restored.startWindCache());wait(restored,()=>restored.y>=L.top-.08,3);
    restored.jumpHeld=true;for(let i=0;i<Math.ceil(3/dt);i++){
      const dx=R.x-restored.x,dz=R.z-restored.z,d=Math.hypot(dx,dz);if(d>.27){restored.stickX=dx/d;restored.stickY=dz/d;}else restored.stickX=restored.stickY=0;
      restored.update(dt);
    }
    assert.equal(restored.coins,before+WIND_CACHE_REWARD);assert(!restored.windCacheRewardedNow);
    restored.respawn();assert.equal(restored.windCacheProgress,'complete');assert.equal(restored.coins,before+WIND_CACHE_REWARD);assert(!restored.windCacheActive);
  }
  // Standing at or above the target with no active wind never unlocks it.
  const early=new Game();early.x=R.x;early.z=R.z;early.y=R.y-.9;early.air=true;early.jumpHeld=true;early.update(dt);
  assert.equal(early.windCacheProgress,'hidden');assert.equal(early.coins,0);
  // A dash or a fall through the target without deploying the sail is
  // not a successful cache pickup even after the player called the wind.
  const bad=new Game();placeStart(bad);assert(bad.startWindCache());bad.x=R.x;bad.z=R.z;bad.y=R.y-.9;bad.air=true;bad.vy=-1;bad.jumpHeld=false;bad.update(dt);
  assert(windCacheRingOccupied(bad.x,bad.y,bad.z)&&!bad.gliding);assert.equal(bad.windCacheProgress,'discovered');assert.equal(bad.coins,0);
  delay(bad,WIND_CACHE_SECONDS+1);assert(!bad.windCacheActive&&!marker(bad,'wind-cache-target'));assert.equal(bad.coins,0);
  bad.respawn();assert.equal(bad.windCacheProgress,'discovered');assert(!bad.windCacheActive);
  // Local slope-aware base: a valid activation near the edge must lift,
  // rather than wasting the wind interval below an invisible flat floor.
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const edge=new Game();edge.x=S.x+Math.cos(a)*1.25;edge.z=S.z+Math.sin(a)*1.25;edge.y=height(edge.x,edge.z);
    assert(windCacheStartNearby(edge.x,edge.y,edge.z));assert(edge.startWindCache());delay(edge,.25);assert(edge.air&&edge.inCurrent&&edge.vy>0);
  }
 }
}
console.log('PASS: actual walk from spawn to western lookout, explicit temporary wind current, four input rates/both heroes glider-only aerial catch and stamina, one-time +6/reload/replay, slope-aware launch, inactive/non-glide guards, expiry/death/pause, hidden/discovered map markers and finite meshes');
{
 const {plungeStreakBeat,plungeColumn}=require(process.argv[2]+'/dive.js');const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let k=0;k<6;k++) {
  assert.equal(plungeStreakBeat(0,k).power,0);assert.equal(plungeStreakBeat(.49,k).power,0);
  let old=plungeStreakBeat(0,k).head;
  for(let i=1;i<=490;i++){const e=plungeStreakBeat(i/1000,k);assert(Object.values(e).every(Number.isFinite));assert(e.head>=old-1e-8&&e.power>=0&&e.power<=1&&e.length>0&&e.length<e.head+1);old=e.head;}
 }
 for(const angle of [0,1.3,3.8,5.6])for(const elevated of [0,6])for(let i=0;i<86;i++){
  const e={id:881,kind:'plunge',time:0,x:3,z:8,y:require(process.argv[2]+'/island.js').height(3,8)+elevated,angle,combo:1};const m=new Mesh();plungeColumn(m,e,i/100);assert(m.finish().every(Number.isFinite)&&m.finish().length<200000);
 }
 console.log('PASS: independently travelling tapered plunge wakes, monotonic speed, finite grounded/elevated geometry and clean expiry');
}
{
 const {ISLET_VANES,ISLET_VANES_SOLVED,ISLET_VANES_REWARD,validateVanes,vaneHeading,vaneAligned,rotateVane,vaneStandMesh,vaneArrowMesh}=require(process.argv[2]+'/islet-vanes.js');
 const {hubTravelGate:h,isletTravelGate:e,travelCrystal:c,travelIsletDry,obstacles,crystalPositions}=require(process.argv[2]+'/island.js');
 const {MAIN_CRYSTALS}=require(process.argv[2]+'/objective.js');
 const {encodeProgress,decodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const {explorationMarkers,defaultMapFilters}=require(process.argv[2]+'/exploration-map.js');
 const saved=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},collected:g.collected,isletVanes:g.isletVanes});
 const [c0,c1,c3]=MAIN_CRYSTALS.map(i=>crystalPositions[i]);
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const steer=(g,x,z,dt,run=true)=>{g.run=run;for(let i=0;i<Math.ceil(20/dt);i++){
  const d=Math.hypot(x-g.x,z-g.z);if(d<.3&&!g.air)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);
 }g.stickX=g.stickY=0;g.run=false;};
 const gateRoute=[[0,-15],[0,-5],[8,0],[8,12],[5,18],[0,22],[-2.6,25.6],[h.x,h.z]];
 const travelFromSpawn=g=>{for(const [x,z] of [[0,20],[-2.6,25.6],[h.x,h.z]])steer(g,x,z,1/60);assert(g.canTravel&&g.travel());};
 for(const [i,p] of ISLET_VANES.entries()){assert(travelIsletDry(p.x,p.z));assert(Math.hypot(p.x-e.x,p.z-e.z)>e.r+1.58);assert(Math.hypot(p.x-c.x,p.z-c.z)>1.58);assert(!obstacles.some(([x,z,r])=>Math.hypot(x-p.x,z-p.z)<r+.4));assert.equal(vaneHeading(0,i),0);}
 for(const raw of [null,undefined,'13',-1,16,NaN,Infinity,1.1])assert.equal(validateVanes(raw,true),0);
 assert.equal(validateVanes(13,false),0);
 for(const hz of [20,30,60,120])for(const hero of [0,1]){
  const dt=1/hz,g=new Game();g.hero=hero;
  for(const [x,z] of [[0,20],[c0.x,17],[c0.x,c0.z],[6,10],[0,10],[c1.x,c1.z],[0,7],[7,7],[13,8],[c3.x,c3.z],[12,6],[8,0],[0,-5],[0,-15],[0,-18.5]])steer(g,x,z,dt);
  assert(g.mainCount===3&&g.hp===5&&g.finishMain());
  for(const [x,z] of gateRoute)steer(g,x,z,dt);assert(g.canTravel&&g.travel());
  const coins=g.coins, west=ISLET_VANES[0],east=ISLET_VANES[1];
  steer(g,west.x,west.z,dt,false);wait(g,dt,.12);assert(g.isletVaneNear===0&&g.canTurnVane);g.paused=true;assert(!g.turnVane());g.paused=false;
  g.jump();assert(!g.turnVane());wait(g,dt,1.5);assert(g.canTurnVane&&g.turnVane()&&g.isletVanes===1&&g.coins===coins);
  // A partial save is valid and does not create reward.
  const part=safe();part.restoreProgress(decodeProgress(saved(g)));assert(part.isletVanes===1&&part.coins===coins);travelFromSpawn(part);assert(part.travelZone==='islet');
  steer(g,east.x,east.z,dt,false);assert(g.isletVaneNear===1&&g.turnVane()&&g.isletVanes===5&&g.coins===coins);
  assert(g.turnVane()&&g.isletVanes===9&&g.turnVane()&&g.isletVanes===13&&g.coins===coins+ISLET_VANES_REWARD);assert(!g.turnVane());
  steer(g,c.x,c.z,dt,false);wait(g,dt,.4);assert(g.collected&(1<<22));
  steer(g,e.x,e.z,dt,false);wait(g,dt,.4);assert(g.canTravel&&g.travel());assert(g.coins===coins+5);
  const loaded=safe();loaded.restoreProgress(decodeProgress(saved(g)));assert(loaded.isletVanes===ISLET_VANES_SOLVED&&loaded.coins===coins+5&&loaded.collected===g.collected);
  const markers=explorationMarkers({...loaded,face:0,stationActive:loaded.stationActive,enemyMarkers:[]},defaultMapFilters()).filter(m=>m.id.startsWith('islet-vane-'));assert.equal(markers.length,2);assert(markers.every(m=>m.state==='done'));
  travelFromSpawn(loaded);steer(loaded,west.x,west.z,dt,false);assert(!loaded.turnVane()&&loaded.coins===coins+5);
 }
 const locked=safe();locked.restoreProgress(decodeProgress(JSON.stringify({v:9,keeper:'offered',currency:freshCurrency(),main:{complete:false,crystals:0},isletVanes:13})));assert.equal(locked.isletVanes,0);assert.equal(locked.coins,0);assert(!explorationMarkers({...locked,face:0,enemyMarkers:[]},defaultMapFilters()).some(m=>m.id.startsWith('islet-vane-')));
 assert.equal(rotateVane(13,0),13);assert(vaneAligned(13,0)&&vaneAligned(13,1));assert.equal(rotateVane(0,2),0);
 for(const mesh of [vaneStandMesh(),vaneArrowMesh(false),vaneArrowMesh(true)])assert(mesh.finish().every(Number.isFinite));
 console.log('PASS: actual main unlock, portal, both vane inputs, guards, 5 once, partial and solved save/reload, legacy, gates, map at four rates both heroes');
}
{
 const {waypointEligible,waypointLabel,waypointMarkers,waypointGuidance}=require(process.argv[2]+'/waypoint.js');
 const {enemySpawns,hubTravelGate,isletTravelGate,crystalPositions,travelCrystal,mossGrotto}=require(process.argv[2]+'/island.js');
 const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
 const {travelCrystalIndex}=require(process.argv[2]+'/travel.js');
 const view=g=>({x:g.x,z:g.z,yaw:g.yaw,face:g.face,travelZone:g.travelZone,collected:g.collected,mainComplete:g.mainComplete,keeperQuest:g.keeperQuest,mechanicQuest:g.mechanicQuest,stationActive:g.stationActive,puzzleMask:g.puzzleMask,trialActive:g.trialActive,trialNext:g.trialNext,trialCompleted:g.trialCompleted,observationQuest:g.observationQuest,observationMask:g.observationMask,northQuest:g.northQuest,northMask:g.northMask,isletVanes:g.isletVanes,windCacheProgress:g.windCacheProgress,windCacheActive:g.windCacheActive,enemyMarkers:g.enemies.map((e,id)=>({id,x:e.x,z:e.z,kind:e.kind})).filter(e=>g.enemies[e.id].hp>0)});
 const g=new Game(),s=view(g),secret='crystal-'+crystalPositions.indexOf(mossGrotto),travel='crystal-'+travelCrystalIndex;
 assert.equal(waypointGuidance(s,null),null);assert.equal(waypointGuidance(s,secret),null);
 assert.equal(waypointGuidance(s,'wind-cache-start'),null);assert.equal(waypointGuidance(s,'wind-cache-target'),null);
 assert.equal(waypointGuidance(s,travel),null);assert.equal(waypointGuidance(s,'hub-travel'),null);assert.equal(waypointGuidance(s,'shrine'),null);
 assert(waypointGuidance(s,'keeper'),'offered NPC is reachable');
 assert(!waypointGuidance({...s,enemyMarkers:[{id:enemySpawns.length,x:1,z:2}]},'spirit-'+enemySpawns.length),'temporary trial ids not valid targets');
 assert.equal(waypointGuidance({...s,collected:1},'crystal-0'),null);
 const marker=waypointMarkers(s).find(m=>m.id==='crystal-0');
 assert(waypointEligible(marker)&&waypointLabel(marker).includes('кристалл'));
 // Cardinal and camera-relative headings: W follows +sin(yaw),-cos(yaw).
 const north={...s,x:marker.x,z:marker.z+10,yaw:0};
 assert.equal(waypointGuidance(north,marker.id).angle,0);assert.equal(waypointGuidance(north,marker.id).distance,10);
 assert.equal(waypointGuidance({...north,yaw:Math.PI/2},marker.id).angle,-90);
 assert.equal(waypointGuidance({...north,x:marker.x-10,z:marker.z,yaw:Math.PI/2},marker.id).angle,0);
 const unlocked={...s,mainComplete:true,collected:MAIN_MASK};
 let nav=waypointGuidance(unlocked,travel);assert(nav.throughGate);assert.equal(nav.distance,Math.round(Math.hypot(s.x-hubTravelGate.x,s.z-hubTravelGate.z)));
 nav=waypointGuidance({...unlocked,travelZone:'islet',x:0,z:59.7},travel);assert(!nav.throughGate);assert.equal(nav.distance,Math.round(Math.hypot(travelCrystal.x,travelCrystal.z-59.7)));
 nav=waypointGuidance({...unlocked,travelZone:'islet',x:0,z:63},'keeper');assert(nav.throughGate);assert.equal(nav.distance,Math.round(Math.hypot(isletTravelGate.x,isletTravelGate.z-63)));
 assert.equal(waypointGuidance({...unlocked,isletVanes:13},'islet-vane-1'),null);
 assert(waypointGuidance({...s,windCacheProgress:'discovered'},'wind-cache-start'));
 assert(!waypointGuidance({...s,windCacheProgress:'discovered'},'wind-cache-target'));
 assert(waypointGuidance({...s,windCacheProgress:'discovered',windCacheActive:true},'wind-cache-target'));
 assert(!waypointGuidance({...s,windCacheProgress:'complete',windCacheActive:true},'wind-cache-target'));
 assert(waypointGuidance({...s,x:marker.x,z:marker.z},marker.id).near);
 assert.equal(waypointGuidance({...s,yaw:NaN},marker.id),null);
 console.log('PASS: optional waypoint only revealed actionable markers, temporary enemy guard, completion/expiry, cross-zone current gate, camera-relative arrow and distances');
}
{
 const {openingSigil}=require(process.argv[2]+'/effects.js'),{Mesh}=require(process.argv[2]+'/mesh.js');
 for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const age of [0,.10,.12,.19,.25,.32,.39,.45,.51,.52,.7]){
  const m=new Mesh();openingSigil(m,age,[4,5,6],angle);const data=m.finish();assert(data.every(Number.isFinite));
  if(age<=.10||age>=.52)assert.equal(data.length,0);
  else{assert(data.length>0&&data.length/7<=1800);for(let i=0;i<data.length;i+=7)assert(Math.hypot(data[i]-4,data[i+1]-5,data[i+2]-6)<.8);}
 }
 console.log('PASS: spatially nested opening sigil stays in hand, bounded geometry and preserved lifetime across four headings');
}
{
 const {sealGatherPose,WindGeometry}=require(process.argv[2]+'/effects.js');
 const {height}=require(process.argv[2]+'/island.js');
 for(let k=0;k<2;k++){
  assert.equal(sealGatherPose(0,k).power,0);assert.equal(sealGatherPose(.65,k).power,0);
  assert(sealGatherPose(.22,k).radius>sealGatherPose(.54,k).radius);
  assert(sealGatherPose(.22,k).power>.75);
  for(let i=0;i<1260;i++){
   const b=sealGatherPose(i/1000,k);
   assert(Object.values(b).every(Number.isFinite)&&b.radius>0&&b.power>=0&&b.power<=1&&b.sweep>=.25&&b.sweep<=1);
  }
 }
 for(const angle of [0,1.57,3.14,4.71])for(const extra of [0,6]){
  const e={id:182,kind:'skill',x:3,z:8,y:height(3,8)+extra,angle,time:2,combo:0};
  const fx=new WindGeometry();
  for(let i=0;i<128;i++){
   const data=fx.build(e.time+i/100,[e]);assert(data.every(Number.isFinite));
   assert(data.length<120000,'bounded pre-impact budget');
   if(i>=125)assert.equal(data.length,0);
  }
 }
 console.log('PASS: target-locked spherical seal gathers before contact, vanishes on time; finite bounded geometry on ground and elevated platforms');
}
{
 const {LEDGE_JUMP_GRACE}=require(process.argv[2]+'/play.js');
 const {GLIDE_SPEED,GLIDE_DRAIN}=require(process.argv[2]+'/glider.js');
 const steer=(g,x,z,dt,run=false)=>{g.run=run;for(let i=0;i<Math.ceil(12/dt);i++){const d=Math.hypot(x-g.x,z-g.z);if(d<.17&&!g.air)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);}g.stickX=g.stickY=0;g.run=false;};
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 function climb(heroid,dt){
  const g=new Game();g.hero=heroid;steer(g,3,18.4,dt);
  for(const p of platforms.slice(0,2)){
   g.jump();g.stickY=-1;g.run=true;
   for(let i=0;i<Math.ceil(3/dt);i++){
    if(g.z<p.z+.17){g.stickY=0;g.run=false;}
    g.update(dt);if(!g.air&&Math.abs(g.y-p.y)<.06&&Math.abs(g.z-p.z)<p.r)break;
   }
   assert(!g.air&&Math.abs(g.y-p.y)<.06&&g.hp===5,'actual reachable platform from live spawn');
  }
  g.stickX=g.stickY=0;g.run=false;return g;
 }
 function walkOff(g,dt){
  const start=g.x;g.stickX=1;g.stickY=0;
  for(let i=0;i<Math.ceil(2/dt)&&!g.air;i++)g.update(dt);
  g.stickX=0;assert(g.air&&g.ledgeJumpReady&&g.x>start+1.5,'ordinary walk off raised platform');
  return g;
 }
 assert.equal(LEDGE_JUMP_GRACE,.13);
 for(const hz of [20,30,60,120])for(const hero of [0,1]){
  const dt=1/hz,g=walkOff(climb(hero,dt),dt);
  const oldY=g.y,oldJump=g.jumpAt;wait(g,dt,.05);
  assert(g.air&&g.ledgeJumpReady&&g.vy<0);
  g.jump();assert(g.air&&!g.ledgeJumpReady&&g.vy===8.8&&g.jumpAt>oldJump);const at=g.jumpAt;g.jump();assert.equal(g.jumpAt,at);
  g.update(dt);assert(g.y>oldY,'actual grace jump rises above original lip');
  // Descending ordinary jump provides explicit glider affordance, without
  // automatically deploying or spending the shared stamina.
  for(let i=0;i<Math.ceil(1/dt)&&!g.gliderReady;i++)g.update(dt);
  assert(g.gliderReady&&!g.gliding&&g.stamina===100);
  g.jumpHeld=true;g.update(dt);assert(g.gliding&&!g.gliderReady&&Math.abs(g.stamina-(100-GLIDE_DRAIN*dt))<1e-6);
  g.stickX=1;const oldX=g.x;g.update(dt);assert(Math.abs(g.x-oldX-GLIDE_SPEED*dt)<.01,'held glide speed');
  const st=g.stamina,x=g.x;g.jumpHeld=false;g.update(dt);assert(!g.gliding&&g.gliderReady&&g.stamina===st&&Math.abs(g.x-x-5.25*dt)<.02,'release has no stale glider speed');
  g.switchHero();assert.equal(g.stamina,st);
  g.jumpHeld=true;g.update(dt);assert(g.gliding&&g.stamina<st);
  // Expired grace cannot become an aerial second jump. Unheld glide hint
  // is present only while actually falling high enough.
  const e=walkOff(climb(hero,dt),dt);wait(e,dt,.18);assert(e.air&&!e.ledgeJumpReady);
  const t=e.jumpAt,vy=e.vy;e.jump();assert(e.jumpAt===t&&e.vy===vy);
  const paused=walkOff(climb(hero,dt),dt);paused.clear();paused.paused=true;assert(!paused.ledgeJumpReady);paused.paused=false;assert(!paused.ledgeJumpReady);
  const action=walkOff(climb(hero,dt),dt);action.dash();assert(!action.ledgeJumpReady&&action.dashUsed);
  action.jump();assert(!action.ledgeJumpReady&&action.vy<8.8);
  const attacked=walkOff(climb(hero,dt),dt);attacked.attack();assert(!attacked.ledgeJumpReady&&!!(attacked.plungeActive||attacked.attackLeft>0));const attackedAt=attacked.jumpAt;attacked.jump();assert(attacked.jumpAt===attackedAt);
  const dashed=climb(hero,dt);dashed.stickX=1;dashed.dash();for(let i=0;i<Math.ceil(.30/dt)&&!dashed.air;i++)dashed.update(dt);assert(dashed.air&&!dashed.ledgeJumpReady);
  const a=climb(hero,dt);a.jump();assert(!a.ledgeJumpReady);const first=a.jumpAt;a.jump();assert.equal(a.jumpAt,first);
  const w=walkOff(climb(hero,dt),dt);w.respawn();assert(!w.air&&!w.ledgeJumpReady&&w.stamina===100);
 }
 console.log('PASS: real raised ledge from spawn, single short late jump, expiration, held/released/redeployed glider, shared stamina and no air/dash/pause/reset chain at 20/30/60/120 both heroes');
}
{
 const {CAMERA_CENTER_SECONDS,DEFAULT_CAMERA_PITCH,cameraCenterAllowed,beginCameraCenter,advanceCameraCenter,dragCamera}=require(process.argv[2]+'/camera-input.js');
 const close=(a,b)=>Math.abs(a-b)<1e-8,angular=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 assert.equal(CAMERA_CENTER_SECONDS,.32);
 assert(cameraCenterAllowed(false,null,0));
 for(const case_ of [[true,null,0],[false,'combat',0],[false,'movement',0],[false,null,.12],[false,null,.081],[false,null,-1],[false,null,1],[false,null,NaN]])assert(!cameraCenterAllowed(...case_));
 assert.equal(beginCameraCenter(0,DEFAULT_CAMERA_PITCH,Math.PI),null);
 assert.equal(beginCameraCenter(NaN,0,1),null);
 for(const hz of [20,30,60,120])for(const hero of [0,1])for(const [yaw,pitch,face] of [[6.22,.7,Math.PI],[.1,-.12,0],[.5,1.02,-1.7],[-8.3,.33,1.22]]){
  const g=new Game();g.hero=hero;g.yaw=yaw;g.pitch=pitch;g.face=face;
  assert(cameraCenterAllowed(g.paused,g.partyBlocked,g.direction().len));
  let c=beginCameraCenter(g.yaw,g.pitch,g.face);assert(c&&Math.abs(c.toYaw-c.fromYaw)<=Math.PI);
  const x=g.x,z=g.z,hp=g.hp,st=g.stamina,charge=g.charge,target=c.toYaw,start=c.fromYaw;
  let previous=yaw,elapsed=0;
  while(c){
   const f=advanceCameraCenter(c,1/hz);c=f.next;g.yaw=f.yaw;g.pitch=f.pitch;elapsed+=1/hz;
   assert(Math.abs(f.yaw-target)<=Math.abs(previous-target)+1e-8,'monotonic shortest arc');
   assert(Math.abs(f.yaw-start)<=Math.PI+1e-8);
   previous=f.yaw;g.update(1/hz);
  }
  assert(close(g.pitch,DEFAULT_CAMERA_PITCH)&&close(angular(g.yaw,Math.PI-face),0));
  assert(elapsed>=CAMERA_CENTER_SECONDS-1e-8&&elapsed<CAMERA_CENTER_SECONDS+1/hz+1e-8);
  assert(g.x===x&&g.z===z&&g.face===face&&g.hp===hp&&g.stamina===st&&g.charge===charge);
  g.stickY=-1;assert(close(angular(g.direction().angle,face),0),'W points exactly along existing facing after centering');assert(!cameraCenterAllowed(g.paused,g.partyBlocked,g.direction().len));
  g.stickY=0;g.attack();assert(!cameraCenterAllowed(g.paused,g.partyBlocked,g.direction().len));
 }
 const c=beginCameraCenter(.7,.5,Math.PI),first=advanceCameraCenter(c,.08);
 assert(first.next&&first.yaw!==c.fromYaw);
 const manual=dragCamera(first.yaw,first.pitch,35,-40,true);assert(manual.yaw!==first.yaw&&manual.pitch!==first.pitch);
 assert.equal(advanceCameraCenter(c,NaN).yaw,c.fromYaw);
 console.log('PASS: explicit camera centering shortest yaw, exact default pitch, no automatic move/stats change, action/air/pause/movement guards and W alignment both heroes at four rates');
}

{
 const {drawStorm,SKY_PULL,INK_BEGIN}=require(process.argv[2]+'/storm.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 // The branch rays are confined to the existing halo shot and reduce its
 // prior peak of 13,518 vertices; test both sides and elevated anchors.
 for(const side of [-1,1])for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:981,kind:'ultimate',time:0,x:3,y:height(3,8)+elevation,z:8,angle,combo:4};
  for(let i=0;i<148;i+=2){
   const t=i/100,m=new Mesh();drawStorm(m,e,t,side);const data=m.finish();
   assert(data.length%21===0&&data.every(Number.isFinite)&&data.length/7<=13302);
   if(t<.095)assert.equal(data.length,0);
   for(let j=6;j<data.length;j+=7)assert(data[j]>=0&&data[j]<=1.01);
  }
  for(const time of [INK_BEGIN+.12,SKY_PULL+2]){const m=new Mesh();drawStorm(m,e,time,side);assert.equal(m.finish().length,0);}
 }
 console.log('PASS: sky halo branching pressure rays finite, bounded opacity and lower mesh peak, original hard-cut expiry at both elevated headings');
}
{
 const {explorationOverview,visibleExplorationMarkers,markerZone}=require(process.argv[2]+'/exploration-overview.js');
 const {explorationMarkers,defaultMapFilters}=require(process.argv[2]+'/exploration-map.js');
 const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
 const {travelCrystalIndex}=require(process.argv[2]+'/travel.js');
 const {mossGrotto,crystalPositions}=require(process.argv[2]+'/island.js');
 const {encodeProgress,decodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const view=g=>({x:g.x,z:g.z,yaw:g.yaw,face:g.face,travelZone:g.travelZone,collected:g.collected,mainComplete:g.mainComplete,keeperQuest:g.keeperQuest,mechanicQuest:g.mechanicQuest,stationActive:g.stationActive,puzzleMask:g.puzzleMask,trialActive:g.trialActive,trialNext:g.trialNext,trialCompleted:g.trialCompleted,combatTrialActive:g.combatTrialActive,combatTrialCompleted:g.combatTrialCompleted,observationQuest:g.observationQuest,observationMask:g.observationMask,northQuest:g.northQuest,northMask:g.northMask,isletVanes:g.isletVanes,windCacheProgress:g.windCacheProgress,windCacheActive:g.windCacheActive,enemyMarkers:g.enemies.map((e,id)=>({id,x:e.x,z:e.z,kind:e.kind})).filter(e=>g.enemies[e.id].hp>0)});
 for(const hero of [0,1]){
  const g=new Game();g.hero=hero;
  const s=view(g),initial=explorationOverview(s,'mainland');
  assert.deepEqual(initial.crystals,{done:0,known:20});assert.deepEqual(initial.quests,{done:0,known:4});
  assert.deepEqual(initial.activities,{done:0,known:3});assert.equal(initial.livingSpirits,7);
  assert.equal(explorationOverview(s,'islet'),null);
  const old=explorationMarkers(s,defaultMapFilters());
  assert(!old.some(m=>m.id==='wind-cache-start'||m.id==='crystal-'+crystalPositions.indexOf(mossGrotto)||m.id==='islet-vane-0'));
  assert.equal(visibleExplorationMarkers(old,false),old);assert.equal(visibleExplorationMarkers(old,true).length,old.length);
  const discovered={...s,windCacheProgress:'discovered',windCacheActive:true,trialActive:true,trialNext:0};
  assert.deepEqual(explorationOverview(discovered,'mainland').activities,{done:0,known:4},'revealed cache counted once, not aerial target or next checkpoint');
  const solved={...s,mainComplete:true,collected:MAIN_MASK|1<<travelCrystalIndex|1<<crystalPositions.indexOf(mossGrotto),keeperQuest:'complete',observationQuest:'complete',observationMask:3,northQuest:'offered',puzzleMask:3,trialCompleted:true,combatTrialCompleted:true,combatTrialActive:true,windCacheProgress:'complete',windCacheActive:true,isletVanes:13};
  const main=explorationOverview(solved,'mainland'),south=explorationOverview(solved,'islet');
  assert.deepEqual(main.crystals,{done:4,known:22},'grotto counted only after found and puzzle reward after unlock');
  assert.deepEqual(main.quests,{done:3,known:5},'old observation stays completed while newly known northern task appears');
  assert.deepEqual(main.activities,{done:4,known:4},'both mechanisms and replayed trial each count once');
  assert.deepEqual(south.crystals,{done:1,known:1});assert.deepEqual(south.quests,{done:0,known:0});assert.deepEqual(south.activities,{done:1,known:1});assert.equal(south.livingSpirits,0);
  const full=explorationMarkers(solved,defaultMapFilters()),hidden=visibleExplorationMarkers(full,true);
  assert(hidden.every(m=>m.state!=='done')&&!hidden.some(m=>m.id==='crystal-0'||m.id==='islet-vane-1'));
  assert(hidden.some(m=>m.id==='observer')&&hidden.some(m=>m.id==='hub-travel')&&hidden.some(m=>m.id==='combat-trial-start'),'offered followup, open travel and replay-active trial stay visible');
  assert(full.filter(m=>markerZone(m)==='islet').every(m=>m.id==='islet-travel'||m.kind==='islet-vane'||m.id==='crystal-'+travelCrystalIndex));
  assert.deepEqual(explorationOverview(solved,'islet'),south,'filter does not mutate progress');
  const saved=decodeProgress(encodeProgress({keeper:'offered',currency:freshCurrency(),main:{complete:true,crystals:MAIN_MASK},collected:MAIN_MASK|1<<travelCrystalIndex,isletVanes:13}));
  const loaded=new Game();loaded.restoreProgress(saved);const loadedOverview=explorationOverview(view(loaded),'islet');
  assert.deepEqual(loadedOverview.crystals,{done:1,known:1});assert.deepEqual(loadedOverview.activities,{done:1,known:1});
 }
 console.log('PASS: revealed-only per-zone exploration counters, no hidden grotto/cache/locked zone leak, grouped activities and followup quest, transient/replay guards, completed-marker filter and saved progress unchanged both heroes');
}

{
 const {gateTransitPane,gateTransitBeat}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 // The crossing's advancing crest replaces the old flash (216 vertices),
 // uses the same transit clock, and never modifies a damage event.
 for(const angle of [0,.9,Math.PI,4.7])for(const elevation of [0,5]){
  const e={id:981,kind:'slash',time:0,x:3,y:height(3,8)+elevation,z:8,angle,combo:3};
  const center=[3,e.y+2.2,8];
  for(let i=0;i<115;i++){
   const age=i/100,b=gateTransitBeat(age),m=new Mesh();gateTransitPane(m,e,age,center,b.power);
   const d=m.finish();assert(d.length%21===0&&d.length/7<=216&&d.every(Number.isFinite));
   if(b.power<.005)assert.equal(d.length,0);
   for(let j=0;j<d.length;j+=7){assert(d[j+1]>center[1]-2.1&&d[j+1]<center[1]+2.1);assert(Math.hypot(d[j]-center[0],d[j+2]-center[2])<1.6);assert(d[j+6]>=0&&d[j+6]<=1.01);}
  }
  const m=new Mesh();gateTransitPane(m,{...e,combo:4},.2,center,1);assert.equal(m.finish().length,0);
 }
 console.log('PASS: third-gate travelling beveled pane uses original cadence and geometry budget, bounded both headings and elevations; other attacks untouched');
}
{
 const {traversalTrial:t,trialCheckpoints:points}=require(process.argv[2]+'/island.js');
 const {TRIAL_SECONDS,TRIAL_REWARD,validateTrialBest,trialResultTenths,updateTrialBest}=require(process.argv[2]+'/traversal-trial.js');
 const {decodeProgress,encodeProgress,freshCurrency}=require(process.argv[2]+'/currency.js');
 const steer=(g,x,z,dt)=>{for(let i=0;i<Math.ceil(15/dt);i++){const d=Math.hypot(x-g.x,z-g.z);if(d<.17)break;g.stickX=(x-g.x)/d;g.stickY=(z-g.z)/d;g.update(dt);}g.stickX=g.stickY=0;};
 const wait=(g,dt,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const saved=g=>encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{complete:g.mainComplete,crystals:g.mainCrystals},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask,trial:g.trialCompleted,trialBestTenths:g.trialBestTenths});
 const returnStart=(g,dt)=>{g.run=true;for(const [x,z] of [[22,32.8],[17,32.8],[11,33],[6,33],[3,32.3],[t.x,t.z]])steer(g,x,z,dt);g.run=false;assert(g.canStartTrial&&g.hp===5);};
 const race=(g,dt,sprint,delay=0)=>{assert(g.startTrial());wait(g,dt,delay);g.run=sprint;for(const p of points)steer(g,p.x,p.z,dt);g.run=false;assert(g.trialStatus==='won'&&g.trialNext===points.length&&g.hp===5);};
 for(const value of [undefined,null,'34',0,-1,81,1.5,NaN,Infinity])assert.equal(validateTrialBest(value,true),0);
 assert.equal(validateTrialBest(34,false),0);assert.equal(trialResultTenths(3.42),34);
 assert.deepEqual(updateTrialBest(34,3.44),{best:34,record:false});assert.deepEqual(updateTrialBest(34,3.34),{best:33,record:true});
 assert.deepEqual(updateTrialBest(0,0),{best:0,record:false});
 for(const hz of [20,30,60,120])for(const hero of [0,1]){
  const dt=1/hz,g=new Game();g.hero=hero;
  steer(g,2,25,dt);steer(g,t.x,t.z,dt);assert(g.canStartTrial&&g.trialBestTenths===0);
  const c0=g.coins;assert(g.startTrial());wait(g,dt,.4);const elapsed=g.trialElapsed;g.paused=true;wait(g,dt,20);assert(g.trialElapsed===elapsed);g.paused=false;
  for(const p of points)steer(g,p.x,p.z,dt);
  assert(g.trialStatus==='won'&&g.trialCompleted&&g.trialRecordNotice&&g.trialRewardedNow&&g.coins===c0+TRIAL_REWARD);
  const first=g.trialBestTenths;assert.equal(first,trialResultTenths(g.trialElapsed));assert(first>0&&first<TRIAL_SECONDS*10);
  returnStart(g,dt);const c1=g.coins;race(g,dt,false,1);
  assert(g.trialElapsed*10>first&&!g.trialRecordNotice&&!g.trialRewardedNow&&g.trialBestTenths===first&&g.coins===c1);
  returnStart(g,dt);const c2=g.coins;race(g,dt,true);
  const best=g.trialBestTenths;assert(best<first&&g.trialRecordNotice&&!g.trialRewardedNow&&g.coins===c2);
  assert.equal(best,trialResultTenths(g.trialElapsed));wait(g,dt,3.55);assert(!g.trialRecordNotice);
  const raw=saved(g);assert.equal(JSON.parse(raw).v,9);assert.equal(JSON.parse(raw).trialBestTenths,best);
  const reloaded=safe();reloaded.restoreProgress(decodeProgress(raw));assert(reloaded.trialCompleted&&reloaded.trialBestTenths===best&&!reloaded.trialRecordNotice&&reloaded.trialStatus==='idle'&&reloaded.coins===g.coins&&reloaded.collected===g.collected);
  steer(reloaded,2,25,dt);steer(reloaded,t.x,t.z,dt);assert(reloaded.startTrial());wait(reloaded,dt,.2);assert(reloaded.cancelTrial()&&reloaded.trialBestTenths===best&&!reloaded.trialRecordNotice);
  assert(reloaded.startTrial());wait(reloaded,dt,TRIAL_SECONDS+.1);assert(reloaded.trialFailure==='time'&&reloaded.trialBestTenths===best);
  assert(reloaded.startTrial());reloaded.respawn();assert(reloaded.trialFailure==='death'&&reloaded.trialBestTenths===best&&reloaded.trialCompleted);
  steer(reloaded,2,25,dt);steer(reloaded,t.x,t.z,dt);assert(reloaded.startTrial());reloaded.x=52;reloaded.z=0;reloaded.y=0;reloaded.air=true;reloaded.update(dt);assert(reloaded.trialFailure==='fall'&&reloaded.trialBestTenths===best);
  const legacy=safe();legacy.restoreProgress(decodeProgress(encodeProgress({keeper:'offered',currency:freshCurrency(),trial:true})));assert(legacy.trialCompleted&&legacy.trialBestTenths===0&&legacy.coins===TRIAL_REWARD);steer(legacy,2,25,dt);steer(legacy,t.x,t.z,dt);const legacyCoins=legacy.coins;race(legacy,dt,true);assert(legacy.trialBestTenths>0&&legacy.trialRecordNotice&&!legacy.trialRewardedNow&&legacy.coins===legacyCoins);
  const legacy9=safe();legacy9.restoreProgress(decodeProgress(JSON.stringify({v:9,keeper:'offered',currency:freshCurrency(),trial:true})));assert(legacy9.trialCompleted&&legacy9.trialBestTenths===0&&legacy9.coins===TRIAL_REWARD);
  const invalid=safe();invalid.restoreProgress(decodeProgress(JSON.stringify({v:9,keeper:'offered',currency:freshCurrency(),trial:false,trialBestTenths:34})));assert(!invalid.trialCompleted&&invalid.trialBestTenths===0&&invalid.coins===0);
 }
 console.log('PASS: actual first/slower/faster race from live spawn at 20/30/60/120 both heroes, one-time reward, pause clock, tenths tie policy, record save, legacy and cancel/time/death/fall guards');
}

{
 const {sails}=require(process.argv[2]+'/scenery.js');
 const m=sails().finish();
 assert.equal(m.length/21,700);
 assert(m.every(Number.isFinite));
 for(let k=0;k<m.length;k+=7)assert(Math.abs(m[k])<=4.491&&Math.abs(m[k+1])<=4.491&&m[k+2]>=-.391&&m[k+2]<=.541);
 console.log('PASS: Blender-baked 700-triangle windmill rotor preserves local pivot/bounds and finite palette mesh');
}
{
 const {prismFloorWake,prismFloorTraces}=require(process.argv[2]+'/duel.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert.equal(prismFloorWake(.31).power,0);assert.equal(prismFloorWake(.39).radius,.91);
 assert(prismFloorWake(.65).radius>1.45&&prismFloorWake(.65).width>.15);
 assert.equal(prismFloorWake(.82).power,0);
 for(const angle of [0,.82,2.4])for(let t=32;t<82;t++){
  const e={id:882,kind:'slash',time:0,x:3,z:8,y:height(3,8),angle,combo:4};
  const m=new Mesh();prismFloorTraces(m,e,3.54,t/100);const d=m.finish();
  assert(d.every(Number.isFinite)&&d.length<26000);
 }
}
console.log('PASS: fourth strike square pressure wake expands and fades without extra geometry');
{
 const {riftAfterShaft,drawSeam}=require(process.argv[2]+'/rift.js');
 const {ULT_IMPACT,ULT_DURATION}=require(process.argv[2]+'/animation.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 for(let i=1;i<48;i+=5){
  assert.equal(riftAfterShaft(ULT_IMPACT+.70,i).form,0);
  const full=riftAfterShaft(ULT_IMPACT+1.23,i);assert(full.form>.99&&full.height>=3.8&&full.height<=9.01);
  const tail=riftAfterShaft(ULT_IMPACT+2.8,i);assert(tail.start>.6&&tail.height<full.height&&tail.opacity<full.opacity);
  for(let t=0;t<=460;t++){const v=riftAfterShaft(t/60,i);assert(Object.values(v).every(Number.isFinite)&&v.start>=0&&v.start<=.74&&v.opacity>=0&&v.opacity<=1.16+1e-8);}
 }
 for(const angle of [0,.83,Math.PI,-1.62])for(const elevation of [0,6]){
  const e={...groundCast,kind:'ultimate',angle,y:groundCast.y+elevation};const m=new Mesh();
  drawSeam(m,e,ULT_DURATION+.20);assert(m.finish().length>0&&m.finish().every(Number.isFinite));
  m.clear();drawSeam(m,e,ULT_DURATION+1.35);assert.equal(m.finish().length,0);
 }
}
console.log('PASS: narrow residual incision shafts unfold after main eruption and retract, original expiry and cast plane retained');
{
 const {plungeContactBeat,plungeContact}=require(process.argv[2]+'/dive.js');const {Mesh}=require(process.argv[2]+'/mesh.js');
 assert(plungeContactBeat(.08).span>plungeContactBeat(.01).span);
 assert.equal(plungeContactBeat(.18).power,0);
 for(const angle of [0,.83,Math.PI,-1.62])for(const elevation of [0,6])for(let t=0;t<=20;t++){
  const e={...groundCast,kind:'plunge',angle,y:groundCast.y+elevation};const m=new Mesh();plungeContact(m,e,t/100);const d=m.finish();
  assert(d.every(Number.isFinite)&&d.length<=216*7);
  if(t===0)assert.equal(d.length,216*7);
  if(t>=18)assert.equal(d.length,0);
 }
}
console.log('PASS: world-anchored white-violet plunge contact unfolds with original 216-vertex budget and expiry');
{
 const {prismColumnPose}=require(process.argv[2]+'/duel.js');
 for(let i=0;i<13;i++){
  const a=prismColumnPose(.43,i),b=prismColumnPose(.75,i);
  assert(Object.values(a).every(v=>typeof v==='boolean'||Number.isFinite(v)));
  assert(b.start>a.start&&b.width<a.width&&b.end>b.start&&b.end<=6.5);
  assert(a.radius>0&&a.radius<=1);
  if(i<4){assert.equal(a.corner,true);assert(Math.abs(a.angle-i*Math.PI/2)<1e-8);}
  if(i>=4&&i<8){assert.equal(a.side,true);assert(Math.abs(a.angle-(i-3.5)*Math.PI/2)<1e-8);}
 }
}
console.log('PASS: fourth prism thirteen coordinated upward light seams keep original ray budget and finite bounds');
{
 const {stormRingProfile}=require(process.argv[2]+'/storm.js');
 for(let k=0;k<2;k++)for(let i=0;i<50;i++)for(let j=0;j<20;j++){
  const t=1.6+i*.02,a=j*Math.PI/10;
  const q=stormRingProfile(t,a,k);
  assert(Object.values(q).every(Number.isFinite));assert(q.brightness>=.37&&q.brightness<=1&&q.spread>=.88&&q.spread<=1.29+1e-8&&Math.abs(q.twist)<=.82+1e-8);
 }
 assert(stormRingProfile(2.15,0,0).brightness<stormRingProfile(1.7,0,0).brightness);
}
console.log('PASS: wide storm ring pressure rolls in depth, travelling crest and violet scarlet-phase palette stay bounded');

{
 const {apertureCompression}=require(process.argv[2]+'/duel.js');
 assert(apertureCompression(.235,1).energy>.8&&apertureCompression(.235,-1).energy<.1);
 assert(apertureCompression(.504,-1).energy>.8&&apertureCompression(.504,1).energy<.1);
 assert(apertureCompression(.14,-1).width<.65&&apertureCompression(.35,-1).width===1);
 for(let i=0;i<115;i++)for(const side of [-1,1]){const p=apertureCompression(i/100,side);assert(p.energy>=0&&p.energy<=1&&p.width>=.61&&p.width<=1&&p.depth>=.66-1e-8&&p.depth<=1);}
 console.log('PASS: each third-gate crystal contracts and restores on its own pulse, stable quiet geometry and bounded material');
}

{
 const {sealCrestTip}=require(process.argv[2]+'/effects.js');
 assert.deepEqual(sealCrestTip(.3,1),{curl:0,tint:0,width:0});
 assert(sealCrestTip(.9,1).curl>.75&&sealCrestTip(.9,1).tint>.99);
 assert(sealCrestTip(.82,1).width>.05);
 for(let i=0;i<=100;i++)for(let j=0;j<=10;j++){const v=sealCrestTip(i/100,j/10);assert(Object.values(v).every(n=>Number.isFinite(n)&&n>=0&&n<=1));}
 console.log('PASS: curled Seal pressure caps roll and brighten toward pearlescent tips without changing life or summon');
}
{
 const {plungeChargeRibbon,plungeCharge}=require(process.argv[2]+'/dive.js');
 const {Mesh}=require(process.argv[2]+'/mesh.js');
 const a=plungeChargeRibbon(0,0),b=plungeChargeRibbon(.5,.4),c=plungeChargeRibbon(1,1);
 assert(b.width>a.width*4&&b.width>c.width*4&&b.roll>0&&a.roll===0&&Math.abs(c.roll)<1e-8);
 assert(b.ridge>a.ridge&&c.light>a.light);
 const ev={id:193,kind:'plungecharge',time:0,x:12,y:3,z:-28,angle:Math.PI,combo:1,target:[12,1,-30]};
 for(let t=0;t<520;t++){
  const m=new Mesh();plungeCharge(m,ev,t/1000);const v=m.finish();
  assert(v.every(Number.isFinite)&&v.length%21===0&&v.length/7<=7188);
  for(let i=6;i<v.length;i+=7)assert(v[i]>=0&&v[i]<=1.01);
 }
 const m=new Mesh();plungeCharge(m,ev,.52);assert.equal(m.finish().length,0);
 console.log('PASS: tapered, rolled aerial charge ribbon is bounded and expires without changing gameplay');
}
