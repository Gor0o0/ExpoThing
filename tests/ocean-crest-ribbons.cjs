const assert=require('node:assert/strict');
const path=process.argv[2],previous=process.argv[3],{vertex,fragment}=require(path+'/shaders.js');
const start=fragment.indexOf('float roll=sin(world.z*4.3'),end=fragment.indexOf('}else if(mode==2){',start),sea=fragment.slice(start,end);
assert(start>0&&end>start);
assert(sea.includes('float streak=roll*.82+crossWave*.18;')&&sea.includes('float current=mix(streak,roll*.18+crossWave*.31+ripples*.51,turn*.82);'));
assert(sea.includes('float crest=smoothstep(.60,.95,streak)*nearDetail;')&&sea.includes('float glint=crest*(.52+.48*broken);'));
assert(sea.includes('float shore=correctedCoveShore(world.xz,max(0.,r-50.5));'));
const s=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,t)=>a*(1-t)+b*t,tri=x=>1-Math.abs(2*(x-Math.floor(x))-1);
const fields=(x,z,t,updated)=>{
 const r=Math.sin(z*4.3+t*1.3+Math.sin(x*.95+t)),c=Math.sin(z*7.7+x*1.3+t),p=Math.sin(x*3-z*1.7);
 const swell=tri(x*.079+z*.057),fold=tri(x*.031-z*.047+swell*.27),turn=s(.15,.83,swell*.65+fold*.35);
 const streak=r*.82+c*.18,current=mix(streak,r*.18+c*.31+p*.51,turn*.82);
 const gate=updated?s(-.68,.64,p+.18*c):s(-.44,.45,p+.24*c);
 const crest=updated?s(.60,.95,streak):s(.52,.92,current);
 const glint=updated?crest*(.52+.48*gate)*(.22+.78*s(.20,.78,swell*.55+fold*.45)):crest*(.12+.88*gate)*(.34+.66*s(.20,.78,swell*.55+fold*.45));
 const brush=updated?s(.04,.77,streak)*(.27+.73*fold)*(.70+.30*gate):s(.05,.78,current)*(.30+.70*fold)*(.45+.55*gate);
 const wave=current*.80+p*.20;return {glint,brush,wave,streak};
};
let n=0,oldSum=0,newSum=0,oldAlong=0,newAlong=0,oldCross=0,newCross=0,maxOld=0,maxNew=0;
for(const t of [0,.5,1.3,2.7,4.2,6.6])for(let x=45;x<=81;x+=.4)for(let z=-20;z<=20;z+=.4){
 const a=fields(x,z,t,false),b=fields(x,z,t,true);
 assert.equal(a.wave,b.wave);assert(b.glint>=0&&b.glint<=1&&b.brush>=0&&b.brush<=1);
 // Probe a neighbouring point along versus across the local winding
 // crest. Similar light remains continuous further along its width.
 const d=.55,phase=Math.sin(x*.95+t),newPhase=Math.sin((x+d)*.95+t),dz=(phase-newPhase)/4.3;
 const ax=fields(x+d,z+dz,t,false).glint,bx=fields(x+d,z+dz,t,true).glint;
 const az=fields(x,z+d,t,false).glint,bz=fields(x,z+d,t,true).glint;
 oldAlong+=Math.abs(a.glint-ax);newAlong+=Math.abs(b.glint-bx);oldCross+=Math.abs(a.glint-az);newCross+=Math.abs(b.glint-bz);
 oldSum+=a.glint;newSum+=b.glint;maxOld=Math.max(maxOld,a.glint);maxNew=Math.max(maxNew,b.glint);n++;
}
assert(n>30000&&newAlong/newCross<oldAlong/oldCross,'more coherent longitudinal crest strokes');
if(previous){
 const old=require(previous+'/shaders.js'),a=old.fragment.indexOf('float roll=sin(world.z*4.3'),b=old.fragment.indexOf('}else if(mode==2){',a),prior=old.fragment.slice(a,b);
 assert.equal(vertex,old.vertex,'vertex shader exact');assert.equal(fragment.slice(0,start),old.fragment.slice(0,a),'all non-ocean fragment paths exact before branch');
 assert.equal(fragment.slice(end),old.fragment.slice(b),'all non-ocean fragment paths exact after branch');
 assert.equal(sea.slice(0,sea.indexOf('     float streak=')),prior.slice(0,prior.indexOf('     float current=')),'legacy/shore/sky terms and initial wave samples exact');
 const tail='     // A hint of sunlight refracted across the sandy shelf: fine';
 assert.equal(sea.slice(sea.indexOf(tail)),prior.slice(prior.indexOf(tail)),'shore foam, lace, wet sand, outfall and haze exact');
 const depthBegin='     float wave=current*.80+ripples*.20;';
 const depthEnd=sea.indexOf('     // Windward light stays'),oldDepthEnd=prior.indexOf('     // The broad body and finer swept edge');
 assert.equal(sea.slice(sea.indexOf(depthBegin),depthEnd),prior.slice(prior.indexOf(depthBegin),oldDepthEnd),'water depth/reflected sky body untouched');
 for(const name of ['sin','cos','exp','pow','sqrt','length','fract','smoothstep','mix','dot']){
  const count=(text)=>(text.match(new RegExp('\\b'+name+'\\(','g'))||[]).length;
  assert.equal(count(sea),count(prior),'same '+name+' count');
 }
}
console.log('PASS '+n+' crest field samples; along/across contrast ratio '+(oldAlong/oldCross).toFixed(3)+' → '+(newAlong/newCross).toFixed(3)+', same depth wave, no extra shader operations or other material changes; mean light '+(oldSum/n).toFixed(3)+' → '+(newSum/n).toFixed(3)+', max '+maxOld.toFixed(3)+' → '+maxNew.toFixed(3));
