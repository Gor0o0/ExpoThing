const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {touchStickMotion,DEFAULT_TOUCH_SPRINT,validateTouchSprint,nextTouchSprint,manualSprintRunning}=require(path+'/touch-sprint.js');
assert.equal(DEFAULT_TOUCH_SPRINT,'standard');
for(const raw of [null,undefined,'','Easy','easy ',{},1,true])assert.equal(validateTouchSprint(raw),'standard');
assert.equal(validateTouchSprint('easy'),'easy');assert.equal(validateTouchSprint('manual'),'manual');assert.equal(nextTouchSprint('easy'),'manual');assert.equal(nextTouchSprint('manual'),'standard');assert.equal(nextTouchSprint('standard'),'easy');
// The default mapping is byte-for-byte identical for every finite sampled
// direction/amplitude (same stick normalization, response and knob travel).
for(const dx of [-100,-69,-68,-40,-20,0,20,40,68,69,100])for(const dy of [-100,-69,-68,-40,-20,0,20,40,68,69,100]){
 const r=Math.max(40,Math.hypot(dx,dy));
 const want={stickX:dx/r,stickY:dy/r,x:dx*37/r,y:dy*37/r,run:Math.hypot(dx,dy)>68};
 assert.deepEqual(touchStickMotion(dx,dy,'standard',true),want);
 const easy=touchStickMotion(dx,dy,'easy',false);
 for(const k of ['stickX','stickY','x','y'])assert.equal(easy[k],want[k]);
 const off=touchStickMotion(dx,dy,'manual',true,false),on=touchStickMotion(dx,dy,'manual',false,true);
 for(const k of ['stickX','stickY','x','y']){assert.equal(off[k],want[k]);assert.equal(on[k],want[k]);}
 assert(!off.run);assert.equal(on.run,Math.hypot(want.stickX,want.stickY)>.08);
}
for(const angle of [0,.5,1.5,Math.PI,-Math.PI/2]){
 const motion=(d,was)=>touchStickMotion(Math.cos(angle)*d,Math.sin(angle)*d,'easy',was);
 assert(!motion(20,false).run&&!motion(35,false).run&&motion(40,false).run);
 assert(motion(35,true).run&&!motion(30,true).run&&!motion(0,true).run);
}
assert.deepEqual(touchStickMotion(NaN,1,'easy',true),{stickX:0,stickY:0,x:0,y:0,run:false});
assert.deepEqual(touchStickMotion(NaN,1,'manual',true,true),{stickX:0,stickY:0,x:0,y:0,run:false});
assert(!manualSprintRunning(0,0,true)&&!manualSprintRunning(.01,.01,true)&&!manualSprintRunning(1,0,false)&&manualSprintRunning(1,0,true));
const apply=(g,dx,dy,mode,armed=false)=>{const a=touchStickMotion(dx,dy,mode,g.run,armed);g.stickX=a.stickX;g.stickY=a.stickY;g.run=a.run;};
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 const fresh=()=>{const g=new Game();g.riteEnabled=true;g.hero=hero;g.enemies=[];return g;};
 const timer=g=>{for(let i=0;i<Math.ceil(.5/dt);i++)g.update(dt);};
 const a=fresh(),b=fresh(),c=fresh(),manual=fresh(),off=fresh();
 apply(a,40,0,'standard');apply(b,40,0,'easy');apply(c,76,0,'standard');
 apply(manual,40,0,'manual',true);apply(off,76,0,'manual',false);
 assert(!a.run&&b.run&&c.run&&manual.run&&!off.run);timer(a);timer(b);timer(c);timer(manual);timer(off);
 assert.equal(manual.x,b.x);assert.equal(manual.z,b.z);assert.equal(off.x,a.x);assert.equal(off.z,a.z);
 assert.equal(manual.parkourMode,'slide');assert.equal(off.parkourMode,'roll');
 apply(manual,0,0,'manual',true);assert(!manual.run&&manual.direction().len===0);
 assert(b.x>a.x+.8&&Math.abs(b.x-c.x)<1e-8&&Math.abs(b.z-c.z)<1e-8);
 assert(a.parkourMode==='roll'&&b.parkourMode==='slide'&&c.parkourMode==='slide');
 assert(a.hp===b.hp&&a.stamina===b.stamina&&a.coins===b.coins);
 apply(b,20,0,'easy');assert(!b.run);apply(b,0,0,'easy');assert(!b.run&&b.direction().len===0);
 // Keyboard Shift is the same existing Game input and is not changed by
 // the optional mobile setting.
 const k=fresh();k.keys.add('KeyD');k.keys.add('ShiftLeft');timer(k);
 assert(Math.abs(k.x-c.x)<1e-8&&k.run===false&&k.parkourMode==='slide');
}
console.log('PASS default exact joystick mapping 121 vectors; easy threshold+hysteresis; explicit manual latch without motion; walk/run/slide and keyboard Shift across both heroes/four rates');
