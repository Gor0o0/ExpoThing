'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2];const {coopSurveyGuide,coopSurveyGeometry}=require(dir+'/coop-survey-visual.js');
const {SURVEY_POSTS,surveyPostNear,SURVEY_REACH}=require(dir+'/coopRoom.js');
const {height,observationPosts,observationTrail,obstacles}=require(dir+'/island.js'),{Mesh}=require(dir+'/mesh.js'),{Game}=require(dir+'/play.js');
const locked={unlocked:false,stage:0,ready:[false,false]},done={unlocked:true,stage:2,ready:[false,false]};
assert.equal(coopSurveyGuide(locked,{x:0,y:0,z:0,pace:0},0),null);assert.equal(coopSurveyGuide(done,{x:0,y:0,z:0,pace:0},0),null);
assert.equal(coopSurveyGeometry(new Mesh(),locked,0).length,0);assert.equal(coopSurveyGeometry(new Mesh(),done,0).length,0);
for(let stage=0;stage<2;stage++){
 const post=SURVEY_POSTS[stage];assert.equal(post.x,observationPosts[stage].x);assert.equal(post.z,observationPosts[stage].z);assert(Math.abs(post.y-height(post.x,post.z))<1e-8);
 assert(obstacles.every(([x,z,r])=>Math.hypot(post.x-x,post.z-z)>r+.32));
 const active={unlocked:true,stage,ready:[false,false]},near={...post,pace:0};
 assert(surveyPostNear(near,stage));assert(!surveyPostNear({...near,y:near.y+1},stage));assert(!surveyPostNear({...near,x:near.x+SURVEY_REACH+.01},stage));
 assert(coopSurveyGuide(active,near,0).near);assert(!coopSurveyGuide(active,{...near,pace:1.5},0).near);
 const distant=coopSurveyGuide(active,{...near,z:near.z-5},0);assert.equal(distant.arrow,'↓');assert.equal(distant.distance,5);
 assert.equal(coopSurveyGuide(active,{...near,z:near.z-5},Math.PI).arrow,'↑');
 const m=new Mesh(),a=coopSurveyGeometry(m,active,0).slice(),b=coopSurveyGeometry(m,{...active,ready:[true,false]},1);
 assert(a.length>0&&a.length<6000&&a.every(Number.isFinite));assert.equal(a.length,b.length);assert.notDeepEqual(a,b);
}
for(const hero of [0,1])for(const fps of [20,30,60,120]){
 const g=new Game();g.hero=hero;g.enemies=[];g.riteEnabled=false;g.x=hero?1.7:-1.7;g.z=20;g.y=height(g.x,g.z);g.supportY=g.y;g.yaw=0;
 const walk=q=>{for(let i=0;i<fps*10;i++){const dx=q.x-g.x,dz=q.z-g.z,d=Math.hypot(dx,dz);g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);if(d<.25)return true;}return false};
 const stop=()=>{g.stickX=g.stickY=0;for(let i=0;i<fps;i++)g.update(1/fps);};
 for(const q of [{x:0,z:20},{x:-2.6,z:25.6},{x:-4,z:30.5},...observationTrail.map(([x,z])=>({x,z}))]){
  assert(walk(q),'actual walk route from co-op spawn to '+JSON.stringify(q));for(let i=0;i<2;i++)if(q.x===SURVEY_POSTS[i].x&&q.z===SURVEY_POSTS[i].z){stop();assert(surveyPostNear(g,i)&&g.pace<1);}
 }
 assert.equal(g.hp,5);
}
console.log('PASS actual western meadow post locations and route from both co-op spawns at 4 frame rates; bounded host reach and guide yaw; finite cached marker; no marker in locked/complete states');
