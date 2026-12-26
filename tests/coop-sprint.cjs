const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js'),{height}=require(path+'/island.js'),{createCoopRoom,COOP_PROTOCOL,JUMP_MAX_PACE,jumpPoint}=require(path+'/coopRoom.js');
const make=(hero)=>{const g=new Game();g.enemies=[];g.hero=hero;g.x=1.7;g.z=20;g.y=g.supportY=height(g.x,g.z);g.yaw=0;return g;};
let cases=0;
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 const slow=make(hero),toggle=make(hero),shift=make(hero);
 for(const g of [slow,toggle,shift])g.keys.add('KeyW');
 toggle.run=true;shift.keys.add('ShiftLeft');
 for(let i=0;i<Math.ceil(.4/dt);i++)for(const g of [slow,toggle,shift])g.update(dt);
 assert(Math.hypot(toggle.x-1.7,toggle.z-20)>Math.hypot(slow.x-1.7,slow.z-20)+1.2);
 assert(toggle.pace>8.5&&slow.pace<5.3&&Math.abs(toggle.pace-shift.pace)<1e-8);
 assert(Math.abs(toggle.x-shift.x)<1e-8&&Math.abs(toggle.z-shift.z)<1e-8);
 assert(toggle.hp===slow.hp&&toggle.stamina===slow.stamina&&toggle.coins===slow.coins);
 toggle.clear();assert(!toggle.run&&!toggle.keys.size);
 shift.clear();assert(!shift.run&&!shift.keys.size);
 cases++;
}
// Existing protocol host still accepts each player's own ordinary poses, not
// a forged action, and limits committed jumping independently of sprint.
const logs=[[],[]],progress=[];let now=1000,k=0;const room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++k).repeat(48),trainingAi:false,progress:{foeHp:0,relayCompleted:true,survey:2},onProgress:p=>progress.push(p)});
const conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const send=(i,m)=>room.receive(conn[i],JSON.stringify(m));
for(let i=0;i<2;i++){room.open(conn[i]);send(i,{type:'join',version:COOP_PROTOCOL,code:'724851'});}
const own=()=>logs[1].filter(m=>m.type==='state').at(-1).players[0],partner=()=>logs[1].filter(m=>m.type==='state').at(-1).players[1];
const other=structuredClone(partner());
const start={x:-1.7,z:20,y:require(path+'/coopRoom.js').trainingGround(-1.7,20),face:Math.PI,pace:9,menu:false,blocked:false};
send(0,{type:'pose',seq:1,...start});
assert.equal(own().pace,9);assert.deepEqual(partner(),other);
send(0,{type:'jumpStart',seq:1});assert(own().jump);now+=100;room.tick();
const point=jumpPoint(start,start.face,JUMP_MAX_PACE,100);
assert(Math.abs(own().z-point.z)<1e-9&&Math.abs(own().y-point.y)<1e-9&&own().pace<=JUMP_MAX_PACE);
assert.deepEqual(partner(),other);assert.equal(progress.length,0);room.stop();
console.log('PASS',cases,'hero/frame-rate ordinary run toggle/Shift parity, clear neutral and unchanged HP/stamina/coins; host own pace/partner isolation, committed jump still capped and V2 unchanged');
