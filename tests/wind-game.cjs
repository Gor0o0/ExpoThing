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
 assert.equal(first.enemyMarkers.length,6);
 body.enemies[0].x+=.1;
 assert.equal(enemyMarkerSnapshot(body.enemies).enemyMapKey,first.enemyMapKey);
 body.enemies[0].x+=.7;
 assert.notEqual(enemyMarkerSnapshot(body.enemies).enemyMapKey,first.enemyMapKey);
 body.enemies[0].hp=0;
 const next=enemyMarkerSnapshot(body.enemies);
 assert.equal(next.enemyMarkers.length,5);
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
 assert(hit.release>.99&&Math.abs(hit.bearing)<.1&&hit.lunge>.98&&hit.lean>.45);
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
 assert.equal(freeArmPose(3,.5).freeBlend,0);assert.equal(freeArmPose(4,.5).freeBlend,0);
 for(let k=1;k<=4;k++){
  let last=freeArmPose(k,0);
  for(let i=1;i<=180;i++){
   const p=freeArmPose(k,i/180);for(const q of Object.keys(p))assert(Number.isFinite(p[q])&&Math.abs(p[q]-last[q])<.15);
   last=p;
  }
 }
 const blend=new CombatAnimator();let last=blend.sample(0,0,1,false);
 for(let i=1;i<110;i++){
  const t=i/120,k=i<65?1:2,at=i<65?0:65/120;const p=blend.sample(t,at,k,i>=100);
  for(const key of ['freeX','freeY','freeZ','freeElbow'])assert(Math.abs(p[key]-last[key])<.25);
  last=p;
 }
 assert.equal(attackCue(1,2).freeBlend,0);
}
console.log('PASS: independently authored free-arm gestures, bounded and continuous across chains and cancellation');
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
 assert.equal(chargedCoreBeat(.53,0).power,0);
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
