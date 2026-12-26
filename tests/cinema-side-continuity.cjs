const assert=require('node:assert/strict');
const {mat4,vec4}=require('gl-matrix');
const {height}=require(process.argv[2]+'/island.js');
const {stormShot,ruptureShot,chooseSide}=require(process.argv[2]+'/cinema.js');
const {ultimateCue}=require(process.argv[2]+'/animation.js');
const {lineSpace,WORLD_RETURN}=require(process.argv[2]+'/rift.js');
const angle=(x,z)=>Math.atan2(x,z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function project(shot,p,aspect){
 const h=angle(shot.eye[0]-shot.target[0],shot.eye[2]-shot.target[2]);
 const a=mat4.create(),b=mat4.create();
 mat4.perspective(a,shot.fov,aspect,.075,720);
 mat4.lookAt(b,shot.eye,shot.target,[Math.cos(h)*Math.sin(shot.roll),Math.cos(shot.roll),-Math.sin(h)*Math.sin(shot.roll)]);
 mat4.multiply(a,a,b);
 const q=vec4.transformMat4(vec4.create(),[...p,1],a);
 assert(q[3]>.001,'visible projected point');return [.5+.5*q[0]/q[3],.5+.5*q[1]/q[3]];
}
let total=0,maxDelta=0,minSeam=1;
for(const [x,z] of [[12,-28],[-4,16],[0,0],[-34,-15]])for(const lifted of [0,5])for(let n=0;n<16;n++)for(const side of [-1,1]){
 const p={x,z,y:height(x,z)+lifted,angle:n*Math.PI/8};
 const idle={eye:[x,p.y+5,z+5.25],target:[x,p.y+1.6,z],roll:0,fov:1};
 const before=stormShot(p,WORLD_RETURN-.001,side,ultimateCue(WORLD_RETURN-.001).lift);
 const after=ruptureShot(p,WORLD_RETURN,side,idle);
 const heading=s=>angle(s.eye[0]-x,s.eye[2]-z),jump=Math.abs(wrap(heading(after)-heading(before)));
 maxDelta=Math.max(jump,maxDelta);assert(jump<.48,'no opposing quarter cut');
 const pose=age=>p.angle+ultimateCue(age).weight*(-.15*ultimateCue(age).ready+.76*ultimateCue(age).cut);
 assert.equal(Math.sign(Math.sin(heading(before)-pose(WORLD_RETURN-.001))),side);
 assert.equal(Math.sign(Math.sin(heading(after)-pose(WORLD_RETURN))),side);
 for(const a of [WORLD_RETURN,3.8,4.25,4.5,4.85]){
  const q=ruptureShot(p,a,side,idle);assert(q.eye[1]>=height(q.eye[0],q.eye[2])+.53-1e-6);
  assert.equal(Math.sign(Math.sin(heading(q)-pose(a))),side);
  const P=lineSpace(p).point;for(const aspect of [844/390,640/320]){
   const from=project(q,P(0,0,.42),aspect),to=project(q,P(7.45,0,.42+7.45*.064),aspect);
   assert.equal(Math.sign(from[0]-to[0]),side,'same screen direction of actual incision');
   minSeam=Math.min(minSeam,Math.abs(from[0]-to[0]));
  }
 }
 total++;
}
assert.equal(chooseSide({x:12,z:-28,y:height(12,-28),angle:Math.PI}),1,'established right side retained for demonstration');
console.log(`PASS: same cinematic half-plane and projected cut direction in ${total} headings/elevations/sides; max heading cut ${(maxDelta*180/Math.PI).toFixed(2)}°, min projected incision ${minSeam.toFixed(3)} UV; terrain eye clearance`);
