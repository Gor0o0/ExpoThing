const assert=require('node:assert/strict');
const base=process.argv[2],old=process.argv[3],{Game}=require(base+'/play.js'),{height}=require(base+'/island.js'),{RITE_PICK_BUFFER,RiteState}=require(base+'/empyrea.js');
assert.equal(RITE_PICK_BUFFER,.12);
const make=(C=Game)=>{const g=new C();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=10;g.z=-32;g.y=height(g.x,g.z);g.supportY=g.y;g.charge=3;g.rite.gauge=4;g.enemies=[{x:18,z:-32,homeX:18,homeZ:-32,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];return g};
const tickTo=(g,t,dt)=>{while(g.time<t)g.update(Math.min(dt,t-g.time));};
const fx=g=>g.fxEvents.filter(e=>e.rite).map(e=>[e.rite.type,e.rite.strength,e.rite.color,Math.round(e.time*1e8)/1e8,e.x,e.z]);
function open(g,phase,dt){if(phase==='domain'){g.ultimate();tickTo(g,.05,dt);assert(g.riteSkill(0));tickTo(g,g.rite.next,dt);}else{g.riteDashPress('touch');tickTo(g,.4,dt);g.riteDashRelease('touch');tickTo(g,g.rite.next,dt);assert(g.riteSkill(0));}assert.equal(g.rite.phase,phase);assert.deepEqual(g.rite.picks,[0]);}
for(const rate of [20,30,60,120])for(const phase of ['prayer','domain']){
 const dt=1/rate,g=make(),onTime=make();open(g,phase,dt);open(onTime,phase,dt);
 const count=phase==='domain'?3:2;
 for(let k=1;k<count;k++){
  const gate=g.rite.next;
  tickTo(g,gate-.14,dt);assert(!g.riteSkill(k));assert.equal(g.rite.queuedChoice,null);
  tickTo(g,gate-.09,dt);const hp=g.enemies[0].hp;assert(g.rite.canQueueNextChoice(g.time));assert(g.riteSkill(k));assert.equal(g.rite.queuedChoice,k);assert(!g.riteSkill(0));assert.equal(g.rite.queuedChoice,k);assert.equal(g.enemies[0].hp,hp);assert.equal(g.rite.picks.length,k);
  tickTo(g,gate-.01,dt);assert.equal(g.enemies[0].hp,hp);tickTo(g,gate,dt);assert.equal(g.enemies[0].hp,hp-1);assert.equal(g.rite.picks.length,k+1);assert.equal(g.rite.queuedChoice,null);
  tickTo(onTime,gate,dt);assert(onTime.riteSkill(k));assert.deepEqual(g.rite.picks,onTime.rite.picks);assert.equal(g.enemies[0].hp,onTime.enemies[0].hp);
 }
 assert(!g.riteSkill(0));const end=g.rite.next;tickTo(g,end,dt);tickTo(onTime,end,dt);assert.equal(g.rite.phase,'finish');assert.equal(g.enemies[0].hp,onTime.enemies[0].hp);assert.deepEqual(fx(g),fx(onTime));assert.equal(g.x,10);assert.equal(g.z,-32);assert(g.fxEvents.filter(e=>e.rite?.type==='ripple').length===count);assert(g.fxEvents.filter(e=>e.rite?.type===(phase==='domain'?'oath':'chaos')).length===1);
 // Pause/clear, reset, and timeout protect the new buffer.
 const c=make();open(c,phase,dt);tickTo(c,c.rite.next-.09,dt);assert(c.riteSkill(1));c.clear();assert.equal(c.rite.queuedChoice,null);c.paused=true;c.update(dt);c.paused=false;tickTo(c,c.rite.next+.01,dt);assert.equal(c.rite.picks.length,1);assert(c.riteSkill(2));
 const d=make();open(d,phase,dt);tickTo(d,d.rite.next-.09,dt);assert(d.riteSkill(1));d.respawn();assert.equal(d.rite.queuedChoice,null);assert.equal(d.rite.phase,'idle');
 const e=new RiteState();e.gauge=4;assert(e.begin(0,phase,[18,0,-32]));assert(e.pick(.18,0));e.until=e.next+.01;assert(e.queueNextChoice(e.next-.09,1));assert.equal(e.takeNextChoice(e.until),null);assert.equal(e.queuedChoice,null);e.resolve(e.until);assert.equal(e.phase,'finish');
 if(old){const {Game:Old}=require(old+'/play.js');const h=make(Old);open(h,phase,dt);const gate=h.rite.next;tickTo(h,gate-.09,dt);assert(!h.riteSkill(1));tickTo(h,gate+.01,dt);assert.equal(h.rite.picks.length,1);}
}
// Deliberate same-colour rapid choice still produces Purity once, not a second accidental activation.
const g=make();open(g,'prayer',1/60);tickTo(g,g.rite.next-.09,1/60);assert(g.riteSkill(0));const gate=g.rite.next;tickTo(g,gate,1/60);assert.deepEqual(g.rite.picks,[0,0]);tickTo(g,g.rite.next,1/60);assert(g.fxEvents.some(e=>e.rite?.type==='purity'));
console.log('PASS 120ms one-slot ritual selection buffer, old lost taps reproduced, exact on-time accepted cadence/target/HP/FX, 2/3 max selections, duplicate/pause/reset/expiry guards and deliberate same-colour Purity at four rates');
