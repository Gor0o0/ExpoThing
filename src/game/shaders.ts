export const vertex = `
attribute vec3 position;
attribute vec3 color;
attribute float wind;
uniform mat4 viewProjection;
uniform mat4 model;
uniform vec3 eye;
uniform float time;
uniform mediump int mode;
varying vec3 tint;
varying vec3 world;

void main(){
 vec3 p=(model*vec4(position,1.)).xyz;
 if(wind>0.0) p.x+=wind*sin(time*2.7+p.x*.72+p.z*1.2);
 world=p;
 float d=distance(eye,p);
 float mist=1.-exp(-.009*max(d-6.,0.));
 vec3 haze=mix(vec3(.48,.79,1.),vec3(.86,.95,1.),smoothstep(38.,161.,d));
 tint=mix(color,haze,mist);
 if(mode==2 && length(p.xz)>174.) tint=color;
 gl_Position=viewProjection*vec4(p,1.);
}`;

export const fragment = `
precision highp float;
uniform vec3 eye;
uniform vec3 hero;
uniform float time;
uniform mediump int mode;
varying vec3 tint;
varying vec3 world;
void main(){
 vec3 col=tint;
 if(mode==1){
   vec3 dir=normalize(world-eye);
   float h=clamp(dir.y,0.,1.);
   col=mix(vec3(.87,.981,1.),vec3(.18,.67,.992),smoothstep(.0,.36,h));
   col=mix(col,vec3(.078,.31,.89),smoothstep(.27,.96,h));
   col+=vec3(.94,.77,.53)*pow(max(0.,dot(dir,normalize(vec3(-.72,.49,-1.)))),18.);
 }else if(mode==3){
   float d=distance(world,eye);
   float w=sin(world.z*4.3+time*1.3+sin(world.x*.95+time))*.52+
    sin(world.z*7.7+world.x*1.3+time)*.33+sin(world.x*3.-world.z*1.7)*.15;
   float r=length(world.xz)+2.*sin(world.x*.31)*sin(world.z*.27);
   col=mix(vec3(.19,.91,.85),vec3(.045,.546,.863),smoothstep(51.,80.,r+w*2.));
   col+=.055*w+smoothstep(.8,.98,w)*.56;
   col=mix(col,vec3(.91,1.,1.),1.-smoothstep(50.7,51.25,r+.34*w));
   col=mix(col,vec3(.78,.93,1.),smoothstep(32.,169.,d));
 }else if(mode==5){
   // Cut away walls and foliage that would block the follow camera.
   vec3 axis=hero+vec3(0.,1.15,0.)-eye;
   float t=dot(world-eye,axis)/dot(axis,axis);
   if(t<.94 && length(world-eye-t*axis)<1.36) discard;
 }else if(mode==4){
   vec2 v=(world.xz-hero.xz-vec2(.13,-.09))*vec2(1.,1.43);
   col=mix(col,col*vec3(.39,.54,.76),1.-smoothstep(.24,.62,length(v)));
 }
 gl_FragColor=vec4(col,1.);
}`;
