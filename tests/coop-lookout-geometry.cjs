'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2],I=require(dir+'/island.js'),{Game}=require(dir+'/play.js'),{COOP_LOOKOUT,coopLookoutNear}=require(dir+'/coopRoom.js'),{coopLookoutGuide}=require(dir+'/coop-lookout.js');
const p=COOP_LOOKOUT;assert.equal(p.x,I.eastCoveNorthView.x);assert.equal(p.z,I.eastCoveNorthView.z);assert.equal(p.y,I.height(p.x,p.z));
let samples=0,minClearance=Infinity,maxYError=0,minHeight=Infinity;
for(let dx=-p.reach;dx<=p.reach+.00001;dx+=.025)for(let dz=-p.reach;dz<=p.reach+.00001;dz+=.025){const x=p.x+dx,z=p.z+dz;if(Math.hypot(x-p.x,z-p.z)>p.reach)continue;const y=I.height(x,z);samples++;minClearance=Math.min(minClearance,...I.obstacles.map(([a,b,r])=>Math.hypot(x-a,z-b)-r));maxYError=Math.max(maxYError,Math.abs(y-p.y));minHeight=Math.min(minHeight,y);assert(I.radius(x,z)<46);assert(coopLookoutNear({x,y,z}));assert(!coopLookoutNear({x,y:y+1,z}));}
assert(minClearance>.32&&maxYError<.13&&minHeight>1.8,JSON.stringify({minClearance,maxYError,minHeight}));
const route=[[0,20],[5,18],[12,17],[20,12],[26,5],[29,-3],...I.eastCoveNorthTrail];
for(const hero of [0,1])for(const fps of [20,30,60,120]){const g=new Game(true);g.hero=hero;g.x=hero?1.7:-1.7;g.z=20;g.y=g.supportY=I.height(g.x,g.z);g.yaw=0;for(const [x,z] of route){let i=0;for(;i<fps*20;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.25)break;g.stickX=dx/d;g.stickY=dz/d;g.update(1/fps);}assert(i<fps*20,`cannot reach ${hero}/${fps} ${x},${z}`);assert.equal(g.hp,5);}g.stickX=g.stickY=0;for(let i=0;i<fps;i++)g.update(1/fps);assert(coopLookoutNear(g)&&!g.air&&g.pace<.8);}
const state={visited:false,ready:[false,false]},own={...p,id:0,connected:true,hp:5,pace:0,menu:false,blocked:false,combat:false,casting:false,striking:false,motion:null,jump:null,prayer:null},peer={...own,id:1};
assert(coopLookoutGuide(state,own,peer,0).near);assert(!coopLookoutGuide(state,{...own,pace:1},peer,0).near);assert(!coopLookoutGuide(state,own,{...peer,connected:false},0).near);assert(!coopLookoutGuide(state,{...own,y:p.y+1},peer,0).near);assert.equal(coopLookoutGuide({...state,visited:true},own,peer,0),null);assert.equal(coopLookoutGuide(null,own,peer,0),null);
console.log(`PASS ${samples} dry disk samples, clearance ${minClearance.toFixed(3)}m, height range ±${maxYError.toFixed(3)}m; 8 actual connected routes both heroes at four game rates, host stage guide`);
