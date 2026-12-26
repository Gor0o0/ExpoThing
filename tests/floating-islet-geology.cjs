const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],previous=process.argv[3];
const A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),W=require(dir+'/wind.js'),{Game}=require(dir+'/play.js');
const p=A.skyIslet,mesh=S.floatingIsletMesh().finish(),wind=W.windPlatforms().finish();
const oldBody=1560,roots=216,body=oldBody+roots,refs=3156;
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
assert.equal(mesh.length,refs*7);assert(mesh.every(Number.isFinite));
assert(bytes(wind.subarray(wind.length-mesh.length)).equals(bytes(mesh)));
const at=i=>Array.from(mesh.subarray(i*7,i*7+3));
const color=i=>Array.from(mesh.subarray(i*7+3,i*7+6));
const bottom=p.y-A.skyIsletDepth,clear=(x,y,z)=>A.platformBodyRadius(p,y)-Math.hypot(x-p.x,z-p.z);
let min=Infinity,samples=0;
for(let i=0;i<refs;i++){
 const [x,y,z]=at(i);assert(y>=bottom-.002&&Math.hypot(x-p.x,z-p.z)<=p.r+.002);assert(color(i).every(c=>c>=0&&c<=1));
 if(y<=p.y+.001)assert(clear(x,y,z)>=-.002);
}
const sampleTriangle=(i)=>{
 const a=at(i),b=at(i+1),c=at(i+2);
 for(let u=0;u<=12;u++)for(let v=0;v<=12-u;v++){
  const point=a.map((d,k)=>d*(1-(u+v)/12)+b[k]*u/12+c[k]*v/12);
  min=Math.min(min,clear(...point));samples++;
 }
};
for(let i=0;i<body;i+=3)sampleTriangle(i);
assert(min>=-.002,`body or root exceeds actual collision profile ${min}`);
// Top platform closure and actual old grass meadow preserved exactly.
for(let i=body;i<body+40*21;i++)assert(Math.abs(at(i)[1]-p.y)<1e-5);
if(previous){
 const oldS=require(previous+'/scenery.js'),oldW=require(previous+'/wind.js'),old=oldS.floatingIsletMesh().finish(),oldWind=oldW.windPlatforms().finish();
 assert.equal(old.length,mesh.length);assert.equal(oldWind.length,wind.length);
 assert(bytes(oldWind.subarray(0,oldWind.length-old.length)).equals(bytes(wind.subarray(0,wind.length-mesh.length))));
 assert(bytes(old.subarray(oldBody*7,(refs-roots)*7)).equals(bytes(mesh.subarray(body*7))),'walkable summit and meadow exact');
 assert(!bytes(old.subarray(0,oldBody*7)).equals(bytes(mesh.subarray(0,oldBody*7))),'real geology change');
}
const route=[{x:0,z:20},{x:-1,z:23},{x:-1,z:8},{x:-.5,z:-12},{x:-7,z:-14},{x:-15,z:-20},A.ridgeApproach];
for(const hero of [0,1])for(const fps of [20,30,60,120]){
 const g=new Game();g.hero=hero;g.run=true;
 const steer=q=>{const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;return d};
 const walk=q=>{for(let i=0;i<fps*10;i++){let d=steer(q);g.update(1/fps);if(d<.25)return true;}return false};
 for(const q of route.slice(1))assert(walk(q),'walk to mill from real spawn');
 let rose=false;
 for(let i=0;i<fps*5;i++){steer(A.millLift);g.update(1/fps);if(g.inCurrent && g.y>A.millLift.top-.1){rose=true;break;}}
 assert(rose,'existing current achieves flight height');
 g.jumpHeld=true;let glided=false;
 for(let i=0;i<fps*7;i++){const d=steer(p);if(d<.25)g.jumpHeld=false;g.update(1/fps);glided||=g.gliding;if(!g.air&&Math.abs(g.y-p.y)<.06&&d<.3)break;}
 assert(glided&&!g.air&&Math.abs(g.y-p.y)<.06&&g.hp===5);
 assert(g.collected&(1<<19)&&g.stamina<99&&g.stamina>60);
 g.stickX=g.stickY=0;g.run=false;for(let i=0;i<fps*2;i++)g.update(1/fps);
 g.jump();g.jumpHeld=true;g.run=true;
 const landing={x:-23.5,z:-17.8};let returnGlided=false;
 for(let i=0;i<fps*10;i++){const d=steer(landing);if(d<.25)g.jumpHeld=false;g.update(1/fps);returnGlided||=g.gliding;if(!g.air&&d<.3)break;}
 assert(returnGlided&&!g.air&&Math.abs(g.y-A.height(g.x,g.z))<.06&&Math.hypot(g.x-landing.x,g.z-landing.z)<.35);
 for(const q of route.slice(0,-1).reverse())assert(walk(q),'return from sky islet to spawn');
 assert(g.hp===5&&!g.shoreRecoveryCount&&Math.hypot(g.x,g.z-20)<.35);
}
console.log('PASS floating-islet geology',refs,'unchanged refs',samples,'sampled points, minimum collision clearance',min,'8 actual return flights')
