// Godot's SCREEN_TEXTURE has no per-object opacity mask. Extract bloom
// from luminous chroma + highlights on two native mip levels instead.
const post=fs.readFileSync('game/post.ts','utf8').split('const compositeFragment=\x60')[1].split('\x60;')[0];
const pre='shader_type canvas_item;\nrender_mode unshaded, blend_disabled;\nuniform sampler2D layer : hint_screen_texture, filter_linear_mipmap, repeat_disable;\nuniform float domain;\nuniform float release;\nuniform bool economy;\nvarying vec2 uv;\nvoid vertex(){uv=vec2(UV.x,1.0-UV.y);}\n';
const source=pre+post.slice(post.indexOf('uniform vec2 texel;')).replace('return texture2D(scene,safeUV(p)).rgb;', 'return textureLod(layer,safeUV(vec2(p.x,1.0-p.y)),0.0).rgb;')
.replace('float wave=','float inkWave=').replace('graphic,wave)','graphic,inkWave)').replace('void main(){','vec3 composite(){').replace('gl_FragColor=vec4(vec3(inkFrame()),1.);\n   return;','return vec3(inkFrame());')
.replace(/vec3 g=texture2D\(bloomTex[^]*?\/\/ Screen-style/,[
 'vec2 tc=vec2(distorted.x,1.0-distorted.y);',
 ' vec3 hot=textureLod(layer,tc,1.4).rgb;',
 ' vec3 soft=textureLod(layer,tc,3.6).rgb;',
 ' float luma=dot(hot,vec3(0.23,0.61,0.16));',
 ' float gleam=smoothstep(0.79,0.99,luma)+0.4*smoothstep(0.2,0.6,hot.b-hot.r)*smoothstep(0.62,0.96,hot.g);',
 ' vec3 g=hot*gleam*(0.16+0.87*max(domain,cinema)+0.52*flash);',
 ' vec3 halo=soft*smoothstep(0.58,0.94,dot(soft,vec3(0.26,0.59,0.15)))*(0.16+0.80*max(domain,cinema)+0.55*flash);',
 ' if(domain>0.001){',
 '  float pearl=smoothstep(0.72,0.98,min(c.r,min(c.g,c.b)));',
 '  float gold=smoothstep(0.08,0.35,c.r-c.b)*smoothstep(0.80,1.0,c.r);',
 '  float focusLight=max(pearl,gold);',
 '  float protect=clamp(focusLight+smoothstep(0.67,0.98,luma)*0.35,0.0,1.0);',
 '  vec3 dusk=mix(vec3(0.043,0.06,0.16),vec3(0.61,0.40,0.47),pow(max(0.001,luma),1.16));',
 '  c=mix(c,mix(c*vec3(0.52,0.43,0.64),dusk,0.46),domain*(1.0-protect)*mix(0.64,0.93,release));',
 '  c+=vec3(0.17,0.10,0.04)*domain*focusLight;',
 ' }',
 ' // Screen-style'].join('\n'))
.replace('gl_FragColor=vec4(clamp(c,0.,1.),1.);','return clamp(c,0.,1.);')
.replace(/\/\/.*/g,'').replace(/\n\s*\n/g,'\n').replace(/(?<![\w.])\.(\d)/g,'0.$1').replace(/(\d)\.(?!\d)/g,'$1.0').replace(/\bpatch\b/g,'pigment')
.replace(/vec2 seam=\(cutB-cutA\)\*ratio;\s*float seamLength=length\(seam\);[^]*?3\.59,sequence\);/g,s=>s.replace(/\bseam\b/g,'cutSpan')).replace('float actor=smoothstep','float shadeActor=smoothstep').replace(/float shadeActor=[^]*?void main|float shadeActor=[^]*?vec3 composite\(/,s=>s.replace(/\bactor\b/g,'shadeActor'));
fs.writeFileSync('project/cinema.gdshader',source+'\n void fragment(){COLOR=vec4(composite(),1.0);}\n');
