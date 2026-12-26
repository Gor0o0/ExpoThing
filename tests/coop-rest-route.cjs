'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2],{Game}=require(dir+'/play.js'),{height}=require(dir+'/island.js'),{coopRestSiteAt}=require(dir+'/coopRoom.js');
for(const hero of [0,1])for(const fps of [20,30,60,120]){
 const g=new Game();g.hero=hero;g.enemies=[];g.riteEnabled=false;g.x=0;g.z=17;g.y=height(g.x,g.z);g.supportY=g.y;g.yaw=0;g.hp=2;
 function walk(x,z){
  for(let i=0;i<fps*20;i++){
   const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);
   if(d<.40){g.stickX=g.stickY=0;for(let j=0;j<fps;j++)g.update(1/fps);return true;}
   const force=Math.min(1,Math.max(.45,d*.6));g.stickX=dx/d*force;g.stickY=dz/d*force;g.update(1/fps);
  }return false;
 }
 assert(walk(1.2,25.1),'actual tea route');assert.equal(coopRestSiteAt(g),0);assert.equal(g.hp,2);
 for(const [x,z] of [[-.8,27.8],[-2.8,30.5],[-2.8,33],[-2.75,36.8]])assert(walk(x,z),'actual shelter route');
 assert.equal(coopRestSiteAt(g),1);assert.equal(g.hp,2);assert.equal(g.shoreRecoveryCount,0);
}
console.log('PASS actual Game routes to both verified co-op rest sites, both heroes at four frame rates, no automatic healing or shore recovery');
