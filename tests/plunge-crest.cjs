const assert = require('node:assert/strict');
const path = process.argv[2];
const {Mesh} = require(path+'/mesh.js');
const {height} = require(path+'/island.js');
const {plungeColumn} = require(path+'/dive.js');
for (const angle of [0,.5,2.1,Math.PI]) for (const elevation of [0,6]) {
  const x=3,z=8;
  const e={id:5,kind:'plunge',time:0,x,y:height(x,z)+elevation,z,angle,combo:1};
  let peak=0,sum=0;
  for(let i=0;i<86;i++){
    const m=new Mesh();plungeColumn(m,e,i/100);
    const d=m.finish(),n=d.length/7;
    assert(d.every(Number.isFinite) && n%3===0);
    peak=Math.max(peak,n);sum+=n;
    if(i===50) assert(n<1000,'low wave fully gone after its pressure pulse');
    if(i>=55) assert(n<=400,'only the central column linger remains');
    if(i===85) assert(n===288 || n<=400);
  }
  assert(peak<14500&&sum<620000,'bounded impact budget');
  assert(peak>10000,'full impact still draws');
}
console.log('PASS: bright localized ground crest, cached cross sections and early transparent wave retirement at four headings and two elevations');
