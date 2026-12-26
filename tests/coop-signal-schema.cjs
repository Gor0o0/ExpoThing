const assert=require('node:assert/strict');
const {parseCoopMessage}=require(process.argv[2]+'/coop.js');
for(const actor of [0,1])for(const signal of [0,1,2,3]){
 const event={type:'partnerSignal',actor,signal};assert.deepEqual(parseCoopMessage(JSON.stringify(event)),event);
 if(process.argv[3])assert.equal(require(process.argv[3]+'/coop.js').parseCoopMessage(JSON.stringify(event)),null,'older parser ignores unknown event');
}
for(const bad of [{actor:0,signal:4},{actor:0,signal:'0'},{actor:2,signal:1},{actor:null,signal:1},{actor:0},{actor:0,signal:1,text:'arbitrary'},{actor:0,signal:1,seq:1}])assert.equal(parseCoopMessage(JSON.stringify({type:'partnerSignal',...bad})),null);
console.log('PASS exact fixed signal host event schema, old parser ignores safely when supplied');
