const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {height,obstacles}=require(process.argv[2]+'/island.js');
const {RITE_YELLOW_DURATION,RITE_YELLOW_DISTANCE,riteYellowDistance,riteYellowPose}=require(process.argv[2]+'/empyrea.js');
const close=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,a+' != '+b);
function init(){const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(g.x,g.z);g.yaw=0;g.face=0;g.supportY=g.y;return g;}
for(const rate of [20,30,60,120])for(const input of ['keyboard','stick']){
 const g=init(),x=g.x,z=g.z;
 if(input==='keyboard')g.keys.add('KeyD');else g.stickX=1;
 const enemy={x:x+4,z,homeX:x+4,homeZ:z,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[enemy];
 assert(g.riteSkill(1));assert(!g.riteSkill(1));close(g.x,x);assert.equal(enemy.hp,1);
 close(g.invulnerable,.25);assert.equal(g.rite.gauge,1);assert.equal(g.charge,1);
 assert.equal(g.fxEvents.filter(e=>e.rite?.type==='yellow').length,1);
 // Reverse input mid-cast: trajectory remains committed, not steered.
 g.update(1/rate);assert(g.x>x&&g.x<x+RITE_YELLOW_DISTANCE);
 g.keys.clear(); if(input==='keyboard')g.keys.add('KeyA');else g.stickX=-1;
 while(g.time<RITE_YELLOW_DURATION-1e-8)g.update(Math.min(1/rate,RITE_YELLOW_DURATION-g.time));
 close(g.x,x+RITE_YELLOW_DISTANCE,.001);close(g.z,z,.001);assert(!g.rite.yellowMoving);assert(enemy.hp===1);
 g.keys.clear();g.stickX=0;g.update(.05);close(g.x,x+RITE_YELLOW_DISTANCE,.001);
}
const p=init();p.stickX=1;p.riteSkill(1);p.update(.05);p.clear();const x=p.x;p.update(.05);close(p.x,x);assert(!p.rite.yellowMoving);
const s=init();s.stickX=1;s.riteSkill(1);s.update(.05);assert(s.switchHero());assert(!s.rite.yellowMoving);assert(s.switchHero());assert(s.rite.yellowAt<0);
const d=init();d.stickX=1;d.riteSkill(1);d.update(.05);d.dash();assert(!d.rite.yellowMoving);assert(d.dashLeft>0);
const a=init();a.air=true;a.y+=2;a.stickX=1;a.riteSkill(1);a.stickX=0;for(let i=0;i<15;i++)a.update(1/60);assert(!a.rite.yellowMoving);assert(Number.isFinite(a.y));
const r=init();r.charge=3;r.ultimate();r.update(.05);r.update(.05);r.update(.05);r.update(.05);assert(r.riteSkill(1));assert(!r.rite.yellowMoving);assert.equal(r.rite.picks.length,1);
const t=init();let ob=obstacles.find(([x,z,r])=>r<.6&&z>20&&z<32&&x>2&&x<20);assert(ob);
t.x=ob[0]-ob[2]-.32-1.0;t.z=ob[1];t.y=height(t.x,t.z);t.supportY=t.y;t.stickX=1;assert(t.riteSkill(1));t.stickX=0;
for(let i=0;i<15;i++)t.update(1/60);assert(Math.hypot(t.x-ob[0],t.z-ob[1])>=ob[2]+.32-1e-5);assert(t.x<ob[0],JSON.stringify({x:t.x,ob}));
let prev=-1;for(let i=0;i<100;i++){const age=i/100,x=riteYellowDistance(age);assert(x>=prev&&x<=RITE_YELLOW_DISTANCE&&Number.isFinite(riteYellowPose(age)));prev=x;}
console.log('PASS Yellow: smooth committed 2.5m at four rates keyboard/stick, damage once, reverse input, clear/swap/dodge, airborne, domain stationary, obstacle and finite pose');
