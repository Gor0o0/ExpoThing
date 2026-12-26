shader_type canvas_item;
render_mode unshaded, blend_disabled;
uniform sampler2D layer : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform float domain;
uniform float release;
uniform bool economy;
varying vec2 uv;
void vertex(){uv=vec2(UV.x,1.0-UV.y);}
uniform vec2 texel;
uniform vec2 focus;
uniform vec4 actor;
uniform vec2 waveCenter;
uniform vec2 wave;
uniform float aspect;
uniform float bloom;
uniform float radialBlur;
uniform float flash;
uniform float chroma;
uniform float vignette;
uniform float cinema;
uniform float sequence;
uniform float riteTint;
uniform float lowMotion;
uniform vec2 cutA;
uniform vec2 cutB;
uniform float cutPower;
uniform vec4 boxA;
uniform vec4 boxB;
uniform vec2 boxCenter;
uniform float boxPower;
float cross2(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
float segmentDistance(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),0.000001),0.0,1.0));}
vec2 safeUV(vec2 p){return clamp(p,texel*0.5,vec2(1.0)-texel*0.5);}
vec3 sampleScene(vec2 p){return textureLod(layer,safeUV(vec2(p.x,1.0-p.y)),0.0).rgb;}
float inkStroke(vec2 p,float duration,float handedness){
 p.x*=handedness;
 float entry=smoothstep(0.0,0.28,duration);
 float sweep=smoothstep(0.055,0.74,duration);
 float collapse=smoothstep(0.49,0.81,duration);
 float epsilon=max(0.0006,texel.y*0.87);
 float entrySoft=epsilon*(1.0+1.8*(1.0-entry));
 float axis=-0.82+0.06*entry+0.18*sweep;
 vec2 dir=vec2(sin(axis),cos(axis));
 float reach=dot(p,dir),side=dot(p,vec2(dir.y,-dir.x));
 float width=max(0.0,reach)*(0.22+0.31*(1.0-smoothstep(0.0,0.30,duration)));
 float outer=width*(1.0+0.082*sin(reach*27.0+duration*17.0)+0.018*sin(reach*117.0));
 float wedge=(1.0-smoothstep(outer,outer+epsilon,abs(side)))*step(0.0,reach);
 float notch=abs(side+0.58*width)-0.052*width;
 wedge*=smoothstep(-epsilon,epsilon,notch);
 float bladeLine=abs(side-width*1.41)-0.022*width;
 wedge=max(wedge,(1.0-smoothstep(-epsilon,epsilon,bladeLine))*step(0.0,reach));
 float crescent=0.0;
 for(int i=0;i<3;i++){
   float fi=float(i);
   float sx=p.x+0.27-0.08*fi;
   float sy=p.y+0.08-0.69*sweep;
   vec2 arc=vec2(sx*0.79-sy*0.36,sx*0.46+sy*1.33);
   float rad=length(arc);
   float dist=abs(rad-(0.63+0.055*fi+0.16*sweep));
   float widthArc=(i==0?0.104:0.009)*(0.15+0.85*smoothstep(-0.52,0.40,-arc.x));
   float mark=1.0-smoothstep(widthArc,widthArc+epsilon,dist);
   crescent=max(crescent,mark*smoothstep(-0.43,0.30,arc.y+0.4*arc.x));
 }
 float wash=1.0-smoothstep(0.015,0.29,duration);
 float gap=abs(side+reach*0.57-0.42*wash);
 float opposite=(1.0-smoothstep(0.00,0.09,gap))*wash;
 float black=1.0-smoothstep(-0.013-entrySoft,0.018+entrySoft,side-reach*(0.26+0.12*entry)-0.04*wash+0.012*sin(47.0*reach));
 black*=smoothstep(-epsilon,epsilon,abs(side+reach*0.49)-0.04*abs(reach));
 wedge=max(wedge,max(crescent,opposite));
 wedge=mix(wedge,black,wash);
 float curve=p.y-0.28+0.98*(sweep-0.43)+0.69*p.x+0.62*p.x*p.x;
 float spread=smoothstep(0.30,0.72,duration)*0.33;
 float edge=abs(curve)-spread*(1.0-smoothstep(-0.74,0.33,p.x));
 float slash=1.0-smoothstep(-epsilon,epsilon,edge);
 float ink=max(wedge,slash*smoothstep(0.27,0.38,duration));
 float accent=abs(curve+0.098+0.14*p.x);
 ink=max(ink,(1.0-smoothstep(0.001,0.0035,accent))*smoothstep(0.23,0.48,duration));
 vec2 needleOrigin=mix(focus,vec2(0.5+0.02*handedness,0.52),smoothstep(0.36,0.78,duration));
 float tilt=0.24-0.39*collapse;
 vec2 seam=(cutB-cutA)*vec2(aspect,1.0);
 seam.x*=handedness;
 float seamLength=length(seam);
 float alignment=smoothstep(0.57,0.84,duration)*smoothstep(0.012,0.036,seamLength);
 vec2 vertical=normalize(vec2(-tilt,1.0));
 vec2 target=seam/max(0.001,seamLength);
 if(dot(vertical,target)<0.0)target=-target;
 vec2 tangent=normalize(mix(vertical,target,alignment));
 vec2 alignedPivot=mix(needleOrigin,cutA,alignment);
 if(duration<0.82){
   float travel=smoothstep(0.04,0.64,duration);
   float turn=smoothstep(0.15,0.68,duration);
   vec2 initial=normalize(vec2(-0.76,0.65));
   vec2 lead=normalize(mix(initial,tangent,turn));
   vec2 pivot=mix(focus,alignedPivot,smoothstep(0.34,0.70,duration));
   vec2 q=(uv-pivot)*vec2(aspect,1.0);
   q.x*=handedness;
   float along=dot(q,lead),across=dot(q,vec2(lead.y,-lead.x));
   float taper=max(0.0,along)*mix(0.53,0.018,smoothstep(0.10,0.71,duration));
   float textureEdge=0.004*sin(along*35.0)+0.002*sin(along*107.0);
   float blade=(1.0-smoothstep(taper+textureEdge,taper+textureEdge+epsilon,abs(across)))*step(0.0,along);
   blade*=smoothstep(0.008,0.028,abs(across+0.48*taper));
   float bevel=(1.0-smoothstep(0.0015,0.0035,abs(across-taper*1.22)))*step(0.035,along);
   float x=q.x,y=q.y;
   float arcBeat=smoothstep(0.10,0.30,duration);
   float arcFade=1.0-smoothstep(0.45,0.64,duration);
   float bow=y-(-0.28-0.67*travel)*x-0.19*x*x;
   float tail=smoothstep(-0.02,0.16,-x)*(1.0-smoothstep(1.05,1.4,-x));
   float width=0.23*sin(3.14159*clamp((-x+0.035)/1.42,0.0,1.0))*(0.15+0.85*arcBeat)*arcFade;
   float wake=(1.0-smoothstep(width,width+epsilon,abs(bow)))*tail;
   float wakeEdge=(1.0-smoothstep(0.001,0.0035,abs(bow-width-0.028)))*tail;
   float gust=across+0.48*along*along*arcFade;
   float ribbonWidth=max(0.0,along)*(0.035+0.26*arcBeat*arcFade);
   float ribbon=(1.0-smoothstep(ribbonWidth,ribbonWidth+epsilon,abs(gust)))*step(0.0,along);
   float rootFlash=(1.0-smoothstep(0.007,0.032,length(q)))*(1.0-turn);
   float brushTravel=smoothstep(0.26,0.73,duration);
   float brushY=0.46-1.42*brushTravel;
   float brushCurve=y-brushY+0.43*x+0.44*x*x;
   float brushPower=smoothstep(0.26,0.40,duration)*(1.0-smoothstep(0.65,0.78,duration));
   float brushSpan=smoothstep(-1.35,-0.65,x)*(1.0-smoothstep(0.76,1.22,x));
   float brushWidth=(0.09+0.18*sin(3.14159*brushTravel))*brushSpan;
   float brush=(1.0-smoothstep(brushWidth,brushWidth+epsilon,abs(brushCurve)))*brushSpan;
   float brushCrease=abs(brushCurve+0.31*brushWidth+0.017*sin(11.0*x)+0.010*sin(33.0*x));
   brush*=mix(1.0,smoothstep(0.003,0.010,brushCrease),0.67*brushSpan);
   float bladeFade=1.0-smoothstep(0.57,0.76,duration);
   float connected=max(max(blade,bevel)*bladeFade,max(rootFlash,max(max(wake,wakeEdge*0.72)*arcFade,ribbon)*smoothstep(0.055,0.24,duration)));
   connected=max(connected,brush*brushPower);
   float reverse=1.0-smoothstep(0.012,0.19,duration);
   float entryMask=1.0-smoothstep(-epsilon,epsilon,across-along*0.18);
   connected=mix(connected,entryMask,reverse);
   ink=mix(connected,ink,smoothstep(0.75,0.82,duration));
 }
 vec2 line=(uv-needleOrigin)*vec2(aspect,1.0);
 line.x*=handedness;
 float distanceToLine=abs(line.x+line.y*tilt)-0.015*clamp(0.65-line.y,0.0,1.3);
 if(alignment>0.0){
   vec2 needlePos=(uv-alignedPivot)*vec2(aspect,1.0);
   needlePos.x*=handedness;
   float aligned=abs(dot(needlePos,vec2(tangent.y,-tangent.x)))-0.015*clamp(0.65-dot(needlePos,tangent),0.0,1.3);
   float originalDistance=mix(distanceToLine,aligned,smoothstep(0.0,0.30,alignment));
   distanceToLine=mix(aligned,originalDistance,smoothstep(0.66,0.70,duration));
 }
 float needleWidth=mix(0.007,0.003,collapse);
 float needle=1.0-smoothstep(needleWidth,needleWidth+epsilon,distanceToLine);
 float sliver=1.0-smoothstep(0.0007,0.0025,abs(line.y+0.71*line.x-0.49));
 ink=max(ink,sliver*0.52*smoothstep(0.31,0.44,duration)*mix(0.20*(1.0-smoothstep(0.30,0.48,duration)),1.0,smoothstep(0.75,0.82,duration)));
 ink=max(ink,needle*smoothstep(0.52,0.72,duration));
 float wipe=smoothstep(0.51,0.86,duration);
 ink=mix(ink,needle,smoothstep(0.77,0.90,line.y+0.51*line.x-0.52*line.x*line.x+2.42*wipe));
 return clamp(ink,0.0,1.0);
}
float inkFrame(){
 float t=(sequence-2.53)/0.89;
 vec2 p=(uv-focus)*vec2(aspect,1.0);
 float handedness=cutB.x>cutA.x?-1.0:1.0;
 float graphic=inkStroke(p,t,handedness);
 float shadeActor=smoothstep(0.57,0.84,sampleScene(uv).r);
 graphic=max(graphic,shadeActor*(1.0-smoothstep(0.43,0.58,t)));
 float zoom=smoothstep(0.87,0.99,t);
 vec2 c=(uv-vec2(0.5-0.28*handedness,-0.92))*vec2(aspect*0.65,1.0);
 c.x*=handedness;
 c.y+=0.36*c.x;
 float angle=atan(c.y,c.x);
 float scratch=0.023*fract(sin(floor(angle*440.0)*31.7)*113.7);
 float inkWave=1.0-smoothstep(0.0,0.026,length(c)+scratch-3.1*smoothstep(0.825,1.015,t));
 graphic=mix(graphic,0.0,zoom);
 graphic=max(graphic,inkWave);
 return 0.006+graphic*0.965;
}
vec3 composite(){
 if(sequence>=2.53&&sequence<3.42){
   return vec3(inkFrame());
 }
 vec2 ratio=vec2(aspect,1.0);
 vec2 r=(uv-waveCenter)*ratio;
 float d=length(r);
 vec2 dir=r/max(d,0.0001)/ratio;
 float offset=d-wave.x;
 float band=exp(-offset*offset/0.0038);
 float tail=offset+0.043;
 float inner=exp(-tail*tail/0.0022);
 vec2 normal=vec2(0.0),cutShift=vec2(0.0);
 float cutMask=0.0,nearEdge=0.0;
 if(cutPower>0.0){
   vec2 A=cutA*ratio,B=cutB*ratio,P=uv*ratio;
   vec2 axis=B-A;float axisLen=max(length(axis),0.0001);
   vec2 tangent=axis/axisLen;
   normal=vec2(-tangent.y,tangent.x);
   float along=dot(P-A,tangent)/axisLen;
   float signedDist=dot(P-A,normal);
   cutMask=smoothstep(-0.05,0.08,along)*(1.0-smoothstep(0.88,1.05,along))*exp(-signedDist*signedDist/0.0014);
   nearEdge=exp(-signedDist*signedDist/0.00023);
   cutShift=normal/ratio*cutPower*cutMask*(sign(signedDist)*0.62+signedDist*18.0);
   if(sequence>4.24){
     float span=smoothstep(-0.14,0.11,along)*(1.0-smoothstep(0.82,1.15,along));
     float fields=exp(-signedDist*signedDist/0.058)*span;
     cutShift+=tangent/ratio*sign(signedDist)*cutPower*fields*0.78;
   }
 }
 vec2 boxShift=vec2(0.0);
 float boxBand=0.0;
 if(boxPower>0.0001){
   vec2 P=uv*ratio,A=boxA.xy*ratio,B=boxA.zw*ratio,C=boxB.xy*ratio,D=boxB.zw*ratio;
   float dist=min(min(segmentDistance(P,A,B),segmentDistance(P,B,C)),min(segmentDistance(P,C,D),segmentDistance(P,D,A)));
   float curl=sign(cross2(B-A,C-B));
   float winding=min(min(curl*cross2(B-A,P-A),curl*cross2(C-B,P-B)),min(curl*cross2(D-C,P-C),curl*cross2(A-D,P-D)));
   float sd=dist*(winding>=0.0?-1.0:1.0);
   boxBand=exp(-sd*sd/0.0026);
   float rare=exp(-(sd+0.047)*(sd+0.047)/0.0019);
   vec2 outward=(uv-boxCenter)*ratio;
   boxShift=outward/max(length(outward),0.0001)/ratio*(boxBand-0.72*rare)*boxPower;
 }
 vec2 body=(actor.zw-actor.xy)*ratio,delta=(uv-actor.xy)*ratio;
 vec2 closest=body*clamp(dot(body,delta)/max(0.00001,dot(body,body)),0.0,1.0);
 float effect=mix(0.09,1.0,smoothstep(0.028,0.115,length(delta-closest)));
 vec2 distorted=safeUV(uv+(dir*(band-inner*0.76)*wave.y+cutShift+boxShift)*effect);
 float aberr=(chroma*band+cutPower*nearEdge*cutMask*0.21+boxPower*boxBand*0.17)*effect;
 vec3 c=sampleScene(distorted);
 if(aberr>0.0001){
   vec2 axisChrom=normalize(dir+normal/ratio*cutMask+vec2(0.0001));
   c.r=sampleScene(distorted+axisChrom*aberr).r;
   c.b=sampleScene(distorted-axisChrom*aberr).b;
 }
 vec2 ray=distorted-focus;
 float distanceFromFocus=length(ray*ratio);
 float motion=effect*radialBlur*smoothstep(0.21,0.62,distanceFromFocus);
 vec2 v=ray*motion;
 if(motion>0.0001){
   vec3 blurred=c*0.13;
   float total=0.13;
   float span=max(abs(v.x)/texel.x,abs(v.y)/texel.y);
   if(lowMotion>0.5&&sequence<0.0&&span<0.5){
     blurred+=sampleScene(distorted-v*0.47168219)*0.86415;
     total+=0.86415;
   }else if(lowMotion>0.5&&sequence<0.0&&span<6.0){
     for(int i=1;i<=6;i++){
       float hi=float(i)*2.0/12.0,lo=hi-1.0/12.0;
       float wa=0.105*(1.0-lo*0.58),wb=0.105*(1.0-hi*0.58);
       float weight=wa+wb;
       float f=(wa*lo+wb*hi)/weight;
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
   }else if(lowMotion>0.5&&sequence<0.0&&span<10.0){
     for(int i=1;i<=4;i++){
       float f=float(i)/12.0,weight=0.105*(1.0-f*0.58);
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
     for(int i=3;i<=6;i++){
       float hi=float(i)*2.0/12.0,lo=hi-1.0/12.0;
       float wa=0.105*(1.0-lo*0.58),wb=0.105*(1.0-hi*0.58);
       float weight=wa+wb;
       float f=(wa*lo+wb*hi)/weight;
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
   }else{
     for(int i=1;i<=12;i++){
       float f=float(i)/12.0;
       float weight=0.105*(1.0-f*0.58);
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
   }
   c=mix(c,blurred/total,0.88);
 }
 vec3 a=sampleScene(distorted+vec2(texel.x,0.0)),b=sampleScene(distorted-vec2(texel.x,0.0));
 vec3 e=sampleScene(distorted+vec2(0.0,texel.y)),f=sampleScene(distorted-vec2(0.0,texel.y));
 float edge=length(a-b)+length(e-f);
 c=mix(c,(a+b+e+f)*0.25,smoothstep(0.22,0.74,edge)*0.12);
 vec2 tc=vec2(distorted.x,1.0-distorted.y);
 vec3 hot=textureLod(layer,tc,1.4).rgb;
 vec3 soft=textureLod(layer,tc,3.6).rgb;
 float luma=dot(hot,vec3(0.23,0.61,0.16));
 float gleam=smoothstep(0.79,0.99,luma)+0.4*smoothstep(0.2,0.6,hot.b-hot.r)*smoothstep(0.62,0.96,hot.g);
 vec3 g=hot*gleam*(0.16+0.87*max(domain,cinema)+0.52*flash);
 vec3 halo=soft*smoothstep(0.58,0.94,dot(soft,vec3(0.26,0.59,0.15)))*(0.16+0.80*max(domain,cinema)+0.55*flash);
 if(domain>0.001){
  float pearl=smoothstep(0.72,0.98,min(c.r,min(c.g,c.b)));
  float gold=smoothstep(0.08,0.35,c.r-c.b)*smoothstep(0.80,1.0,c.r);
  float focusLight=max(pearl,gold);
  float protect=clamp(focusLight+smoothstep(0.67,0.98,luma)*0.35,0.0,1.0);
  vec3 dusk=mix(vec3(0.043,0.06,0.16),vec3(0.61,0.40,0.47),pow(max(0.001,luma),1.16));
  c=mix(c,mix(c*vec3(0.52,0.43,0.64),dusk,0.46),domain*(1.0-protect)*mix(0.64,0.93,release));
  c+=vec3(0.17,0.10,0.04)*domain*focusLight;
 }
 vec3 emission=(1.0-exp(-(g*0.76+halo*0.32)*bloom*0.85))*0.80;
 float scarlet=smoothstep(0.14,0.43,c.r-max(c.g,c.b));
 emission*=(1.0-scarlet*0.72)*(0.76+0.24*effect);
 c=1.0-(1.0-c)*(1.0-emission);
 c+=vec3(0.045,0.15,0.115)*flash*exp(-distanceFromFocus*distanceFromFocus*5.0);
 c+=vec3(0.14,0.37,0.31)*band*min(1.0,abs(wave.y)*10.0)*flash;
 float edgeDark=smoothstep(0.21,0.83,length((uv-0.5)*vec2(0.90,1.0)));
 c*=1.0-edgeDark*vignette;
 float lum=dot(c,vec3(0.2126,0.7152,0.0722));
 vec3 nocturne=mix(vec3(0.015,0.025,0.095),vec3(0.44,0.67,1.0),pow(lum,1.43));
 float white=smoothstep(0.57,0.98,max(g.r,max(g.g,g.b)));
 float redKeep=smoothstep(0.12,0.48,c.r-max(c.b,c.g));
 c=mix(c,mix(nocturne,c,white*0.85),cinema*0.48*(1.0-redKeep));
 if(sequence>=3.42&&sequence<4.39){
   const vec3 luma=vec3(0.2126,0.7152,0.0722);
   float lightness=dot(c,luma);
   float grey=smoothstep(0.03,0.61,lightness)*0.86+0.035;
   float la=dot(a,luma),lb=dot(b,luma),le=dot(e,luma),lf=dot(f,luma);
   float boundary=max(abs(la-lb),abs(le-lf));
   float hold=smoothstep(3.47,3.62,sequence)*(1.0-smoothstep(4.05,4.16,sequence));
   float broadTone=smoothstep(0.03,0.61,lightness);
   grey=mix(grey,0.065+0.89*broadTone,hold*0.55);
   float chalk=smoothstep(0.13,0.35,boundary)*smoothstep(0.06,0.24,lightness)*
     (1.0-smoothstep(0.52,0.81,lightness));
   grey+=0.055*chalk*hold;
   float seam=smoothstep(0.21,0.76,max(g.r,max(g.g,g.b)));
   grey=mix(grey,1.0,seam);
   grey+=0.16*clamp(edge,0.0,0.66)*(1.0-hold*0.66);
   float reveal=smoothstep(3.43,3.59,sequence);
   if(sequence<3.59){
     vec2 cutSpan=(cutB-cutA)*ratio;
     float seamLength=length(cutSpan);
     if(seamLength>0.012){
       float d=abs(cross2((uv-cutA)*ratio,cutSpan))/seamLength;
       float delay=0.052*smoothstep(0.022,0.88,d);
       reveal=smoothstep(3.43+delay,3.59,sequence);
     }
   }
   grey=mix(0.92,grey,reveal);
   float contrast=smoothstep(4.10,4.18,sequence);
   float negative=smoothstep(4.222,4.236,sequence);
   float ink=smoothstep(0.40,0.49,grey);
   float printValue=mix(ink,1.0-ink,negative);
   grey=mix(grey,0.012+0.97*printValue,contrast);
   c=mix(c,vec3(grey),1.0-smoothstep(4.265,4.37,sequence));
 }
 if(sequence>=1.34&&sequence<1.525){
   float pause=smoothstep(1.34,1.46,sequence)*(1.0-smoothstep(1.46,1.525,sequence));
   c*=1.0-0.52*pause;
 }
 c+=vec3(0.03,0.095,0.15)*cinema*flash;
 if(riteTint>0.001){
   float lumR=dot(c,vec3(0.2126,0.7152,0.0722));
   float keep=smoothstep(0.57,0.98,max(g.r,max(g.g,g.b)));
   vec3 tintR=mix(vec3(0.14,0.021,0.047),vec3(1.0,0.55,0.47),pow(max(lumR,0.0),0.85));
   c=mix(c,mix(tintR,c,keep*0.84),riteTint*0.75);
 }
 return clamp(c,0.0,1.0);
}

 void fragment(){COLOR=vec4(composite(),1.0);}
