const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {gateCoilSection,gateCoilWind,gateLinkBeat,gateBeat}=require(process.argv[2]+'/duel.js');
const {placement}=require(process.argv[2]+'/placement.js');
for(const angle of [0,.5,1.8,Math.PI])for(const y of [2,12]){
 const e={id:5,kind:'slash',combo:3,time:0,x:3,z:-2,y,angle};
 for(let i=0;i<106;i++){
  const t=i/100,b=gateBeat(t),h=1.95+.19*b.open+.27*Math.sin(t*5.7),P=placement(e).point;
  for(let k=0;k<3;k++){
   let prev=null;
   for(let j=0;j<=20;j++){
    const u=j/20,p=gateCoilSection(e,t,k,u);
    assert([...p.center,...p.inner,...p.outer,p.power,p.width].every(Number.isFinite));
    assert(p.power>=0&&p.power<=1&&p.width>=0&&p.width<=.32);
    if(j===0||j===20){
      const expected=P(b.spread*(u*2-1),h,.27*(u*2-1)*Math.sin(5.1*t));
      assert(Math.hypot(...p.center.map((v,i)=>v-expected[i]))<1e-8);
      assert(p.width<1e-10&&p.power<1e-10);
    }
    if(prev)assert(Math.hypot(...p.center.map((v,i)=>v-prev[i]))<1.6);
    prev=p.center;
   }
  }
  const m=new Mesh();gateCoilWind(m,e,t);
  const d=m.finish();assert(d.every(Number.isFinite)&&d.length/7<=3600);
  if(gateLinkBeat(t).power<.009||t>=1.05)assert.equal(d.length,0);
 }
 const m=new Mesh();gateCoilWind(m,{...e,combo:2},.235);assert.equal(m.finish().length,0);
}
console.log('PASS: three bounded rotating pressure strands join actual gate centers, fade at endpoints and preserve original link timing');
