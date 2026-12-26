const assert=require('node:assert/strict');
const {drawRite,riteTwinBeamCue,riteNormalContactCue}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const side of [-1,1]) for(const len of [.4,6.15,7.65,9.65]){
 let prev=0;for(let i=0;i<100;i++){const c=riteTwinBeamCue(i/100,side,len);assert(c.head>=prev&&c.head<=len+1e-6&&c.tail<=c.head&&c.alpha>=0&&c.alpha<=1);prev=c.head;}
 assert.equal(riteTwinBeamCue(.9,side,len).alpha,0);assert(riteTwinBeamCue(.20,side,len).alpha>.8);
}
const left=riteTwinBeamCue(.1,-1,7.65),right=riteTwinBeamCue(.1,1,7.65);assert(right.head>2&&left.head-right.head<1.4);
for(const beat of [0,1,2]){
 const e={id:5,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'beam',strength:1,beat,caster:[14,3,28]}};
 const start=[.19,.26,.27][beat];assert.equal(riteNormalContactCue(start-.01,beat),0);assert(riteNormalContactCue(start+.06,beat)>.85);assert.equal(riteNormalContactCue(.85,beat),0);
 let peak=0;for(let i=0;i<=85;i++){const m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));peak=Math.max(peak,d.length/7);for(let j=0;j<d.length;j+=7){assert(d[j]>13.0&&d[j]<22.8&&Math.abs(d[j+2]-28)<1.9);}if(i===85)assert.equal(d.length,0);}
 assert(peak>100&&peak<5000,peak);console.log('normal beat',beat,'peak',peak);
}
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:8,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 for(let k=0;k<3;k++){g.attack();g.attack();const f=g.fxEvents.findLast(x=>x.rite?.type==='beam');assert.equal(f.rite.beat,k);assert.equal(f.x,22);assert.equal(f.z,28);assert.equal(target.hp,7-k);for(let i=0;i<Math.ceil(.36*rate);i++)g.update(1/rate);assert.equal(target.hp,7-k);}
}
console.log('PASS synchronized normal twin bolts, fixed remote glints for all three beats; once-only original damage and exact timing at four rates');
