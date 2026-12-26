const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {photoAllowed,photoLens,stepPhotoZoom,validatePhotoZoom,DEFAULT_PHOTO_ZOOM,PHOTO_ZOOM_LEVELS}=require(path+'/photo-mode.js');
assert.deepEqual(PHOTO_ZOOM_LEVELS,[.75,1,1.25,1.5,2]);
assert.equal(DEFAULT_PHOTO_ZOOM,1);
for(const value of [undefined,null,0,20,'1.5',NaN,Infinity,-1,{},true,1.1])assert.equal(validatePhotoZoom(value),1);
for(let i=0;i<PHOTO_ZOOM_LEVELS.length;i++){
 const z=PHOTO_ZOOM_LEVELS[i];
 assert.equal(validatePhotoZoom(z),z);
 assert.equal(stepPhotoZoom(z,1),PHOTO_ZOOM_LEVELS[Math.min(i+1,4)]);
 assert.equal(stepPhotoZoom(z,-1),PHOTO_ZOOM_LEVELS[Math.max(i-1,0)]);
 assert.equal(stepPhotoZoom(z,0),1);
}
assert.equal(stepPhotoZoom('invalid',1),1.25);
assert.equal(stepPhotoZoom('invalid',-1),.75);
for(const base of [.4,.8,1,1.22,1.5,2.4]){
 assert.equal(photoLens(base,1),base);assert.equal(photoLens(base,undefined),base);
 assert.equal(photoLens(base,999),base,'invalid lens request is a no-op');
 let previous=Infinity;
 for(const z of PHOTO_ZOOM_LEVELS){
  const fov=photoLens(base,z);
  assert(fov>0&&fov<Math.PI&&fov<previous);previous=fov;
  assert(Math.abs(Math.tan(base/2)/Math.tan(fov/2)-z)<1e-12,'exact optical multiplier');
 }
}
for(const base of [NaN,Infinity,0,-1,Math.PI,4])assert(Object.is(photoLens(base,2),base));
for(const hero of [0,1]){
 const g=new Game();g.riteEnabled=true;g.hero=hero;g.paused=true;assert(photoAllowed(g.paused,g.partyBlocked,g.windCacheActive));
 const before=JSON.stringify(g),yaw=g.yaw,pitch=g.pitch;
 let view=DEFAULT_PHOTO_ZOOM;
 for(const d of [1,1,1,1,-1,-1,-1,-1,0]){view=stepPhotoZoom(view,d);photoLens(1.0,view);}
 assert.equal(view,1);assert.equal(g.yaw,yaw);assert.equal(g.pitch,pitch);assert.equal(JSON.stringify(g),before);
}
console.log('PASS photo optical magnification levels/clamps/reset, exact normal lens and 30 FOV ratio checks, no Game/save mutation both heroes');

const {beginPhotoPinch,movePhotoPinch,photoPinchRemaining,photoMove,photoTap}=require(path+'/photo-mode.js');
const first={id:1,x:50,y:80,dragged:false},second={id:2,x:150,y:80};
assert.equal(beginPhotoPinch(first,{...second,id:1},1),null);assert.equal(beginPhotoPinch(first,{...second,x:NaN},1),null);
for(const base of PHOTO_ZOOM_LEVELS){
 let pinch=beginPhotoPinch(first,second,base);assert.equal(movePhotoPinch(pinch,1,50,80).zoom,base);
 assert.equal(movePhotoPinch(pinch,999,0,0),null);assert.equal(movePhotoPinch(pinch,2,Infinity,0),null);
 // Pair translation returns exactly to its base magnification; no accumulation.
 const a=movePhotoPinch(pinch,1,150,180),b=movePhotoPinch(a.pinch,2,250,180);assert.equal(b.zoom,base);
 assert.equal(movePhotoPinch(pinch,2,500,80).zoom,2);assert.equal(movePhotoPinch(pinch,2,55,80).zoom,.75);
 const r=movePhotoPinch(pinch,2,180,80);const survivor=photoPinchRemaining(r.pinch,1);
 assert.deepEqual(survivor,{id:2,x:180,y:80,dragged:true});assert(!photoTap(survivor,2));assert.equal(photoPinchRemaining(r.pinch,999),null);
 const camera={yaw:.25,pitch:.4};const stable=photoMove(camera,survivor,2,180,80,true);assert(!stable.changed);assert.deepEqual(stable.camera,camera);
 const pan=photoMove(camera,survivor,2,200,80,true);assert(pan.changed);assert(Math.abs(pan.camera.yaw-.37)<1e-12);assert.equal(pan.camera.pitch,camera.pitch);
}
let pinch=beginPhotoPinch(first,second,1);let r=movePhotoPinch(pinch,2,175,80);assert.equal(r.zoom,1.25);r=movePhotoPinch(r.pinch,2,200,80);assert.equal(r.zoom,1.5);r=movePhotoPinch(r.pinch,2,250,80);assert.equal(r.zoom,2);r=movePhotoPinch(r.pinch,2,125,80);assert.equal(r.zoom,.75);
console.log('PASS photo pinch quantized optical range, translation no drift, third contact ignored, survivor re-anchored and never toggles chrome; regular pan after release');
