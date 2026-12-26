const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {touchStickAnchor,validateTouchStickOrigin,nextTouchStickOrigin,DEFAULT_TOUCH_STICK_ORIGIN}=require(path+'/touch-stick-origin.js');
const {touchStickMotion}=require(path+'/touch-sprint.js');
assert.equal(DEFAULT_TOUCH_STICK_ORIGIN,'fixed');
for(const input of [null,undefined,'broken','',0,1,false,true,{},[]])assert.equal(validateTouchStickOrigin(input),'fixed');
assert.equal(nextTouchStickOrigin('fixed'),'relative');assert.equal(nextTouchStickOrigin('relative'),'fixed');
for(const center of [{x:82,y:308},{x:82,y:238}])for(const offset of [[0,0],[22,10],[-35,18],[45,-50],[75,0]])for(const sprint of ['standard','easy']){
 const start={x:center.x+offset[0],y:center.y+offset[1]};
 const fixed=touchStickAnchor('fixed',start.x,start.y,center.x,center.y);
 assert.deepEqual(fixed,center);assert.deepEqual(touchStickMotion(start.x-fixed.x,start.y-fixed.y,sprint),touchStickMotion(offset[0],offset[1],sprint));
 const relative=touchStickAnchor('relative',start.x,start.y,center.x,center.y);
 assert.deepEqual(relative,start);assert.deepEqual(touchStickMotion(start.x-relative.x,start.y-relative.y,sprint),{stickX:0,stickY:0,x:0,y:0,run:false});
 for(const [dx,dy] of [[15,0],[-12,8],[40,0],[70,0],[-30,-20],[0,0]])assert.deepEqual(touchStickMotion(start.x+dx-relative.x,start.y+dy-relative.y,sprint),touchStickMotion(dx,dy,sprint));
}
assert.deepEqual(touchStickAnchor('relative',NaN,2,5,6),{x:5,y:6});
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 const fixed=new Game(),relative=new Game();fixed.riteEnabled=relative.riteEnabled=true;fixed.hero=relative.hero=hero;
 const center={x:82,y:308},start={x:122,y:308};
 const apply=(g,anchor,dx,dy,sprint)=>{const m=touchStickMotion(anchor.x+dx-anchor.x,anchor.y+dy-anchor.y,sprint,g.run);g.stickX=m.stickX;g.stickY=m.stickY;g.run=m.run;};
 for(let i=0;i<60;i++){
  const sprint=i<30?'standard':'easy',dx=i<10?0:i<20?18:i<40?45:0;
  apply(fixed,center,dx,0,sprint);apply(relative,start,dx,0,sprint);
  fixed.update(dt);relative.update(dt);
 }
 assert.deepEqual(JSON.parse(JSON.stringify(fixed)),JSON.parse(JSON.stringify(relative)));
}
console.log('PASS fixed default exact, 20 offset/sprint scenarios, stable origin/neutral first touch/reverse and both heroes four movement rates');
