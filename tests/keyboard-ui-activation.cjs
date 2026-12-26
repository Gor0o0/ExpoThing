const assert=require('node:assert/strict');
const {uiOwnsSpace,menuBackCommand}=require(process.argv[2]+'/keyboard-ui-activation.js');
let calls=0;
const control={closest:selector=>{calls++;assert(selector.includes('button')&&selector.includes('[role="switch"]')&&selector.includes('input'));return {nodeName:'BUTTON'};}};
const surface={closest:()=>null};
assert(uiOwnsSpace('Space',false,control));assert.equal(calls,1);
assert(!uiOwnsSpace('Space',false,surface));assert(!uiOwnsSpace('Space',false,null));assert(!uiOwnsSpace('Space',false,{}));
assert(uiOwnsSpace('Space',true,surface));assert(uiOwnsSpace('Space',true,null));
for(const key of ['Enter','KeyF','KeyM','KeyJ','Escape','ArrowUp','KeyE'])assert(!uiOwnsSpace(key,true,control));
assert.equal(calls,1);
console.log('PASS focused native/ARIA activation owns Space, game/body still jumps, consumed event respected, all other shortcuts unchanged');

// A single long Escape can close only the top modal. Every browser repeat
// is consumed until a fresh physical press arrives.
for(const key of ['Enter','Space','KeyM','KeyJ','Backspace'])for(const repeat of [true,false])for(const hasBack of [true,false])assert.equal(menuBackCommand(key,repeat,hasBack),'ignore');
assert.equal(menuBackCommand('Escape',false,true),'back');assert.equal(menuBackCommand('Escape',true,true),'consume');
for(const repeat of [true,false])assert.equal(menuBackCommand('Escape',repeat,false),'ignore');
let depth=2;for(const repeat of [false,true,true,true,true]){if(menuBackCommand('Escape',repeat,depth>0)==='back')depth--;}assert.equal(depth,1);if(menuBackCommand('Escape',false,depth>0)==='back')depth--;assert.equal(depth,0);
console.log('PASS held Escape dismisses one main-menu layer; release and repress navigates the next');
