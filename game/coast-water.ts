import { height } from './island';
import { clamp } from './mesh';

// The mainland's radial shore is cheap and generally correct. The
// eastern inlet was carved into actual terrain, though: its old radius
// classified the entire submerged cove as the foam/wet-sand band.
// Derive a compact local shoreline profile once from the same .625m
// triangulated surface used by terrain(), rather than adding a texture,
// mesh or depth pass to the ocean.
function renderedGround(x:number,z:number){
  const a=(x+55)/.625,b=(z+55)/.625,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  const X=i*.625-55,Z=j*.625-55,A=height(X,Z),D=height(X+.625,Z+.625);
  return u>=v?A*(1-u)+height(X+.625,Z)*(u-v)+D*v:A*(1-v)+height(X,Z+.625)*(v-u)+D*u;
}
const knots=[-17.25,-16.25,-15.625,-15,-14.375,-13.75,-12.5,-11.25,-10,-9.375,-8.75,-8.125,-7.5];
const crossing=(z:number)=>{
  let a=40,b=55;
  for(let i=0;i<20;i++){
    const m=(a+b)*.5;
    if(renderedGround(m,z)>0)a=m;else b=m;
  }
  return (a+b)*.5;
};
const xs=knots.map(crossing);
// Smooth the normal's horizontal projection at the joins. Distance and
// foam motion are continuous even where the shore turns sharply.
export const coveShoreProfile=knots.map((z,i)=>{
  const a=Math.max(0,i-1),b=Math.min(knots.length-1,i+1),slope=(xs[b]-xs[a])/(knots[b]-knots[a]);
  return {z,x:xs[i],normal:1/Math.hypot(1,slope)};
});
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function correctedCoveDistance(x:number,z:number,shore:number){
  if(x<=41.8||x>=55.5||z<=knots[0]||z>=knots[knots.length-1])return shore;
  const i=coveShoreProfile.findIndex(p=>z<p.z),a=coveShoreProfile[i-1],b=coveShoreProfile[i],t=(z-a.z)/(b.z-a.z);
  const local=Math.max(0,(x-(a.x+(b.x-a.x)*t))*(a.normal+(b.normal-a.normal)*t));
  const mask=smooth(-17.25,-16,z)*(1-smooth(-8.5,-7.5,z))*smooth(41.8,43,x)*(1-smooth(52.5,55.5,x));
  return shore+(local-shore)*mask;
}
const f=(v:number)=>v.toFixed(5);
// Compile the tiny profile as constants. Only the small east-cove
// region executes the straight-line interpolation; all other ocean
// pixels retain the old radial distance. No per-frame CPU work.
export const coveShoreShader=`
float correctedCoveShore(vec2 p,float shore){
 if(p.x>41.8&&p.x<55.5&&p.y>-17.25&&p.y<-7.5){
  vec2 edge;
  ${coveShoreProfile.slice(1).map((b,i)=>{
    const a=coveShoreProfile[i];
    const cond=i===coveShoreProfile.length-2?'else':`${i?'else ':''}if(p.y<${f(b.z)})`;
    return `${cond} edge=mix(vec2(${f(a.x)},${f(a.normal)}),vec2(${f(b.x)},${f(b.normal)}),(p.y-${f(a.z)})/${f(b.z-a.z)});`.replace(/p\.y--/g,'p.y+');
  }).join('\n  ')}
  float local=max(0.,(p.x-edge.x)*edge.y);
  float mask=smoothstep(-17.25,-16.,p.y)*(1.-smoothstep(-8.5,-7.5,p.y))*smoothstep(41.8,43.,p.x)*(1.-smoothstep(52.5,55.5,p.x));
  return mix(shore,local,mask);
 }
 return shore;
}
`;
