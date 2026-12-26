'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2];
const {coopSurveyPartner}=require(dir+'/coop-survey-visual.js');
const {SURVEY_POSTS}=require(dir+'/coopRoom.js');
for(const stage of [0,1])for(const id of [0,1]){
  const survey={unlocked:true,stage,ready:[false,false]},p={...SURVEY_POSTS[stage],id,connected:true,hp:5,pace:0,menu:false,blocked:false,combat:false,casting:false,striking:false,motion:null,jump:null,prayer:null};
  const label=(patch)=>coopSurveyPartner(survey,{...p,...patch});
  assert.equal(coopSurveyPartner(survey,null),'не в сети');
  assert.equal(label({connected:false}),'не в сети');
  assert.equal(label({hp:0}),'нужна помощь');
  assert.equal(label({x:p.x+12,z:p.z+5}),'13 м по прямой');
  assert.equal(label({y:p.y+1}),'выше поста');assert.equal(label({y:p.y-1}),'ниже поста');
  assert.equal(label({pace:1.1}),'в движении');
  for(const key of ['menu','blocked','combat','casting','striking','motion','jump','prayer'])assert.equal(label({[key]:true}),'занят',key);
  assert.equal(label({}),'у поста');
  const ready={...survey,ready:survey.ready.map((_,i)=>id===i)};assert.equal(coopSurveyPartner(ready,p),'отметился ✓');
  assert.equal(coopSurveyPartner({...survey,stage:2},p),null);assert.equal(coopSurveyPartner({...survey,unlocked:false},p),null);
  assert.equal(label({x:NaN}),'положение неизвестно');
}
console.log('PASS host snapshot partner distance/reach, vertical separation, movement, busy/downed/disconnected, explicit host mark, locked/completed guide hidden');
