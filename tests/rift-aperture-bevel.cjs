const assert=require('node:assert/strict');
const path=process.argv[2],{riftApertureProfile,drawRift,riftBeat,RIFT_LIFE}=require(path+'/rift.js'),{Mesh}=require(path+'/mesh.js'),{height}=require(path+'/island.js');
for(let i=0;i<=100;i++){
 const t=i/100,p=riftApertureProfile(t,0),q=riftApertureProfile(t,4);assert(Object.values(p).every(Number.isFinite));assert(p.inner>=.689&&p.inner<=.841&&p.outer>=1.079&&p.outer<=1.136&&p.inset>p.inner&&p.inset<1&&p.depth>=0&&p.depth<=.341&&p.light>=.58&&p.light<=.85);assert(Math.abs(p.light-q.light)<1e-12);
}
assert(riftApertureProfile(.27,0).inner<riftApertureProfile(0,0).inner&&riftApertureProfile(.27,0).outer>riftApertureProfile(0,0).outer);assert(riftApertureProfile(.27,0).depth>.3);assert.notEqual(riftApertureProfile(.27,0).light,riftApertureProfile(.27,1).light);
for(const side of [-1,1])for(const heading of [0,.61,Math.PI,4.7])for(const elevated of [0,6]){
 const e={id:20,kind:'burst',combo:0,time:0,x:-4,z:16,y:height(-4,16)+elevated,angle:heading};
 for(const t of [0,.05,.11,.18,.27,.39,.62,.94,1.3,RIFT_LIFE]){const m=new Mesh(),s=new Mesh();drawRift(m,s,e,t,side);assert(m.finish().every(Number.isFinite)&&s.finish().every(Number.isFinite));if(t===0||t===RIFT_LIFE)assert(!m.finish().length&&!s.finish().length);else assert(m.finish().length/7<45000&&riftBeat(t).front<=26);}
}
console.log('PASS nested aperture unfolds a bounded deep bevel, moving inner highlight and exact burst lifetime, both sides/headings/elevations');
