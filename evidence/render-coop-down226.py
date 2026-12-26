"""Direct actual WebGL renderer A/B with HP-only visual transitions, no Metro.
Compile each exact checkout with tsc --ignoreConfig --skipLibCheck --target es2022
--module commonjs --outDir DIR src/game/render.ts src/game/play.ts.
Usage: python evidence/render-coop-down226.py OLD_COMPILED NEW_COMPILED OUTPUT_DIR.
"""
import base64,json,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
from io import BytesIO
root=Path(__file__).resolve().parents[1]
old,new=map(Path,sys.argv[1:3])
dest=Path(sys.argv[3]);dest.mkdir(parents=True,exist_ok=True)
glmat=root/'node_modules/gl-matrix/gl-matrix-min.js'
def bundle(path):
 modules=','.join(json.dumps(f.relative_to(path).with_suffix('').as_posix())+':(module,exports,require)=>{\n'+f.read_text()+'\n}' for f in path.rglob('*.js'))
 return '(()=>{const modules={'+modules+'''};const cache={};
 function resolve(from,n){if(!n.startsWith('.'))return n;const parts=from.split('/');parts.pop();for(const p of n.split('/')){if(!p||p==='.')continue;if(p==='..')parts.pop();else parts.push(p);}return parts.join('/');}
 function load(n){if(n==='gl-matrix')return window.glMatrix;if(cache[n])return cache[n].exports;if(!modules[n])throw Error('Missing compiled module '+n);const m={exports:{}};cache[n]=m;modules[n](m,m.exports,q=>load(resolve(n,q)));return m.exports;}
 window.Game=load('play').Game;window.renderer=load('render').renderer;window.height=load('island').height;window.riteScepter=load('empyrea').riteScepter;window.riteDrone=load('empyrea').riteDrone;window.riteAura=load('empyrea').riteAura;window.windSword=load('wind').windSword;window.character=load('hero').character;})();'''
script="""({w,h,localHero,solo,transition,quality})=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;document.body.append(c);
 const gl=c.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});if(!gl)throw Error('no webgl');gl.endFrameEXP=()=>{};
 let calls=0,refs=0,modelLocation=null,currentModel=null,heads=[];
 const da=gl.drawArrays.bind(gl),de=gl.drawElements.bind(gl),gul=gl.getUniformLocation.bind(gl),um=gl.uniformMatrix4fv.bind(gl);
 gl.getUniformLocation=(p,n)=>{const l=gul(p,n);if(n==='model')modelLocation=l;return l};
 gl.uniformMatrix4fv=(l,t,a)=>{if(l===modelLocation)currentModel=Array.from(a);return um(l,t,a)};
 const headCount=character(localHero).head.finish().length/7;
 gl.drawArrays=(...a)=>{calls++;refs+=a[2];if(a[2]===headCount&&currentModel&&Math.abs(currentModel[12])<2.6&&currentModel[13]>3&&currentModel[13]<6.5&&currentModel[14]>17&&currentModel[14]<23)heads.push(currentModel.slice());return da(...a)};
 gl.drawElements=(...a)=>{calls++;refs+=a[1];return de(...a)};
 const r=renderer(gl),g=new Game();g.quality=quality;g.enemies=[];g.yaw=0;g.pitch=.128;g.time=1.2;
 g.hero=localHero;g.riteEnabled=solo;g.x=1.7;g.z=20;g.y=height(g.x,g.z);g.supportY=g.y;g.face=Math.PI;
 const peer=solo?undefined:{id:0,hero:1-localHero,connected:true,x:-1.7,y:height(-1.7,20),z:20,face:Math.PI,pace:0,hp:5,menu:false,blocked:false,combat:false,abilityCooldown:0,altAbilityCooldown:0,fieldCooldown:0,prayerGauge:0,domainCharge:0,prayer:null,motion:null,jump:null,casting:false,striking:false,basicStep:0,basicCooldown:0};
 const snapshot=()=>JSON.stringify({x:g.x,y:g.y,z:g.z,face:g.face,hp:g.hp,riteEnabled:g.riteEnabled,riteActive:g.riteActive,rite:g.rite,fx:g.fxEvents,peer});
 const draw=()=>{const before=snapshot();calls=refs=0;heads=[];
  r.draw(g,{width:w,height:h},peer,null,[],[],null,solo?undefined:1,null,.05);
  gl.finish();if(gl.getError())throw Error('GL error');
  if(before!==snapshot())throw Error('presentation mutated game/peer');
  const models=heads.sort((a,b)=>a[12]-b[12]);return {calls,refs,heads:models,game:before};
 };
 const frame=(name)=>{const a=draw();return {name,...a,img:c.toDataURL()}};
 const frames=[frame('healthy')];
 if(transition){
  g.hp=0;peer.hp=0;
  frames.push(frame('collapse'));
  for(let i=0;i<7;i++)draw();
  frames.push(frame('down'));
  g.hp=2;peer.hp=2;
  for(let i=0;i<5;i++)draw();
  frames.push(frame('rising'));
  for(let i=0;i<10;i++)draw();
  frames.push(frame('recovered'));
 }
 r.dispose();c.remove();return frames;
}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for localHero,solo,quality,w,h in [(0,True,'high',640,320),(1,True,'balanced',640,320),(0,False,'balanced',640,320),(1,False,'balanced',640,320)]:
  results=[];mode=('solo' if solo else 'coop')+str(localHero)
  for ix,path in enumerate((old,new)):
   page=b.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('about:blank');page.add_script_tag(path=str(glmat));page.add_script_tag(content=bundle(path))
   frames=page.evaluate('args=>('+script+')(args)',dict(w=w,h=h,localHero=localHero,solo=solo,transition=not solo and ix==1,quality=quality))
   for row in frames:
    (dest/f'{mode}-{ix}-{row["name"]}.png').write_bytes(base64.b64decode(row.pop('img').split(',')[1]))
   assert not errors,errors;page.close();results.append(frames)
  a,z=results[0][0],results[1][0]
  assert ImageChops.difference(Image.open(dest/f'{mode}-0-healthy.png').convert('RGB'),Image.open(dest/f'{mode}-1-healthy.png').convert('RGB')).getbbox() is None,mode
  assert a==z,(mode,a,z)
  if not solo:
   f={v['name']:v for v in results[1]};assert len(f['healthy']['heads'])==2,f['healthy']['heads']
   for side in range(2):
    ys=[f[k]['heads'][side][13] for k in ['healthy','collapse','down','rising','recovered']]
    assert ys[2]<ys[0]-.45 and ys[2]<ys[3]<ys[0] and abs(ys[4]-ys[0])<.001,ys
    assert f['down']['heads'][side][5]<f['healthy']['heads'][side][5]-.15
   for v in f.values():assert v['calls']==a['calls'] and v['refs']==a['refs'],(mode,v['name'],v['calls'],a['calls'])
   assert ImageChops.difference(Image.open(dest/f'{mode}-1-healthy.png').convert('RGB'),Image.open(dest/f'{mode}-1-recovered.png').convert('RGB')).getbbox() is None
  (dest/f'{mode}.json').write_text(json.dumps(results))
  print(mode,'healthy pixel exact; immutable draw data; collapse and rise head transform for both actors' if not solo else 'normal solo pixel exact',flush=True)
 b.close()
