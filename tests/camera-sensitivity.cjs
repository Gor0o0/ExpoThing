const assert=require('node:assert/strict');
const {dragCamera,validateCameraSensitivity,nextCameraSensitivity,DEFAULT_CAMERA_SENSITIVITY,CAMERA_SENSITIVITY_LABEL,beginCameraCenter,advanceCameraCenter}=require(process.argv[2]+'/camera-input.js');
const {photoMove,photoTap}=require(process.argv[2]+'/photo-mode.js');
const {Game}=require(process.argv[2]+'/play.js');
const eq=(a,b)=>assert(Math.abs(a-b)<1e-10,[a,b]);
assert.equal(DEFAULT_CAMERA_SENSITIVITY,'normal');
for(const invalid of [undefined,null,'broken',0,1,1.45,{},NaN])assert.equal(validateCameraSensitivity(invalid),'normal');
assert.equal(nextCameraSensitivity('normal'),'high');assert.equal(nextCameraSensitivity('high'),'low');assert.equal(nextCameraSensitivity('low'),'normal');
assert.deepEqual(Object.keys(CAMERA_SENSITIVITY_LABEL),['low','normal','high']);
for(const inverted of [true,false])for(const [level,mult] of [['low',.65],['normal',1],['high',1.45]]){
 const sign=inverted?1:-1,c=dragCamera(.2,.35,32,12,inverted,level);
 eq(c.yaw,.2+sign*32*.006*mult);eq(c.pitch,.35+sign*12*.005*mult);
 assert.deepEqual(dragCamera(.2,.35,32,12,inverted),dragCamera(.2,.35,32,12,inverted,'normal'));
 assert.equal(dragCamera(0,.35,0,5000,inverted,level).pitch,inverted?1.02:-.12);
 const one=dragCamera(0,.35,100,20,inverted,level);let split={yaw:0,pitch:.35};
 for(let i=0;i<10;i++)split=dragCamera(split.yaw,split.pitch,10,2,inverted,level);
 eq(one.yaw,split.yaw);eq(one.pitch,split.pitch);
 const contact={id:1,x:10,y:15,dragged:false},camera={yaw:.2,pitch:.35};
 const photo=photoMove(camera,contact,1,42,27,inverted,level);assert.deepEqual(photo.camera,c);
 assert(!photoTap(photo.contact,1));assert(photoTap(photoMove(camera,contact,1,13,16,inverted,level).contact,1));
}
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;
 g.update(dt);const before=JSON.stringify(g);
 for(const level of ['low','normal','high']){const c=dragCamera(g.yaw,g.pitch,40,15,true,level);assert(Number.isFinite(c.yaw+c.pitch));}
 assert.equal(JSON.stringify(g),before);
 // Explicit recenter remains independent of sensitivity.
 let state=beginCameraCenter(.7,.5,g.face),end;
 for(let i=0;i<Math.ceil(.4/dt);i++){end=advanceCameraCenter(state,dt);state=end.next;if(!state)break;}
 assert.equal(end.pitch,.128);assert.equal(end.next,null);
}
console.log('PASS camera three levels, exact existing default, independent inversion, clamp, split-pointer delta, photo drag/tap, invalid preferences, both heroes four rates unchanged');
