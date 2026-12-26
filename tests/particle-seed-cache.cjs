const assert=require('node:assert/strict'),{Buffer}=require('node:buffer');
const {WindGeometry}=require(process.argv[2]+'/effects.js'),{height}=require(process.argv[2]+'/island.js');
const bytes=d=>Buffer.from(d.buffer,d.byteOffset,d.byteLength);
let trig=0,refs=0;
const e={id:183,kind:'dash',time:5,x:12,y:height(12,-28),z:-28,angle:.83,combo:3};
const g=new WindGeometry(true),sin=Math.sin,cos=Math.cos;
Math.sin=x=>{trig++;return sin(x)};Math.cos=x=>{trig++;return cos(x)};
try{
 for(let i=0;i<96;i++){const d=g.build(5+i/60,[e]);assert(d.every(Number.isFinite));refs+=d.length/7;}
}finally{Math.sin=sin;Math.cos=cos}
assert.equal(refs,21456);assert(trig<2300,'stable deterministic particle setup should not recalculate every frame');
const mutate=()=>{e.id++;e.angle+=.375;e.kind='heavystrike';e.combo=1;e.x+=.1;};
mutate();
for(const t of [5.15,5.08,5.30,5.46,5.16,6.1]){
 const expected=new WindGeometry().build(t,[{...e}]);const actual=g.build(t,[e]);assert(bytes(actual).equals(bytes(expected)));
}
g.reset();assert(bytes(g.build(5.25,[e])).equals(bytes(new WindGeometry().build(5.25,[{...e}]))));
e.kind='skillburst';e.combo=4;e.angle=-1.52;e.id=183;assert(bytes(g.build(5.3,[e])).equals(bytes(new WindGeometry().build(5.3,[{...e}]))));
console.log('PASS stable particle seed reuse, bounded trig calls, streaming/cold/seek/mutated key/reset byte-exact');
