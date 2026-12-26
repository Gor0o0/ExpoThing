'use strict';
const assert=require('node:assert/strict'),dir=process.argv[2],I=require(dir+'/island.js'),{Game}=require(dir+'/play.js');
const {COOP_LOOKOUT,COOP_SOUTH_LOOKOUT:p,coopSouthLookoutNear}=require(dir+'/coopRoom.js'),{coopLookoutGuide}=require(dir+'/coop-lookout.js'),{COOP_EAST_MAP,COOP_EAST_SOUTH_MAP,COOP_EAST_ROUTE,COOP_EAST_SOUTH_ROUTE,coopMapBounds,coopMapPosition,coopEastMapMarkers}=require(dir+'/coop-map.js');
assert.equal(p.x,I.eastCoveSouthView.x);assert.equal(p.z,I.eastCoveSouthView.z);assert.equal(p.y,I.height(p.x,p.z));
let samples=0,minClearance=Infinity,maxYError=0,minHeight=Infinity;
for(let dx=-p.reach;dx<=p.reach+.00001;dx+=.01)for(let dz=-p.reach;dz<=p.reach+.00001;dz+=.01){
 const x=p.x+dx,z=p.z+dz;if(Math.hypot(x-p.x,z-p.z)>p.reach)continue;const y=I.height(x,z);samples++;
 minClearance=Math.min(minClearance,...I.obstacles.map(([a,b,r])=>Math.hypot(x-a,z-b)-r-.32));maxYError=Math.max(maxYError,Math.abs(y-p.y));minHeight=Math.min(minHeight,y);
 assert(I.radius(x,z)<46);assert(coopSouthLookoutNear({x,y,z}));assert(!coopSouthLookoutNear({x,y:y+1,z}));
}
assert(minClearance>.18&&maxYError<.15&&minHeight>1.0,JSON.stringify({minClearance,maxYError,minHeight}));
assert.equal(COOP_EAST_SOUTH_ROUTE,I.eastCoveSouthTrail);assert.equal(coopMapBounds('east'),COOP_EAST_MAP);assert.equal(coopMapBounds('east',true),COOP_EAST_SOUTH_MAP);
assert(coopMapPosition(p,'east').outside);assert.deepEqual(coopMapPosition(p,'east',true),{x:45,z:1.6999999999999993,outside:false});
assert(COOP_EAST_ROUTE.every(([x,z])=>!coopMapPosition({x,z},'east',true).outside));assert(COOP_EAST_SOUTH_ROUTE.every(([x,z])=>!coopMapPosition({x,z},'east',true).outside));
assert.equal(coopMapPosition(COOP_LOOKOUT,'east').z,5);assert.equal(coopMapPosition(COOP_LOOKOUT,'east',true).z,12);
const old={visited:false,ready:[false,false]},done={visited:true,ready:[false,false]},one={visited:false,ready:[true,false]};
assert.equal(coopEastMapMarkers(old,old).length,2);assert.equal(coopEastMapMarkers(done).length,2);assert.equal(coopEastMapMarkers(done,old)[2].state,'По желанию');assert.equal(coopEastMapMarkers(done,one)[2].state,'Ожидает напарника');assert.equal(coopEastMapMarkers(done,done)[2].state,'Посетили вместе');
const returnNorth=I.eastCoveNorthTrail.slice(2,-1).reverse(),route=[...returnNorth,...COOP_EAST_SOUTH_ROUTE];
for(const hero of [0,1])for(const fps of [20,30,60,120]){
 const g=new Game(true);g.hero=hero;g.x=COOP_LOOKOUT.x;g.z=COOP_LOOKOUT.z;g.y=g.supportY=I.height(g.x,g.z);g.yaw=0;
 const prior=JSON.stringify([g.puzzleMask,g.puzzleStarted,g.currency,g.collected]);
 for(const [x,z] of route){let i=0;for(;i<fps*20;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.20)break;g.stickX=dx/d;g.stickY=dz/d;g.update(1/fps);}assert(i<fps*20,`cannot reach ${hero}/${fps} ${x},${z}`);assert.equal(g.hp,5);}
 g.stickX=g.stickY=0;for(let i=0;i<fps;i++)g.update(1/fps);assert(coopSouthLookoutNear(g)&&!g.air&&g.pace<.8);
 assert.equal(JSON.stringify([g.puzzleMask,g.puzzleStarted,g.currency,g.collected]),prior);
}
const own={...p,id:0,connected:true,hp:5,pace:0,menu:false,blocked:false,combat:false,casting:false,striking:false,motion:null,jump:null,prayer:null},peer={...own,id:1};
assert(coopLookoutGuide(old,own,peer,0,true).near);assert(!coopLookoutGuide(old,own,peer,0,false).near);assert(!coopLookoutGuide(old,{...own,y:p.y+1},peer,0,true).near);assert(!coopLookoutGuide(old,own,{...peer,connected:false},0,true).near);assert.equal(coopLookoutGuide(done,own,peer,0,true),null);
console.log('PASS '+samples+' dry southern disk samples clearance '+minClearance.toFixed(3)+'m, y error '+maxYError.toFixed(3)+'m; 8 real north-to-south routes, extended map only after unlock, unchanged north map and solo state');
