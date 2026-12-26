const assert=require('node:assert/strict'),{Buffer}=require('node:buffer');
const path=process.argv[2],{WindGeometry}=require(path+'/effects.js'),{height}=require(path+'/island.js');
const bytes=d=>Buffer.from(d.buffer,d.byteOffset,d.byteLength);
let trig=0,refs=0;
const e={id:183,kind:'skill',time:5,x:12,y:height(12,-28),z:-28,angle:.83,combo:4};
const g=new WindGeometry(true),sin=Math.sin,cos=Math.cos;
Math.sin=x=>{trig++;return sin(x)};Math.cos=x=>{trig++;return cos(x)};
try{
 for(let i=0;i<96;i++){const d=g.build(5+i/60,[e]);const s=g.solidData();assert(d.every(Number.isFinite)&&s.every(Number.isFinite));refs+=(d.length+s.length)/7;}
}finally{Math.sin=sin;Math.cos=cos}
assert.equal(refs,465678);assert(trig<73000);
for(const kind of ['skill','slash','burst']){
 e.kind=kind;e.id+=173;e.angle+=.375;e.x+=.1;
 for(const t of [5.15,5.08,5.3,5.46,5.16,6.1]){
  const expected=new WindGeometry();const ed=expected.build(t,[{...e}]);const actual=g.build(t,[e]);assert(bytes(actual).equals(bytes(ed)));assert(bytes(g.solidData()).equals(bytes(expected.solidData())));
 }
}
g.reset();assert(bytes(g.build(5.25,[e])).equals(bytes(new WindGeometry().build(5.25,[{...e}]))));
console.log('PASS deterministic fragment seed reuse, cold/seek/mutated key/reset byte-exact', {trig,refs});
