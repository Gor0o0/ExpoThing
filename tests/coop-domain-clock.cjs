'use strict';
const assert=require('node:assert/strict');
const {createCoopRoom,COOP_PROTOCOL}=require('../src/game/coopRoom.ts');
function trial(count,{cancel=false,timeout=false,active=false}={}){
 let now=1000,poseSeq=0,peerSeq=0,actionSeq=0,messages=[],peerMessages=[],pos={x:0,y:3.55,z:30},partner={x:-1,y:3.7,z:30};
 let token=0;const room=createCoopRoom({code:'724851',token:()=> (++token+'').padStart(48,'a'),now:()=>now,trainingAi:active});
 const conn={send:raw=>messages.push(JSON.parse(raw)),close:()=>{}},other={send:raw=>peerMessages.push(JSON.parse(raw)),close:()=>{}};
 const send=m=>room.receive(conn,JSON.stringify(m));
 const otherSend=m=>room.receive(other,JSON.stringify(m));
 const latest=()=>messages.filter(m=>m.type==='state').at(-1),own=()=>latest().players[0];
 const pose=menu=>send({type:'pose',seq:++poseSeq,...pos,face:Math.PI,pace:0,menu:!!menu,blocked:false});
 const partnerPose=()=>otherSend({type:'pose',seq:++peerSeq,...partner,face:Math.PI,pace:0,menu:false,blocked:false});
 const action=(type,extra={})=>send({type,seq:++actionSeq,...extra});
 const step=(ms=100)=>{now+=ms;pose();partnerPose();room.tick();};
 room.open(conn);send({type:'join',version:COOP_PROTOCOL,code:'724851'});pose(true);
 action('domainStart');assert.equal(messages.at(-1).reason,'prayer unavailable');
 send({type:'select',hero:1});pose(false);
 room.open(other);otherSend({type:'join',version:COOP_PROTOCOL,code:'724851'});partnerPose();
 action('domainStart');assert.equal(messages.at(-1).reason,'prayer unavailable');
 for(let i=0;i<3;i++){action('attack',{target:0,...pos});assert.equal(own().domainCharge,i+1);for(let n=0;n<12;n++)step();}
 assert.equal(latest().enemy.hp,6);assert.equal(own().prayerGauge,3);
 action('domainStart');assert.equal(messages.at(-1).reason,'ability out of range');
 pos=active?{x:0,y:3.94,z:17.2}:{x:0,y:3.55,z:25};if(active)partner={x:.4,y:3.94,z:17.4};step();
 action('domainStart',{damage:99});assert.equal(messages.at(-1).reason,'invalid prayer intent');
 action('domainStart');assert.equal(own().domainCharge,0);assert.equal(own().prayerGauge,0);
 const initial=own().prayer;assert(initial);assert.equal(initial.mode,'domain');assert.equal(initial.remainingMs,8000);
 action('prayerPick',{color:0});assert.equal(messages.at(-1).reason,'prayer unavailable');
 action('prayerStart');assert.equal(messages.at(-1).reason,'prayer unavailable');
 if(active){
   for(let j=0;j<20;j++)step();
   const strikes=messages.filter(m=>m.type==='enemyStrike');assert(strikes.length>=1);
   assert.equal(own().hp,5);assert(latest().players[1].hp<5);
   assert(strikes.every(e=>e.victims.every(v=>v.id!==0)));assert(strikes.some(e=>e.victims.some(v=>v.id===1)));
   room.stop();return;
 }
 step();step();
 if(cancel){now+=1000;room.tick();assert.equal(own().prayer,null);assert.equal(latest().enemy.hp,6);assert(messages.some(m=>m.type==='prayerEffect'&&m.mode==='domain'&&m.kind==='cancelled'));room.stop();return;}
 for(let i=0;i<count;i++){action('prayerPick',{color:i});assert.equal(own().prayer.picks.length,i+1);assert.equal(latest().enemy.hp,5-i);action('prayerPick',{color:0});assert.equal(messages.at(-1).reason,'prayer unavailable');if(i<count-1){step();step();step();}}
 if(timeout){while(own().prayer)step();}else{step();step();assert(own().prayer);step();}
 assert.equal(own().prayer,null);assert.equal(latest().enemy.hp,Math.max(0,6-count-(3+count)));assert.equal(own().basicCooldown,1200);
 const events=messages.filter(m=>m.type==='prayerEffect'&&m.serial===initial.serial);
 assert.equal(events.length,count+1);assert.equal(events.at(-1).kind,'oath');assert.equal(events.at(-1).mode,'domain');
 assert.deepEqual(events.at(-1).center,initial.center);assert.equal(events.at(-1).damage,Math.min(6-count,3+count));
 room.stop();
}
trial(3);trial(1,{timeout:true});trial(0,{timeout:true});trial(0,{cancel:true});trial(0,{active:true});
console.log('PASS Domain gauge, three choices and Oath, partial/empty timeout, owner-only protection during active shared AI, stale cancellation and strict intent');
