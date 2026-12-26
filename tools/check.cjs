const fs=require('fs'),vm=require('vm');
vm.runInThisContext(fs.readFileSync('project/runtime.wind','utf8'),{filename:'runtime.wind'});
function step(keys=[],extra={}){const f=JSON.parse(windStep(JSON.stringify({keys,dt:.05,...extra})));for(let i=0;i<f.geo.length;i++)windStep('#'+i);if(f.events.length)console.log(f.t.toFixed(2),f.hero,f.phase,...f.events.map(e=>e.slice(0,4).join('/')));return f;}
function ticks(n){let f;while(n-->0)f=step();return f;}
let f=step([], {reset:true});console.log(f.st,f.region,f.markers.length,f.journal.length);
for(let i=0;i<4;i++){step(['attack','-attack']);ticks(9);}
step(['skill0']);ticks(32);step(['swap']);ticks(3);
for(let i=0;i<4;i++){step(['attack','-attack']);ticks(7);}
step(['ult']);ticks(4);
for(const i of [0,1,2]){step(['skill'+i]);ticks(9);}
f=ticks(65);console.log(f.hero,f.phase,f.meta.stage,f.charge);
