const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js'),{height,windRuin}=require(path+'/island.js'),{wallFaceZ}=require(path+'/wall-run.js');
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1])for(const yaw of [0,.5,Math.PI/2,Math.PI,-Math.PI/2]){
 const fresh=(sign=1)=>{
  const g=new Game();g.enemies=[];g.hero=hero;g.x=17.8;g.z=37.05;g.y=height(g.x,g.z);g.yaw=yaw;
  const set=a=>{g.stickX=Math.sin(a+yaw);g.stickY=Math.cos(a+yaw)};
  const tick=n=>{for(let i=0;i<n;i++)g.update(dt)};
  set(Math.PI);g.jump();for(let i=0;i<Math.ceil(1/dt)&&!g.wallJumpReady;i++)tick(1);assert(g.wallJumpReady);
  set(sign*Math.PI/2);tick(Math.ceil(.10/dt));assert(g.wallRunning&&g.wallDirection===sign);
  const neutral=()=>{g.stickX=g.stickY=0};
  return {g,set,tick,neutral};
 };
 for(const sign of [-1,1]){
  const {g,set,tick,neutral}=fresh(sign),x=g.x,y=g.y,stamina=g.stamina;
  neutral();tick(1);
  assert(!g.wallRunning&&g.stamina===stamina&&g.x===x&&g.y<y&&g.wallJumpReady);
  set(-sign*Math.PI/2);tick(1);
  assert(g.wallRunning&&g.wallDirection===-sign&&g.stamina<stamina&&g.wallJumpReady);
  assert(Math.abs(g.z-wallFaceZ)<.01&&g.y<=y&&Math.sign(g.x-x)===-sign);
  const at=g.time;g.jump();assert(g.wallJumpUsed&&g.wallJumpAt===at&&!g.wallRunning);g.jump();assert.equal(g.wallJumpAt,at);tick(2);assert(!g.wallRunning);
 }
 for(const reason of ['long neutral','away','left face','exhausted','dash','attack','pause']){
  const {g,set,tick,neutral}=fresh();
  neutral();tick(1);
  if(reason==='long neutral')tick(Math.ceil(.15/dt));
  if(reason==='away'){set(0);tick(1);}
  if(reason==='left face'){g.x=windRuin.maxX+.5;tick(1);g.x=17.8;g.z=wallFaceZ;}
  if(reason==='exhausted'){g.stamina=0;tick(1);g.stamina=1;}
  if(reason==='dash')g.dash();
  if(reason==='attack')g.attack();
  if(reason==='pause'){g.clear();g.paused=true;tick(1);g.paused=false;}
  set(-Math.PI/2);tick(1);
  assert(!g.wallRunning,reason);
 }
 // Keyboard's ordinary release/press sequence at cardinal camera yaw, in
 // either direction when input aligns with the traversable south face.
 if(yaw===0){
  const {g,tick,neutral}=fresh();neutral();g.keys.add('KeyD');tick(1);
  g.keys.delete('KeyD');tick(1);assert(!g.wallRunning);
  g.keys.add('KeyA');tick(1);assert(g.wallRunning&&g.wallDirection===-1);
 }
}
console.log('PASS wall re-grip after neutral reversal, both heroes/directions across five camera rotations/four frame rates; immediate release, stamina, one jump, hard exits preserved.');
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1])for(const yaw of [0,.5,Math.PI/2,Math.PI,-Math.PI/2])for(const fromX of [14.6,17.8,21.3])for(const z of [wallFaceZ,37.05]){
 const g=new Game();g.enemies=[];g.hero=hero;g.x=fromX;g.z=z;g.y=height(g.x,g.z);g.yaw=yaw;
 const toward=()=>{g.stickX=Math.sin(Math.PI+yaw);g.stickY=Math.cos(Math.PI+yaw)};
 toward();g.jump();g.jumpHeld=true;
 let beforeRun=g.y,beforeX=g.x;
 for(let i=0;i<Math.ceil(.9/dt)&&!g.wallRunning;i++){beforeRun=g.y;beforeX=g.x;g.update(dt);}
 assert(g.wallRunning&&g.wallJumpReady&&!g.wallJumpUsed&&g.wallJumpAt<0,JSON.stringify({dt,hero,yaw,fromX,z,x:g.x,y:g.y}));
 const first=g.y,x=g.x,sign=g.wallDirection;
 assert(first<=beforeRun+.001&&sign===(beforeX>windRuin.maxX-1?-1:1),JSON.stringify({dt,hero,yaw,fromX,z,first,beforeRun,sign,x:g.x}));
 g.update(dt);assert(g.wallRunning&&g.y<first&&g.wallJumpAt<0&&Math.sign(g.x-x)===sign);
 g.jumpHeld=false;g.jump();assert(g.wallJumpUsed&&!g.wallRunning);
 const at=g.wallJumpAt;g.jump();assert.equal(g.wallJumpAt,at);g.update(dt);assert(!g.wallRunning);
}
// The north face is now intentionally supported too; keep the no-ascent
// and manual single-hop constraints, rather than the old south-only rule.
console.log('PASS plain toward + jump auto attaches horizontally near apex at flush contact and approach distance, 240 cases.');
