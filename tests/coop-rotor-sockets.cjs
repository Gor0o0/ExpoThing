'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const WebSocket=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {ROOM_ROTORS,rotorGround}=require('../src/game/coopRoom.ts');

async function exercise(){
  const writes=[];
  const session={record:()=>({progress:{foeHp:0,relayCompleted:true,survey:2}}),persist:p=>{writes.push(p);return true;},close(){}};
  const h=startHost({port:0,code:'724851',saveSession:session});
  await once(h.server,'listening');
  const devices=[];
  async function client(token){
    const ws=new WebSocket('ws://127.0.0.1:'+h.server.address().port),inbox=[];
    devices.push(ws);
    ws.on('message',data=>inbox.push(JSON.parse(data.toString())));
    await once(ws,'open');
    const send=m=>ws.send(JSON.stringify(m));
    const wait=async fn=>{
      for(let i=0;i<500;i++){
        const reply=inbox.find(fn);
        if(reply)return reply;
        await delay(10);
      }
      throw Error('no reply: '+JSON.stringify(inbox.slice(-2)));
    };
    send({type:'join',version:12,code:'724851',...(token?{token}:{})});
    const welcome=await wait(m=>m.type==='welcome');
    let seq=0;
    function move(i){
      const {x}=ROOM_ROTORS[i],z=-3.5;
      send({type:'pose',seq:++seq,x,z,y:rotorGround(i,x,z),face:Math.PI,pace:0,menu:false,blocked:false});
    }
    return {ws,send,move,wait,welcome};
  }
  try{
    const a=await client(),b=await client();
    assert.equal(a.welcome.id,0);assert.equal(b.welcome.id,1);
    // Each owner can operate either mechanism. The actor is socket-derived.
    a.move(1);b.move(0);
    await a.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.x===18.5));
    a.send({type:'rotor',index:1,actor:1,seq:1});
    await a.wait(m=>m.type==='error'&&m.reason==='invalid rotor intent');
    b.send({type:'rotor',index:0,seq:1});
    const first=await a.wait(m=>m.type==='state'&&m.rotors?.[0]);
    assert.deepEqual(first.rotors.map(r=>r?.actor??null),[1,null]);
    await delay(80);a.move(1);a.send({type:'rotor',index:1,seq:2});
    const last=await b.wait(m=>m.type==='state'&&m.rotors?.[1]);
    assert.deepEqual(last.rotors.map(r=>r.actor),[1,0]);
    assert.deepEqual(await a.wait(m=>m.revision===last.revision),last);
    assert(last.rotors[0].ageMs>last.rotors[1].ageMs);
    b.ws.close();await once(b.ws,'close');
    await a.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&!p.connected));
    const c=await client(b.welcome.token);
    const resumed=await c.wait(m=>m.type==='state'&&m.rotors?.[1]);
    assert.deepEqual(resumed.rotors.map(r=>r.actor),[1,0]);
    assert(resumed.rotors[0].ageMs>=last.rotors[0].ageMs);
    assert.deepEqual(writes,[]);
    console.log('PASS two independent sockets, cross-slot activations, shared revision, reconnect with host ages, no writes');
  }finally{
    for(const d of devices)d.terminate();
    await h.close();
  }
}
exercise().catch(e=>{console.error(e);process.exitCode=1;});
