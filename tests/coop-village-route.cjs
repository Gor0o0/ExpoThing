'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2],{Game}=require(dir+'/play.js'),{height}=require(dir+'/island.js'),{COOP_VILLAGE_POINTS,coopVillageNear,jumpGround}=require(dir+'/coopRoom.js');
let routes=0;for(const hero of [0,1])for(const fps of [20,30,60,120])for(const [x,z] of COOP_VILLAGE_POINTS){
 const g=new Game();g.hero=hero;g.enemies=[];g.riteEnabled=false;g.x=x;g.z=z;g.y=jumpGround(x,z);g.supportY=height(x,z);g.yaw=0;g.hp=2;
 g.stickY=1;
 for(let i=0;i<fps*10&&coopVillageNear(g);i++)g.update(1/fps);
 g.stickX=g.stickY=0;for(let i=0;i<fps;i++)g.update(1/fps);
 assert(!coopVillageNear(g),'return point must permit walking south outside hub');assert(g.z>33.2);assert.equal(g.hp,2);assert.equal(g.shoreRecoveryCount,0);routes++;
}
console.log('PASS '+routes+' actual Game.update south exit routes from all five village points, both heroes/four frame rates, no automatic heal or shore recovery');
