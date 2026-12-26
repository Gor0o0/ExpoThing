const assert=require('node:assert/strict');
const {decodeObjectiveHud,objectivePromptTop}=require(process.argv[2]+'/objective-hud.js');
assert.equal(decodeObjectiveHud(null),true);
assert.equal(decodeObjectiveHud(undefined),true);
assert.equal(decodeObjectiveHud('true'),true);
assert.equal(decodeObjectiveHud('corrupt'),true);
assert.equal(decodeObjectiveHud('false'),false);
for(const top of [14,22,44]){
 assert.equal(objectivePromptTop(top,false,true),top+49);
 assert.equal(objectivePromptTop(top,true,true),top+86);
 assert.equal(objectivePromptTop(top,false,false),top+4);
 assert.equal(objectivePromptTop(top,true,false),top+42);
}
console.log('PASS: opt-in objective HUD preference, migration default, malformed fallback, local interaction layout at both FPS states and safe-area offsets');
