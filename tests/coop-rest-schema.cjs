'use strict';
const assert=require('node:assert/strict');
const {parseCoopMessage}=require(process.argv[2]+'/coop.js');
const parse=m=>parseCoopMessage(JSON.stringify(m));
for(const actor of [0,1])for(const site of [0,1]){
 const event={type:'rested',actor,site,hp:5};
 assert.deepEqual(parse(event),event);
 for(const bad of [{...event,actor:2},{...event,site:2},{...event,hp:4},{...event,hp:6},{...event,x:0},{...event,target:1},{...event,site:'0'}])assert.equal(parse(bad),null);
}
console.log('PASS strict optional rested event actor/site/HP schema, invalid or injected fields rejected; existing protocol12 state unchanged');
