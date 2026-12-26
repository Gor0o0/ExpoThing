const assert=require('node:assert/strict');
const {primaryPointerStart,mousePrimaryReleased}=require(process.argv[2]+'/pointer-primary.js');
for(const button of [0,1,2,3,4,5,-1,undefined,null])assert.equal(primaryPointerStart(button),button===0);
for(const buttons of [0,1,2,3,4,5,6,7,8,9,16,17,31])assert.equal(mousePrimaryReleased('mouse',buttons),(buttons&1)===0);
for(const pointer of ['touch','pen','',undefined])for(const mask of [0,1,2,3,4])assert.equal(mousePrimaryReleased(pointer,mask),false);
// Real Chromium event sequence from the old-handler reproduction:
// left press, right chord, left release (move/buttons2), drag, right up.
// Release exactly once; a subsequent right-only drag is inert.
let held=false,starts=0,moves=0,releases=0;
function event(type,button,buttons){
 if(type==='down'&&primaryPointerStart(button)){held=true;starts++;}
 if(type==='move'&&held&&!mousePrimaryReleased('mouse',buttons))moves++;
 if((type==='up'||type==='move'&&mousePrimaryReleased('mouse',buttons))&&held){held=false;releases++;}
}
event('down',2,2);event('move',-1,2);event('up',2,0);
assert.deepEqual([held,starts,moves,releases],[false,0,0,0]);
event('down',0,1);event('move',2,3);event('move',0,2);event('move',-1,2);event('up',2,0);
assert.deepEqual([held,starts,moves,releases],[false,1,1,1]);
event('down',0,1);event('up',0,0);assert.deepEqual([held,starts,moves,releases],[false,2,1,2]);
console.log('PASS primary button, real chord event stream, release exactly once, touch/pen unaffected');
