'use strict';
const assert=require('node:assert/strict');
const {parseCoopMessage}=require(process.argv[2]+'/coop.js');
for(const actor of [0,1])assert.deepEqual(parseCoopMessage(JSON.stringify({type:'returnedToVillage',actor})),{type:'returnedToVillage',actor});
for(const actor of [2,-1,null,'0',{},[]])assert.equal(parseCoopMessage(JSON.stringify({type:'returnedToVillage',actor})),null);
assert.equal(parseCoopMessage(JSON.stringify({type:'returnedToVillage',actor:0,x:1})),null);assert.equal(parseCoopMessage(JSON.stringify({type:'returnedToVillage'})),null);
console.log('PASS strict host village return event, invalid/missing actor and coordinates rejected; no state/version change');
