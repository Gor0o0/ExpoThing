const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {dragCamera,validateCameraVertical,nextCameraVertical,verticalInversion,DEFAULT_CAMERA_VERTICAL,CAMERA_VERTICAL_LABEL}=require(path+'/camera-input.js');
const {photoMove,photoTap}=require(path+'/photo-mode.js');
const eq=(a,b)=>assert(Math.abs(a-b)<1e-10,[a,b]);
assert.equal(DEFAULT_CAMERA_VERTICAL,'linked');assert.deepEqual(Object.keys(CAMERA_VERTICAL_LABEL),['linked','inverted','normal']);
for(const raw of [undefined,null,'broken',true,false,0,{},[],NaN])assert.equal(validateCameraVertical(raw),'linked');
assert.equal(nextCameraVertical('linked'),'inverted');assert.equal(nextCameraVertical('inverted'),'normal');assert.equal(nextCameraVertical('normal'),'linked');
for(const horizontal of [false,true])for(const mode of ['linked','inverted','normal'])for(const [level,mult] of [['low',.65],['normal',1],['high',1.45]]){
 const xSign=horizontal?1:-1,ySign=(mode==='linked'?horizontal:mode==='inverted')?1:-1;
 assert.equal(verticalInversion(horizontal,mode),ySign===1);
 const result=dragCamera(.2,.35,32,12,horizontal,level,mode);
 eq(result.yaw,.2+xSign*32*.006*mult);eq(result.pitch,.35+ySign*12*.005*mult);
 if(mode==='linked')assert.deepEqual(result,dragCamera(.2,.35,32,12,horizontal,level));
 assert.deepEqual(result,photoMove({yaw:.2,pitch:.35},{id:1,x:10,y:15,dragged:false},1,42,27,horizontal,level,mode).camera);
 const small=photoMove({yaw:0,pitch:.2},{id:1,x:0,y:0,dragged:false},1,1,1,horizontal,level,mode);assert(photoTap(small.contact,1));
 assert.equal(dragCamera(0,.35,0,5000,horizontal,level,mode).pitch,ySign===1?1.02:-.12);
 let split={yaw:.2,pitch:.35};for(let i=0;i<4;i++)split=dragCamera(split.yaw,split.pitch,8,3,horizontal,level,mode);eq(split.yaw,result.yaw);eq(split.pitch,result.pitch);
}
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.riteEnabled=true;g.hero=hero;g.update(dt);const before=JSON.stringify(g);
 for(const horizontal of [true,false])for(const mode of ['linked','inverted','normal'])assert(Number.isFinite(dragCamera(g.yaw,g.pitch,40,15,horizontal,'normal',mode).yaw));
 assert.equal(JSON.stringify(g),before);
}
console.log('PASS 18 independent axis/sensitivity combinations, old defaults exact, corrupt fallback, photo drag/slop/clamp, both heroes four rates unchanged');
