const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const create=()=>{const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];return g;};
const count=(g,k)=>g.fxEvents.filter(e=>k==='dash'?e.kind==='dash':e.rite?.type===k).length;
for(const rate of [30,60,120]){
 const tick=(g,s)=>{for(let i=0;i<Math.ceil(s*rate);i++)g.update(1/rate)};
 for(const owner of ['keyboard','touch']){
  const g=create();g.rite.gauge=4;
  assert(g.riteDashPress(owner));assert(!g.riteDashPress(owner));tick(g,.07);assert(g.riteDashRelease(owner));assert.equal(count(g,'dash'),1);
  tick(g,.09);assert(g.riteDashPress(owner));assert.equal(g.rite.phase,'prayer');assert.equal(g.dashLeft,0);tick(g,.5);assert(!g.riteDashRelease(owner));assert.equal(count(g,'prayer'),1);assert.equal(count(g,'dash'),1);assert.equal(g.rite.gauge,0);assert.equal(g.invulnerable,0);
  // Actual normal enemy wind-up reaches the damage branch.
  g.enemies=[{x:g.x,z:g.z+1,homeX:g.x,homeZ:g.z+1,hp:3,stun:0,windup:.03,cooldown:10,flash:-5,face:0}];g.y=height(g.x,g.z);tick(g,.1);assert.equal(g.hp,4.7);
  const a=create();a.rite.gauge=4;assert(a.riteDashPress(owner));tick(a,.4);assert(!a.riteDashRelease(owner));assert.equal(a.rite.phase,'prayer');assert.equal(count(a,'prayer'),1);assert.equal(count(a,'dash'),0);
  const b=create();b.rite.gauge=3;b.riteDashPress(owner);tick(b,.5);b.riteDashRelease(owner);assert.equal(b.rite.phase,'idle');assert.equal(count(b,'dash'),1);
  const c=create();c.rite.gauge=4;c.riteDashPress(owner);tick(c,.1);c.riteDashCancel(owner);tick(c,.5);assert.equal(c.rite.phase,'idle');assert.equal(count(c,'dash'),0);assert(!c.riteDashRelease(owner));
  const d=create();d.rite.gauge=4;d.riteDashPress(owner);tick(d,.08);d.clear();d.paused=true;tick(d,1);d.paused=false;tick(d,.5);assert.equal(count(d,'prayer'),0);assert.equal(count(d,'dash'),0);
  const e=create();e.rite.gauge=4;e.riteDashPress(owner);assert(e.switchHero());assert(e.switchHero());tick(e,.5);assert(!e.riteDashRelease(owner));assert.equal(count(e,'prayer'),0);assert.equal(count(e,'dash'),0);
  const f=create();f.rite.gauge=4;f.jump();tick(f,.08);f.riteDashPress(owner);tick(f,.45);f.riteDashRelease(owner);assert.equal(f.rite.phase,'idle');assert.equal(count(f,'dash'),1);assert.equal(f.rite.gauge,4);
  const h=create();h.rite.gauge=4;h.riteDashPress(owner);tick(h,.02);h.riteDashRelease(owner);tick(h,.4);h.riteDashPress(owner);tick(h,.02);h.riteDashRelease(owner);assert.equal(h.rite.phase,'idle');assert.equal(count(h,'prayer'),0);
 }
 const g=create();g.rite.gauge=4;assert(g.riteDashPress('touch'));assert(!g.riteDashPress('keyboard'));assert(!g.riteDashRelease('keyboard'));tick(g,.4);assert.equal(count(g,'prayer'),1);assert(!g.riteDashRelease('touch'));
 const h=create();h.rite.gauge=4;h.riteDashPress('touch');h.riteDashRelease('touch');tick(h,.1);h.riteDashPress('keyboard');h.riteDashRelease('keyboard');assert.equal(h.rite.phase,'idle');
 const ordinary=create();ordinary.enemies=[{x:ordinary.x,z:ordinary.z+1,homeX:ordinary.x,homeZ:ordinary.z+1,hp:3,stun:0,windup:.03,cooldown:10,flash:-5,face:0}];ordinary.y=height(ordinary.x,ordinary.z);tick(ordinary,.1);assert.equal(ordinary.hp,4);
}
console.log('PASS Yuki input: two physical owners at three frame rates; double tap/hold once; 70% mitigation on real hit; cancellations, pause, switch, air, depleted prayer, expired/mixed taps and ordinary HP regression');
