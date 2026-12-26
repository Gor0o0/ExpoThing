'use strict';
const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {coopBasicGeometry}=require(process.argv[2]+'/coop-basic-visual.js');
const m=new Mesh(),base={serial:1,actor:1,hero:1,step:1,origin:{x:-1.7,y:3.71,z:20},center:{x:0,y:3.935,z:17},angle:2.6,phase:'impact',progress:.25,hit:true};
const shapes=[1,2,3].map(step=>Array.from(coopBasicGeometry(m,[{...base,step}])));
assert(shapes.every(a=>a.length>0&&a.every(Number.isFinite)&&a.length/7<4000));
assert.notDeepEqual(shapes[0],shapes[1]);assert.notDeepEqual(shapes[1],shapes[2]);
const formations=[3,4].map(step=>Array.from(coopBasicGeometry(m,[{...base,hero:0,step,phase:'charge'}])));
assert(formations.every(a=>a.length>0&&a.every(Number.isFinite)&&a.length/7<2000));
assert.notDeepEqual(formations[0],formations[1]);
assert.equal(coopBasicGeometry(m,[]).length,0);
assert.equal(coopBasicGeometry(m,[{...base,hero:0,step:1,phase:'impact'}]).length,0); // existing authored slash only
console.log('PASS distinct bounded Yuki basic overlays '+shapes.map(a=>a.length/7).join('/')+' vertices; Lissa fixed formation outlines '+formations.map(a=>a.length/7).join('/')+'; solo/ordinary melee overlay zero');
