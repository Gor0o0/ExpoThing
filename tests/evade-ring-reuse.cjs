const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {Buffer}=require('node:buffer');
const {WindGeometry}=require(process.argv[2]+'/effects.js');
const {height}=require(process.argv[2]+'/island.js');
for(const balanced of [false,true]){
 const hash=crypto.createHash('sha256');let trig=0,refs=0;
 const sin=Math.sin,cos=Math.cos;
 Math.sin=x=>{trig++;return sin(x)};Math.cos=x=>{trig++;return cos(x)};
 try{
  for(const [x,z,up] of [[12,-28,0],[64.4,-29.3,0],[-26,-58.8,0],[4,-6,6]])for(const angle of [0,.83,Math.PI,-1.62]){
   const e={id:183,kind:'perfectdodge',time:5,x,y:height(x,z)+up,z,angle,combo:0};
   for(let i=0;i<70;i++){
    const g=new WindGeometry(),d=g.build(5+i/60,[e],1,undefined,undefined,undefined,undefined,undefined,undefined,balanced);
    assert(d.every(Number.isFinite));refs+=d.length/7;
    hash.update(Buffer.from(d.buffer,d.byteOffset,d.byteLength));
    const solid=g.solidData();hash.update(Buffer.from(solid.buffer,solid.byteOffset,solid.byteLength));
    if(i/60>=.58)assert.equal(d.length,0);
   }
  }
 }finally{Math.sin=sin;Math.cos=cos}
 assert.equal(refs,4778880);assert(trig<160000,'evade ring endpoints and angular lattice must be reused');
 assert.equal(hash.digest('hex'),'ca8935d9280074ad5569f83181cf013a148dcd7b5943d2847948d85f8ea83b99');
}
console.log('PASS: perfect evade ring exact meshes, all angles and elevations, both qualities, retained lifetime and reduced trigonometry');
