const assert=require('node:assert/strict');
const base=process.argv[2],old=process.argv[3],{riteMovingAim}=require(base+'/empyrea.js'),{Game}=require(base+'/play.js'),{height}=require(base+'/island.js');
for(const type of ['beam','red','blue']){
 const full=riteMovingAim(type,.17,0,10,-32,18,-32,1);assert(full.weight>.95&&full.bearing===Math.PI/2&&full.torso>.9&&full.head>.27);
 for(const a of [-1,0,1.3])assert.equal(riteMovingAim(type,a,0,10,-32,18,-32,1).weight,0);
 assert.equal(riteMovingAim(type,.15,0,10,-32,18,-32,0).weight,0);assert.equal(riteMovingAim(type,.15,0,10,-32,10.1,-32,1).weight,0);
 let prev;for(let i=0;i<=720;i++){const f=(i/720)*2*Math.PI,p=riteMovingAim(type,.14,f,10,-32,18,-32,1);assert(Math.abs(p.torso)<=1.04&&Math.abs(p.head)<=.30);if(prev){assert(Math.abs(prev.torso-p.torso)<.02);assert(Math.abs(prev.head-p.head)<.01);}prev=p;}
}
for(const k of ['yellow','prayer','ripple','purity','chaos','domain','oath'])assert.equal(riteMovingAim(k,.15,0,10,-32,18,-32,1).weight,0);
const make=C=>{const g=new C();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=10;g.z=-32;g.y=height(10,-32);g.supportY=g.y;g.yaw=0;g.face=Math.PI/2;g.enemies=[{x:18,z:-32,homeX:18,homeZ:-32,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];g.stickY=1;return g};
for(const rate of [20,30,60,120])for(const type of ['beam','red','blue']){
 const a=make(Game),b=old?make(require(old+'/play.js').Game):null,all=b?[a,b]:[a];for(const g of all){for(let i=0;i<Math.ceil(.10*rate);i++)g.update(1/rate);if(type==='beam')g.attack();else g.riteSkill(type==='red'?0:2);for(let i=0;i<Math.ceil(.17*rate);i++)g.update(1/rate);}
 const f=a.fxEvents.find(e=>e.rite);assert(f&&f.x===18&&f.z===-32);assert.equal(a.enemies[0].hp,type==='beam'?19:18);assert(a.z>-31.2&&a.x===10);const q=riteMovingAim(type,a.time-f.time,a.face,a.x,a.z,f.x,f.z,Math.min(1,a.pace/5));assert(q.weight>.90&&Math.abs(q.torso)>.8&&Math.abs(q.bearing-a.face)>1.3);if(b)assert.equal(JSON.stringify(a),JSON.stringify(b));}
console.log('PASS actual 8m strafing normal/Red/Blue moving aim, continuous bounded torso through wrap, inactive zero and same underlying state/damage/position at four frame rates');
