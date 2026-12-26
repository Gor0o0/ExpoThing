const assert=require('node:assert/strict'),{Buffer}=require('node:buffer');
const libs=[process.argv[2]].map(p=>({R:require(p+'/rift.js'),Mesh:require(p+'/mesh.js').Mesh,I:require(p+'/island.js')}));
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
let frames=0,refs=0,trig=[0],isolated=[0],isolatedRefs=0;
for(const [x,z] of [[-4,16],[-2,-30],[33,12]])for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(const side of [-1,1])for(let i=0;i<83;i++){
 const age=i*.02;
 const outputs=libs.map((l,j)=>{
  const e={id:20+side,kind:'burst',combo:0,time:0,x,z,y:l.I.height(x,z)+elevation,angle},m=new l.Mesh(),s=new l.Mesh(),sin=Math.sin,cos=Math.cos;
  Math.sin=v=>{trig[j]++;return sin(v)};Math.cos=v=>{trig[j]++;return cos(v)};
  try{l.R.drawRift(m,s,e,age,side);return [Buffer.from(bytes(m.finish())),Buffer.from(bytes(s.finish()))]}finally{Math.sin=sin;Math.cos=cos}
 });
 for(let q=0;q<2;q++){assert(outputs[0][q].length%28===0);refs+=outputs[0][q].length/28;}
 frames++;
}
for(const [x,z] of [[-4,16],[33,12]])for(const angle of [0,.61,Math.PI,4.7])for(let i=0;i<70;i++){
 const o=libs.map((l,j)=>{
  const e={id:114,kind:'burst',combo:0,time:0,x,z,y:l.I.height(x,z)+6,angle},m=new l.Mesh(),sin=Math.sin,cos=Math.cos;
  Math.sin=v=>{isolated[j]++;return sin(v)};Math.cos=v=>{isolated[j]++;return cos(v)};
  try{l.R.drawRiftAirWake(m,e,i*.02);l.R.drawFissures(m,e,i*.02);return Buffer.from(bytes(m.finish()));}finally{Math.sin=sin;Math.cos=cos}
 });assert(o[0].length%28===0);isolatedRefs+=o[0].length/28;
}
assert.equal(frames,3984);assert.equal(refs,83384064);assert.equal(isolatedRefs,1401264);assert(trig[0]<25600000&&isolated[0]<216100);console.log('PASS exact bounded ultimate wake and fissure mesh budget', {frames,refs,trig,isolated,isolatedRefs});
