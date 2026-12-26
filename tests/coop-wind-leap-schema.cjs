const assert=require('node:assert/strict');
const path=process.argv[2],{parseCoopMessage}=require(path+'/coop.js'),{createCoopRoom,WIND_PADS,jumpGround}=require(path+'/coopRoom.js');
const old=process.argv[3]?require(process.argv[3]+'/coop.js').parseCoopMessage:null;
let t=1000,k=0;const logs=[[],[]],room=createCoopRoom({code:'724851',now:()=>t,token:()=>String(++k).repeat(48),trainingAi:false,progress:{foeHp:0,relayCompleted:true,survey:2}});
const conns=logs.map(l=>({send:m=>l.push(JSON.parse(m)),close(){}}));
const send=(i,m)=>room.receive(conns[i],JSON.stringify(m));
for(let i=0;i<2;i++){room.open(conns[i]);send(i,{type:'join',version:12,code:'724851'});const p=WIND_PADS[i];send(i,{type:'pose',seq:1,x:p.x,y:jumpGround(p.x,p.z),z:p.z,face:Math.PI,pace:0,menu:false,blocked:false});send(i,{type:'wind',seq:1,pad:i});}
send(0,{type:'windLeap',seq:2});const state=logs[0].filter(m=>m.type==='state').at(-1);assert.deepEqual(state.wind.used,[true,false]);assert(state.players[0].jump.boosted);
const raw=JSON.stringify(state);assert.deepEqual(parseCoopMessage(raw),state);if(old)assert.deepEqual(old(raw),state);
for(const value of [null,false,1,'true']){const bad=structuredClone(state);bad.players[0].jump.boosted=value;assert.equal(parseCoopMessage(JSON.stringify(bad)),null);}
for(const value of [null,[true],[1,false],[true,false,true],{}]){const bad=structuredClone(state);bad.wind.used=value;assert.equal(parseCoopMessage(JSON.stringify(bad)),null);}
const expired=structuredClone(state);expired.wind.openMs=0;assert.equal(parseCoopMessage(JSON.stringify(expired)),null);
const legacy=structuredClone(state);delete legacy.wind.used;delete legacy.players[0].jump.boosted;assert(parseCoopMessage(JSON.stringify(legacy)));
room.stop();console.log('PASS actual host boosted state, strict optional field validation, old protocol12 parser compatibility when supplied, old host state accepted');
