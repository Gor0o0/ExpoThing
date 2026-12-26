const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {REST_SITES,restSiteNearby}=require(path+'/rest-sites.js');
const {height,wayfarerShelter,restNook,enemySpawns}=require(path+'/island.js');
assert.equal(REST_SITES.length,2);
for(const s of REST_SITES)for(const [x,z] of enemySpawns)assert(Math.hypot(s.x-x,s.z-z)>12+s.r,'whole interaction radius outside ordinary spawn pursuit');
for(const [i,p] of REST_SITES.entries()){
 const y=height(p.x,p.z);assert.equal(restSiteNearby('mainland',p.x,y,p.z),i);
 for(const args of [['islet',p.x,y,p.z],['mainland',p.x,y+1,p.z],['mainland',p.x,y-1,p.z],['mainland',p.x+p.r+1,y,p.z],['mainland',NaN,y,p.z]])assert.equal(restSiteNearby(...args),-1);
}
assert.equal(restSiteNearby('mainland',restNook.x,height(restNook.x,restNook.z),restNook.z),-1,'Miro interaction not reused');
const teaRoute=[[.8,24.4],[REST_SITES[0].x,REST_SITES[0].z]];
const southRoute=[...teaRoute,[.3,29.3],[.2,33.8],[.2,37.4],[wayfarerShelter.x,37.4],[REST_SITES[1].x,REST_SITES[1].z]];
const routes=[teaRoute,southRoute];
function steer(g,x,z,dt,run=true){
 g.run=run;
 for(let i=0;i<Math.ceil(20/dt);i++){
  const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);
  if(d<.23&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}
  g.stickX=dx/d;g.stickY=dz/d;g.update(dt);
 }
 throw Error('unreachable '+JSON.stringify([x,z,g.x,g.z,g.hp,g.air]));
}
const withoutHeal=g=>JSON.stringify({...g,hp:undefined,restAt:undefined});
let tested=0;
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1])for(const [index,route] of routes.entries()){
 const g=new Game();g.riteEnabled=true;g.hero=hero;
 for(const [x,z] of route)steer(g,x,z,dt);
 assert.equal(g.hp,5);assert(!g.canRest&&!g.restAtShelter(),'full healthy party no prompt or change');
 g.hp=2.5;g.hit=g.time;
 assert.equal(g.restSite,index);assert(!g.canRest&&!g.restAtShelter(),'recent damage blocks rest');
 // Default, live world spirits must not converge here while waiting out
 // the real post-hit combat timer. No enemy was removed or altered.
 for(let i=0;i<Math.ceil(12/dt);i++)g.update(dt);
 assert.equal(g.hp,2.5);assert(g.canRest,JSON.stringify({hero,index,dt,x:g.x,z:g.z,y:g.y,blocked:g.partyBlocked,foes:g.enemies.map(e=>({home:[e.homeX,e.homeZ],d:Math.hypot(e.x-g.x,e.z-g.z)}))}));
 g.stamina=42;g.charge=2;g.skillCooldown=1.2;g.heavyCooldown=.7;
 const before=withoutHeal(g);
 assert(g.restAtShelter()&&g.hp===5&&g.restNotice);assert.equal(withoutHeal(g),before,'only HP and receipt may change');
 assert(!g.restAtShelter()&&!g.canRest);
 assert(g.switchHero()&&g.hp===5,'shared pool');
 for(let i=0;i<Math.ceil(2/dt);i++)g.update(dt);assert(!g.restNotice);
 // Ordinary return route remains traversable; the same safe approach,
 // reversed, does not trap the party behind furniture or enemy pursuit.
 for(const [x,z] of [...route].reverse())steer(g,x,z,dt,false);
 steer(g,0,20,dt,false);assert.equal(g.hp,5);
 tested++;
}
for(const [index,p] of REST_SITES.entries())for(const reason of ['pause','air','current','attack','dash','rite','trial','combat trial','wind cache','recent damage','near foe','dead','wrong zone','far','high']){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.x=p.x;g.z=p.z;g.y=height(g.x,g.z);g.hp=3;assert.equal(g.restSite,index);assert(g.canRest,reason+' fixture');
 if(reason==='pause')g.paused=true;
 if(reason==='air')g.air=true;
 if(reason==='current')g.inCurrent=true;
 if(reason==='attack')g.attackLeft=.5;
 if(reason==='dash')g.dashLeft=.2;
 if(reason==='rite')g.rite.phase='domain';
 if(reason==='trial')g.trialStatus='running';
 if(reason==='combat trial')g.combatTrialStatus='running';
 if(reason==='wind cache')g.windCacheUntil=g.time+5;
 if(reason==='recent damage')g.hit=g.time;
 if(reason==='near foe')g.enemies.push({x:g.x+.8,z:g.z,homeX:g.x+.8,homeZ:g.z,hp:3,stun:0,windup:.4,cooldown:0,face:0,flash:-5});
 if(reason==='dead')g.hp=0;
 if(reason==='wrong zone')g.travelZone='islet';
 if(reason==='far')g.x+=4;
 if(reason==='high')g.y+=2;
 const before=JSON.stringify(g);assert(!g.canRest&&!g.restAtShelter(),reason);assert.equal(JSON.stringify(g),before,reason);
}
console.log('PASS actual authored shelter access both heroes/four rates, voluntary shared HP only, no automatic heal or resource/ledger/cooldown/enemy movement, 30 blocked states',tested);
