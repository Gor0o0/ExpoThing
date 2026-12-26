const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
for(const hero of [0,1])for(const dt of [1/20,1/30,1/60,1/120]){
 const fresh=()=>{const g=new Game();g.hero=hero;g.enemies=[];return g;};
 const until=(g,fn,limit=400)=>{for(let i=0;i<limit&&!fn();i++)g.update(dt);assert(fn());};
 const descending=(g,gap=.5)=>{g.jump();until(g,()=>g.air&&g.vy<0&&g.y-g.supportY<=gap);return g;};
 const g=descending(fresh()),first=g.jumpAt;
 g.jump();assert(g.landingJumpPending&&g.jumpAt===first);
 until(g,()=>g.jumpAt>first);assert(g.air&&g.vy===8.8&&!g.landingJumpPending);
 const second=g.jumpAt;until(g,()=>!g.air);assert.equal(g.jumpAt,second);
 // Early tap still cannot double jump; normal glider works above the window.
 const high=fresh();high.jump();until(high,()=>high.air&&high.vy<0&&high.y-high.supportY>.5);const at=high.jumpAt;high.jump();assert(!high.landingJumpPending&&high.jumpAt===at);high.jumpHeld=true;high.update(dt);assert(high.gliding);high.jumpHeld=false;until(high,()=>!high.air);assert.equal(high.jumpAt,at);
 // A held near-ground button remains a single intentional hop, not a loop.
 const held=descending(fresh());const initial=held.jumpAt;held.jump();held.jumpHeld=true;until(held,()=>held.jumpAt>initial);assert(!held.gliding);const hop=held.jumpAt;until(held,()=>held.gliding);held.jumpHeld=false;until(held,()=>!held.air);assert.equal(held.jumpAt,hop);
 const paused=descending(fresh());paused.jump();assert(paused.landingJumpPending);paused.clear();paused.paused=true;paused.update(dt);paused.paused=false;until(paused,()=>!paused.air);assert(!paused.landingJumpPending);
 const attacked=descending(fresh());attacked.jump();attacked.dash();attacked.update(dt);assert(!attacked.landingJumpPending);
 const killed=descending(fresh());killed.jump();killed.respawn();assert(!killed.landingJumpPending&&!killed.air);
}
console.log('PASS: buffered normal landing jump at four frame rates with both heroes; one hop only; early tap/glider/dash/clear/respawn preserve behavior');
