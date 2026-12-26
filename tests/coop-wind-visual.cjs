const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {coopWindGeometry}=require(process.argv[2]+'/coop-wind-visual.js');
const states=[{pads:[null,null],openMs:0},{pads:[0,null],openMs:0},{pads:[1,0],openMs:12000}];
const mesh=new Mesh(),counts=[];
for(const state of states){
 const data=coopWindGeometry(mesh,state,1.3);
 assert(data.length>0&&data.every(Number.isFinite));
 counts.push(data.length/7);
}
assert(counts[0]<counts[1]&&counts[1]<counts[2]&&counts[2]<4000);
console.log('PASS co-op wind visuals distinct finite bounded idle/half/open geometry',counts);
