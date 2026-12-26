'use strict';
const assert=require('node:assert/strict'),dir=process.argv[2],{createCoopRoom,COOP_PING_MS,TRAINING_FOE}=require(dir+'/coopRoom.js'),{parseCoopMessage}=require(dir+'/coop.js');
let now=1000,k=0;const logs=[[],[]],writes=[],room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++k).repeat(48),trainingAi:false,progress:{foeHp:0,relayCompleted:false},onProgress:p=>writes.push(p)});const conns=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const send=(i,m)=>room.receive(conns[i],JSON.stringify(m));
const pose=(i,menu=true)=>send(i,{type:'pose',seq:++seq[i],x:TRAINING_FOE.x,y:TRAINING_FOE.y,z:TRAINING_FOE.z,face:0,pace:0,menu,blocked:false});
const seq=[0,0],action=[0,0],intent=(i,type,more)=>send(i,{type,seq:++action[i],...more});
const state=()=>structuredClone(logs[0].filter(m=>m.type==='state').at(-1)),parse=m=>parseCoopMessage(JSON.stringify(m));
const tick=(delta=1001)=>{now+=delta;pose(0);pose(1);room.tick();};
for(let i=0;i<2;i++){room.open(conns[i]);send(i,{type:'join',version:12,code:'724851'});pose(i);}
const baseline=state();assert(baseline.mapInviteDismiss);assert(parse(baseline));
const legacy=structuredClone(baseline);delete legacy.mapInviteDismiss;assert(parse(legacy));for(const bad of [false,null,1,'true',{},[]])assert.equal(parse({...baseline,mapInviteDismiss:bad}),null);
intent(0,'pingMarker',{marker:'training'});intent(1,'pingMarker',{marker:'wind-1'});
const both=state(),a=both.mapOffers[0].serial,b=both.mapOffers[1].serial;
assert(a!==b);assert.equal(both.pings.length,2);assert(parse(both));
// Reject injected targeting/coordinates and invalid/stale serial.
intent(1,'dismissMapInvite',{offer:a,actor:0});assert.equal(logs[1].at(-1).reason,'invalid map invite intent');assert.deepEqual(state(),both);
intent(1,'dismissMapInvite',{offer:0});assert.equal(logs[1].at(-1).reason,'invalid map invite intent');
intent(1,'dismissMapInvite',{offer:b+100});assert.equal(logs[1].at(-1).reason,'map invite unavailable');
pose(1,false);intent(1,'dismissMapInvite',{offer:a});assert.equal(logs[1].at(-1).reason,'map invite unavailable');pose(1);
intent(1,'dismissMapInvite',{offer:a});const afterDecline=state();assert.equal(afterDecline.mapOffers[0],null);assert.deepEqual(afterDecline.mapOffers[1],both.mapOffers[1]);assert.deepEqual(afterDecline.pings,[both.pings[1]]);assert(parse(afterDecline));assert.deepEqual(afterDecline.players,both.players);assert.equal(afterDecline.rendezvous,undefined);assert.deepEqual(logs[1].at(-1),afterDecline);
intent(1,'dismissMapInvite',{offer:b});assert.equal(state().mapOffers,undefined);assert.deepEqual(state().pings,[]);
intent(1,'acceptInvite',{offer:a});assert.equal(logs[1].at(-1).reason,'rendezvous unavailable');
tick();intent(0,'pingMarker',{marker:'rest-0'});const newer=state();assert(newer.mapOffers[0].serial>b);
intent(1,'dismissMapInvite',{offer:a});assert.equal(logs[1].at(-1).reason,'map invite unavailable');assert.deepEqual(state(),newer);
// A normal non-offer ping is unaffected by any stale dismiss.
pose(0,false);intent(0,'ping',{});tick();pose(0,false);intent(0,'ping',{});pose(0);const ordinary=state();assert.equal(ordinary.mapOffers,undefined);assert.equal(ordinary.pings.length,1);
intent(1,'dismissMapInvite',{offer:newer.mapOffers[0].serial});assert.equal(logs[1].at(-1).reason,'map invite unavailable');assert.deepEqual(state(),ordinary);
tick(COOP_PING_MS+1);assert.deepEqual(state().pings,[]);
intent(0,'pingMarker',{marker:'training'});const accepted=state().mapOffers[0].serial;intent(1,'acceptInvite',{offer:accepted});const meet=state();assert(meet.rendezvous);
intent(1,'dismissMapInvite',{offer:accepted});assert.equal(logs[1].at(-1).reason,'map invite unavailable');assert.deepEqual(state(),meet);
// Expired offers cannot be revived by decline.
intent(1,'pingMarker',{marker:'training'});const expiry=state().mapOffers[1].serial;tick(COOP_PING_MS+1);assert.equal(state().mapOffers?.[1]??null,null);intent(0,'dismissMapInvite',{offer:expiry});assert.equal(logs[0].at(-1).reason,'map invite unavailable');assert(state().rendezvous);assert.deepEqual(writes,[]);
room.stop();console.log('PASS map invite dismissal capability and old absence, strict action/menu validation, decline and withdraw independent exact offers, stale/ordinary ping/active meeting safety, expiry and zero writes');
