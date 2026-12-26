const assert=require('node:assert/strict');
const path=process.argv[2],{vertex,fragment}=require(path+'/shaders.js');
const sky=fragment.slice(fragment.indexOf('}else if(mode==1){'),fragment.indexOf('}else if(mode==3){'));
const sea=fragment.slice(fragment.indexOf('float roll=sin(world.z*4.3'),fragment.indexOf('}else if(mode==2){',fragment.indexOf('float roll=sin(world.z*4.3')));
const guard=s=>s.match(/if\(day<1\.\)\{([\s\S]*?)\n   \}/)?.[1];
const skyLegacy=guard(sky),seaLegacy=guard(sea);
assert(skyLegacy&&seaLegacy,'both full-screen legacy paths must be conditionally evaluated');
assert((skyLegacy.match(/smoothstep\(/g)||[]).length===2);
assert((skyLegacy.match(/pow\(/g)||[]).length===1);
assert((seaLegacy.match(/smoothstep\(/g)||[]).length===4);
assert((seaLegacy.match(/mix\(/g)||[]).length===3);
assert(!seaLegacy.includes('float r=')&&!seaLegacy.includes('sin('),'day and switch share all dynamic wave and shoreline inputs');
assert(sky.includes('col=mix(col,clearSky,day);')&&sea.includes('col=mix(col,water,day);'));
assert(sky.includes('if(riteSky.z>.001)')&&sea.includes('correctedCoveShore'));
if(process.argv[3]){
 const old=require(process.argv[3]+'/shaders.js');assert.equal(vertex,old.vertex);
 const noComments=s=>s.replace(/\/\/[^\n]*/g,'').replace(/\s+/g,'');
 const unguard=(s,inner)=>s.replace(/if\(day<1\.\)\{[\s\S]*?\n   \}/,inner);
 // The entire fragment program outside these two palette guards is
 // identical, including sky overlay, coast, streams and final grading.
 const skyStart=fragment.indexOf('}else if(mode==1){'),seaStart=fragment.indexOf('float roll=sin(world.z*4.3'),seaEnd=fragment.indexOf('}else if(mode==2){',seaStart);
 let recovered=fragment.slice(0,skyStart)+unguard(sky,skyLegacy)+fragment.slice(skyStart+sky.length,seaStart)+unguard(sea,seaLegacy)+fragment.slice(seaEnd);
 const dayExpr='float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));';
 recovered=recovered.replace(/(\s*float day=\(1\.-smoothstep\(\.0,\.10,mood\.z\)\)\*\(1\.-smoothstep\(\.12,\.57,mood\.x\)\);)([\s\S]*?)(   if\(day>\.001\)\{)/g,(m,d,body,k)=>{
  if(body.includes('col+=vec3(.94,.77,.53)'))return body+dayExpr+'\n'+k;
  if(body.includes('float w=roll*.52'))return body+dayExpr+'\n'+k;
  return m;
 });
 // In the old ocean, w was before r, not after. They do not depend
 // on each other. Move that pure expression back to verify old source.
 const radial='float r=length(world.xz)+2.*sin(world.x*.31)*sin(world.z*.27);',w='float w=roll*.52+crossWave*.33+ripples*.15;';
 let norm=noComments(recovered),oldNorm=noComments(old.fragment);
 norm=norm.replace(radial.replace(/\s+/g,'')+w.replace(/\s+/g,''),w.replace(/\s+/g,'')+radial.replace(/\s+/g,''));
 assert.equal(norm,oldNorm,'only conditional legacy evaluation and dependency-free ordering changed');
}
const s=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,t)=>a*(1-t)+b*t;
let full=0,partial=0,legacy=0;
for(let i=-20;i<=100;i++)for(let j=-10;j<=65;j++){
 const day=(1-s(0,.1,j*.01))*(1-s(.12,.57,i*.01));
 const base=.5+.4*Math.sin(i+j),modern=.6+.3*Math.cos(i-j),init=.1;
 const expected=day>.001?mix(base,modern,day):base;
 const actual=day>.001?mix(day<1?base:init,modern,day):(day<1?base:init);
 assert.equal(actual,expected);
 if(day===1)full++;else if(day>.001)partial++;else legacy++;
}
assert(full>0&&partial>0&&legacy>0);
console.log('PASS exact shader palette branch equivalence: '+full+' full daylight, '+partial+' partial daylight, '+legacy+' legacy transitions; skipped two smoothsteps+pow in sky, four smoothsteps+three mixes in ocean at full daylight.');
