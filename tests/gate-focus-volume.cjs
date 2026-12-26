const assert=require('node:assert/strict');
const dir=process.argv[2];
const {gateFocusShape,gateFocus,gateFocusBeat}=require(dir+'/duel.js');
const {Mesh}=require(dir+'/mesh.js');
const {placement}=require(dir+'/placement.js');
const open=gateFocusShape(.19),returning=gateFocusShape(.48);
assert(open.width/open.height>1.8);assert(returning.width/returning.height<1.1);
assert(open.depth>.6&&returning.depth>.6);
for(const angle of [0,.65,1.9,Math.PI])for(const y of [2,12]){
  const e={id:5,kind:'slash',combo:3,time:0,x:3,z:-2,y,angle},P=placement(e).point;
  for(let i=-1;i<=116;i++){
    const t=i/100,f=gateFocusShape(t);assert(Object.values(f).every(Number.isFinite));
    assert.equal(f.power,gateFocusBeat(t).power);
    assert(f.depth>=.38&&f.depth<1&&f.width>=.8&&f.width<3&&f.height>.65&&f.height<2);
    const mesh=new Mesh();gateFocus(mesh,e,t,2.1);const data=mesh.finish();
    assert(data.every(Number.isFinite));
    if(f.power<.008){assert.equal(data.length,0);continue;}
    assert(data.length>0&&data.length/7<=696);
    const c=Math.cos(f.twist),s=Math.sin(f.twist),front=P(-s*f.depth,2.1,-c*f.depth-.08),back=P(s*f.depth,2.1,c*f.depth-.08);
    for(const point of [front,back]){let found=false;for(let j=0;j<data.length;j+=7)if(Math.hypot(data[j]-point[0],data[j+1]-point[1],data[j+2]-point[2])<1e-5)found=true;assert(found);}
  }
  const m=new Mesh();gateFocus(m,{...e,combo:2},.19,2.1);assert.equal(m.finish().length,0);
}
console.log('PASS: third stroke focusing crystal stretches with transit and contracts vertically at return; actual front/back facets, identical activation and mesh budget');
