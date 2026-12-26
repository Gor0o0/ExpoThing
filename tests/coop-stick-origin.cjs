'use strict';
const assert=require('node:assert/strict');
const {CoopTouchContacts}=require('../src/game/coop-touch.ts');
const {touchStickAnchor}=require('../src/game/touch-stick-origin.ts');
for(const mode of ['fixed','relative']){
 const touch=new CoopTouchContacts(),x=40,y=30,centerX=30,centerY=30;
 const anchor=touchStickAnchor(mode,x,y,centerX,centerY);
 const start=touch.beginStick(1,x,y,anchor.x,anchor.y);
 assert.equal(start.kind,'stick');assert.equal(start.y,0);
 if(mode==='relative')assert.equal(start.x,0);else assert(start.x>0);
 assert.equal(touch.move(1,x+42,y).x,1);
 assert.equal(touch.end(1).x,0);
 assert.equal(touch.hasStick(),false);
}
console.log('PASS co-op shared stick origin preference fixed and relative, full travel, release neutral, contact ownership unchanged');
