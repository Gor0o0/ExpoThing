'use strict';
const assert=require('node:assert/strict');
const {beginCoopReconnect,nextCoopReconnect,sameCoopTicket,welcomeMatchesTicket,COOP_RECONNECT_WINDOW_MS}=require('../src/game/coop-reconnect.ts');
const t={address:'192.168.1.2:8765',url:'ws://192.168.1.2:8765',code:'724851',token:'a'.repeat(48),id:1,deadline:0,attempts:0};
let now=1000,current=beginCoopReconnect(t,now);assert.equal(current.deadline,now+COOP_RECONNECT_WINDOW_MS);
assert.equal(beginCoopReconnect(current,now+1000),current,'Do not extend host reservation on retry');
for(const delay of [450,850,1600,2400]){const plan=nextCoopReconnect(current,now);assert(plan);assert.equal(plan.delay,delay);assert.equal(plan.attempt.token,t.token);assert.equal(plan.attempt.id,t.id);assert.equal(plan.attempt.url,t.url);assert.equal(plan.attempt.code,t.code);assert.equal(plan.attempt.deadline,current.deadline);now+=delay+100;current=plan.attempt;}
assert.equal(nextCoopReconnect(current,now),null);assert.equal(nextCoopReconnect({...current,attempts:0},current.deadline),null);assert.equal(nextCoopReconnect({...current,attempts:0},current.deadline-400),null);
const immediate=nextCoopReconnect({...current,attempts:0},current.deadline-100,true);assert.equal(immediate.delay,0);assert.equal(immediate.timeout,100);
assert(sameCoopTicket(t,t.url,t.code));assert(!sameCoopTicket(t,t.url,'111111'));assert(!sameCoopTicket(t,'ws://192.168.1.3:8765',t.code));
assert(welcomeMatchesTicket(t,{token:t.token,id:1}));assert(!welcomeMatchesTicket(t,{token:t.token,id:0}));assert(!welcomeMatchesTicket(t,{token:'b'.repeat(48),id:1}));
console.log('PASS bounded retry backoff/deadline, immediate retry, exact endpoint/code/token/slot identity, no deadline extension or automatic fresh seat');
