// Convert authored material math to native Godot spatial materials. Also
// derive a translucent variant; the opaque pipeline must never write ALPHA.
const {vertex,fragment}=vm.runInThisContext(bundle('export * from "./shaders";'));
const uniforms=[...new Set((vertex+'\n'+fragment).match(/^(?:uniform|varying).+$/gm))].filter(v=>!v.includes('mat4'));
const strip=s=>s.replace(/^(?:attribute|uniform|precision|varying).+$/gm,'').replace(/\/\/.*/g,'').replace(/\n\s*\n/g,'\n');
const vtx=strip(vertex).replace('void main(){','void vertex(){\n vec3 position=VERTEX;vec3 color=COLOR.rgb;float wind=has_weights?UV.x:COLOR.a;').replace('(model*','(MODEL_MATRIX*').replace('gl_Position=viewProjection*vec4(p,1.);','POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(p,1.);');
const frag=strip(fragment).replace('void main(){','void fragment(){').replace('if(mood.z>=2.53&&postMask>.5){gl_FragColor=vec4(0.);return;}','').split('gl_FragColor=')[0];
for(const transparent of [false,true]){
 let code=['shader_type spatial;','render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;',...uniforms,'uniform sampler2D sun_depth : filter_linear, repeat_disable;','uniform bool balanced;','uniform bool has_weights = false;',vtx,frag,transparent?' ALPHA=clamp(alpha,0.0,1.0);':[
 ' if((mode==0||mode==3||mode==4||mode==5||mode==11||mode==13||mode==15)&&mood.y<0.5&&mood.z<0.0){',
 ' vec2 st=(world.xz+world.y*vec2(0.7185,-0.3592))/192.0+vec2(0.5);',
 ' float bias=world.y+3.0;float softShadow=smoothstep(0.29,0.95,texture(sun_depth,st).r*42.5-bias);',
 ' if(!balanced){vec2 du=vec2(0.00061,0.00029);vec2 dv=vec2(-du.y,du.x);',
 ' softShadow=(softShadow*2.0+smoothstep(0.29,0.95,texture(sun_depth,st+du).r*42.5-bias)+smoothstep(0.29,0.95,texture(sun_depth,st-du).r*42.5-bias)+smoothstep(0.29,0.95,texture(sun_depth,st+dv).r*42.5-bias)+smoothstep(0.29,0.95,texture(sun_depth,st-dv).r*42.5-bias))/6.0;}',
 ' float distFade=(1.0-smoothstep(33.0,72.0,distance(world,eye)))*(1.0-smoothstep(0.0,0.4,mood.x));',
 ' float flicker=sin(world.x*4.7-world.z*2.8+time*1.8)*sin(world.z*6.2+world.x*2.5+sin(time));',
 ' float shade=softShadow*(mode==13?0.38:1.0);col*=mix(vec3(1.0),mix(vec3(1.045,1.023,0.994),vec3(0.68,0.786,0.945)+0.048*flicker,shade),distFade);',
 ' col+=vec3(0.005,0.012,0.039)*distFade*shade;',
 ' }',
 ' if(mode==10 && mood.z>=2.53)col=vec3(0.0);',
 ' if(mode==11||mode==5){vec3 ray=hero+vec3(0.0,1.0,0.0)-eye;float tt=dot(world-eye,ray)/max(dot(ray,ray),0.01);',
 ' if(tt>0.0&&tt<0.93&&length(world-eye-ray*tt)<mix(0.56,1.1,tt)){if(fract(52.982*fract(dot(FRAGCOORD.xy,vec2(0.0671,0.00584))))<0.84)discard;}}',
 ' if((mode==4||mode==0)&&mood.y<0.5){vec3 q=world-hero;col*=1.0-0.34*exp(-dot(q.xz,q.xz)*3.8)*exp(-abs(q.y)*1.6);}',
 ' if(mode==13&&mood.y<0.5){vec3 norm=normalize(cross(dFdx(world),dFdy(world)));float key=dot(norm,normalize(vec3(-0.564,0.785,0.282)));',
 ' col*=vec3(0.945,0.954,0.971)+vec3(0.14,0.125,0.09)*smoothstep(-0.2,0.7,key);col+=pow(1.0-abs(dot(norm,normalize(eye-world))),3.0)*vec3(0.11,0.085,0.048);}'
 ].join('\n'),' ALBEDO=col;\n}'].join('\n');
 code=code.replace(/\bmediump /g,'').replace(/(?<![\w.])\.(\d)/g,'0.$1').replace(/(\d)\.(?!\d)/g,'$1.0').replace(/\bpatch\b/g,'pigment').replace(/\bsmooth\b/g,'softness');
 fs.writeFileSync('project/'+(transparent?'aura':'island')+'.gdshader',code);
}
