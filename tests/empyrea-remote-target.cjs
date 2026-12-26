const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const {WindGeometry}=require(process.argv[2]+'/effects.js');
const near=(x,y)=>assert(Math.abs(x-y)<1e-5,`${x} != ${y}`);
function setup(){const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;return g;}
function foe(x,z,hp=20){return {x,z,homeX:x,homeZ:z,hp,stun:20,windup:0,cooldown:10,flash:-5,face:0};}
const event=(g,k)=>g.fxEvents.findLast(e=>e.rite?.type===k);
for(const rate of [20,30,60,120]){
 for(const [name,press,damage] of [['beam',g=>g.attack(),1],['red',g=>g.riteSkill(0),2],['yellow',g=>g.riteSkill(1),2],['blue',g=>g.riteSkill(2),2]]){
  const g=setup(),target=foe(22,28),other=foe(14,18.1);g.enemies=[target,other];g.stickX=-1;
  press(g);const e=event(g,name);assert(e);near(e.x,22);near(e.z,28);assert.equal(target.hp,20-damage);assert.equal(other.hp,20);
  assert.deepEqual(e.rite.caster,[14,height(14,28),28]);
  if(name==='yellow')near(g.rite.yellowAngle,-Math.PI/2);
  for(let t=.06;t<.7;t+=.07){const m=new WindGeometry().build(e.time+t,[e]);assert(m.every(Number.isFinite));}
  g.stickX=0;for(let i=0;i<Math.ceil(.4*rate);i++)g.update(1/rate);near(e.x,22);near(e.z,28);
  const empty=setup();empty.face=Math.PI/2;press(empty);const f=event(empty,name);near(f.x,20.5);near(f.z,28);
 }
 const g=setup(),target=foe(22,28),nearby=foe(14,26);g.enemies=[target];g.rite.gauge=4;
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate)};
 g.riteDashPress();tick(.4);g.riteDashRelease();const p=event(g,'prayer');near(p.x,22);
 g.enemies=[target,nearby];tick(.2);g.riteSkill(0);tick(.35);g.riteSkill(0);tick(.35);const q=event(g,'purity');near(q.x,22);near(q.z,28);assert.equal(target.hp,16);assert.equal(nearby.hp,20);
 const u=setup(),enemy=foe(22,28);u.enemies=[enemy];u.charge=3;u.ultimate();const d=event(u,'domain');near(d.x,22);
 assert(u.riteSkill(0));for(let i=0;i<Math.ceil(.55*rate);i++)u.update(1/rate);u.riteSkill(1);for(let i=0;i<Math.ceil(.35*rate);i++)u.update(1/rate);u.riteSkill(2);for(let i=0;i<Math.ceil(.35*rate);i++)u.update(1/rate);
 const o=event(u,'oath');assert(o);near(o.x,22);near(o.z,28);assert.equal(enemy.hp,11);assert.equal(o.rite.strength,3);
}
const blocked=setup();blocked.enemies=[foe(14,36)];blocked.attack();assert.notEqual(event(blocked,'beam').z,36);assert.equal(blocked.enemies[0].hp,20);
const elevated=setup();elevated.y+=10;elevated.enemies=[foe(22,28)];elevated.riteSkill(0);assert.equal(elevated.enemies[0].hp,20);
console.log('PASS remote targeting: all four ordinary casts, nearest reachable vs facing, no-foe fixed distance, directional Yellow, blocked/elevated foes, Prayer and Oath stable anchors at four rates');
