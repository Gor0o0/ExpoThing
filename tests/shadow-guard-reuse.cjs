const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const libs=[process.argv[2]].map(p=>({D:require(p+'/dive.js'),Mesh:require(p+'/mesh.js').Mesh,I:require(p+'/island.js')}));
const b=d=>Buffer.from(d.buffer,d.byteOffset,d.byteLength);
let frames=0,refs=0,trig=[0],by={};
for(const kind of ['descent','idle','charge','departure'])for(const [x,z] of [[-2,-30],[12,-28],[35,14]])for(const variant of [0,1,2]){
 const N=kind==='descent'?79:kind==='idle'?181:80;
 for(let i=0;i<N;i++){
  const age=kind==='descent'?i/120:kind==='idle'?i*.05:kind==='charge'?.40+i/90:2+i/60;
  const before=trig.slice();
  const out=libs.map((l,j)=>{
   const m=new l.Mesh(),e={id:23,kind:kind==='descent'?'skill':'shadow',time:4,x,z,y:l.I.height(x,z),angle:.361,combo:3,variant},s=Math.sin,c=Math.cos;
   Math.sin=v=>{trig[j]++;return s(v)};Math.cos=v=>{trig[j]++;return c(v)};
   try{
    if(kind==='descent')l.D.incomingSealBlade(m,e,4+age,i%2===0);
    else l.D.shadowSword(m,e,4+age,kind==='charge'?{age:.1+i/150,x:x+1,z:z-2}:undefined,kind==='departure'?{opacity:.64,lift:1.75,lean:.38,heading:1.04}:undefined);
    return Buffer.from(b(m.finish()));
   }finally{Math.sin=s;Math.cos=c}
  });
  assert(out[0].length%28===0,{kind,variant,i,x,z});
  const floats=new Float32Array(out[0].buffer,out[0].byteOffset,out[0].length/4);assert(floats.every(Number.isFinite));
  frames++;refs+=out[0].length/28;
  const t=by[kind]??=[0];for(let j=0;j<1;j++)t[j]+=trig[j]-before[j];
 }
}
assert.equal(frames,3780);assert.equal(refs,6235416);assert(trig[0]<390000);console.log('PASS spectral sword guard, idle, charge and departure geometry budget', {frames,refs,trig,by});
