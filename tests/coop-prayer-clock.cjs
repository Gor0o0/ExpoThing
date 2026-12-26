'use strict';
const assert=require('node:assert/strict');
const {createCoopRoom,COOP_PROTOCOL}=require('../src/game/coopRoom.ts');
function trial(colors,{cancel=false,timeout=false}={}){
 let now=1000,poseSeq=0,actionSeq=0,messages=[],pos={x:0,y:3.55,z:30};
 const room=createCoopRoom({code:'724851',token:()=> 'a'.repeat(48),now:()=>now,trainingAi:false});
 const conn={send:raw=>messages.push(JSON.parse(raw)),close:()=>{}};
 const send=m=>room.receive(conn,JSON.stringify(m));
 const latest=()=>messages.filter(m=>m.type==='state').at(-1),own=()=>latest().players[0];
 const pose=menu=>send({type:'pose',seq:++poseSeq,...pos,face:Math.PI,pace:0,menu:!!menu,blocked:false});
 const action=(type,extra={})=>send({type,seq:++actionSeq,...extra});
 const step=(ms=100)=>{now+=ms;pose();room.tick();};
 room.open(conn);send({type:'join',version:COOP_PROTOCOL,code:'724851'});pose(true);
 action('prayerStart');assert.equal(messages.at(-1).reason,'prayer unavailable');
 send({type:'select',hero:1});pose(false);
 action('prayerStart');assert.equal(messages.at(-1).reason,'prayer unavailable');
 for(let i=0;i<4;i++){action('attack',{target:0,...pos});assert.equal(own().prayerGauge,i+1);for(let n=0;n<12;n++)step();}
 assert.equal(latest().enemy.hp,6);
 action('prayerStart');assert.equal(messages.at(-1).reason,'ability out of range');
 pos={x:0,y:3.55,z:25};step();action('prayerStart');assert.equal(own().prayerGauge,0);
 const initial=own().prayer;assert(initial);assert.equal(initial.remainingMs,5000);
 action('prayerPick',{color:0});assert.equal(messages.at(-1).reason,'prayer unavailable');
 action('prayerPick',{color:0,damage:100});assert.equal(messages.at(-1).reason,'invalid prayer intent');
 action('attack',{target:0,...pos});assert.equal(messages.at(-1).reason,'ability casting');
 step();step();
 if(cancel){now+=1000;room.tick();assert.equal(own().prayer,null);assert.equal(latest().enemy.hp,6);assert(messages.some(m=>m.type==='prayerEffect'&&m.kind==='cancelled'));room.stop();return;}
 for(let i=0;i<colors.length;i++){action('prayerPick',{color:colors[i]});assert.equal(own().prayer.picks.length,i+1);assert.equal(latest().enemy.hp,5-i);assert.equal(own().hp,5);action('prayerPick',{color:0});assert.equal(messages.at(-1).reason,'prayer unavailable');if(i===0){step();step();step();}}
 if(timeout){while(own().prayer)step();}else{step();step();assert(own().prayer);step();}
 assert.equal(own().prayer,null);assert.equal(latest().enemy.hp,6-colors.length-2);assert.equal(own().basicCooldown,1200);
 const events=messages.filter(m=>m.type==='prayerEffect'&&m.serial===initial.serial);
 assert.equal(events.length,colors.length+1);assert.equal(events.at(-1).kind,colors.length===2&&colors[0]===colors[1]?'purity':'chaos');
 assert.deepEqual(events.at(-1).center,initial.center);assert.equal(events.at(-1).damage,2);
 room.stop();
}
trial([1,1]);trial([0,2]);trial([0],{timeout:true});trial([],{cancel:true});
console.log('PASS host Prayer gauge, same/different picks, exact 300ms finish, timeout, stale cancellation and strict intent');
