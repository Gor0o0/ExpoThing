const assert=require('node:assert/strict');
const dir=process.argv[2],{Game}=require(dir+'/play.js'),{WindGeometry}=require(dir+'/effects.js'),{height}=require(dir+'/island.js');
for(const balanced of [false,true]){
 const g=new Game();g.enemies=[];g.x=12;g.z=-28;g.y=height(12,-28);g.supportY=g.y;g.face=Math.PI;g.yaw=0;g.skill();const geo=new WindGeometry(true);let n=0,peak=0,burst=new Set();
 for(let i=0;i<150;i++){g.update(1/60);const a=geo.build(g.time,g.fxEvents,1,undefined,undefined,undefined,undefined,undefined,undefined,balanced),solid=geo.solidData();assert(a.every(Number.isFinite)&&solid.every(Number.isFinite));const c=(a.length+solid.length)/7;n+=c;peak=Math.max(c,peak);for(const e of g.fxEvents)if(e.kind==='skillburst')burst.add(e.id);}
 assert.equal(n,balanced?1413684:1630050);assert.equal(peak,balanced?31896:38304);assert.equal(burst.size,1);
}
console.log('PASS exact 150-frame Seal mesh submission budgets in both quality modes; finite and single burst');
