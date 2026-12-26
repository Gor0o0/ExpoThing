"""Direct actual WebGL renderer A/B (compiled old/new) without Metro or fake game state.
Compile each exact checkout with tsc --ignoreConfig --skipLibCheck --target es2022
--module commonjs --outDir DIR src/game/render.ts src/game/play.ts.
Usage: python evidence/render-coop-yuki221.py OLD_COMPILED NEW_COMPILED OUTPUT_DIR.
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
 window.Game=load('play').Game;window.renderer=load('render').renderer;window.height=load('island').height;window.riteScepter=load('empyrea').riteScepter;window.riteDrone=load('empyrea').riteDrone;window.riteAura=load('empyrea').riteAura;window.windSword=load('wind').windSword;})();'''
script="""({w,h,mode,quality})=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;document.body.append(c);
 const gl=c.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});if(!gl)throw Error('no webgl');gl.endFrameEXP=()=>{};
 const draws={};let calls=0,refs=0;const da=gl.drawArrays.bind(gl),de=gl.drawElements.bind(gl);
 const count=(n)=>{draws[n]=(draws[n]||0)+1;calls++;refs+=n;};
 gl.drawArrays=(...a)=>{count(a[2]);return da(...a)};gl.drawElements=(...a)=>{count(a[1]);return de(...a)};
 const r=renderer(gl),g=new Game();g.quality=quality;g.enemies=[];g.yaw=0;g.pitch=.128;g.time=1.2;
 const solo=mode.startsWith('solo'),localYuki=mode.includes('local-yuki')||mode==='solo-yuki';
 g.hero=localYuki?1:0;g.riteEnabled=solo;g.x=1.7;g.z=20;g.y=height(g.x,g.z);g.supportY=g.y;g.face=Math.PI;
 const peer=solo?null:{id:0,hero:mode.includes('remote-yuki')?1:0,connected:true,x:-1.7,y:height(-1.7,20),z:20,face:Math.PI,pace:0,hp:5,menu:false,blocked:false,combat:false,abilityCooldown:0,altAbilityCooldown:0,fieldCooldown:0,prayerGauge:0,domainCharge:0,prayer:null,motion:null,jump:null,casting:false,striking:false,basicStep:0,basicCooldown:0};
 const casts=mode.endsWith('field')?[{serial:1,actor:localYuki?1:0,hero:1,kind:'field',origin:{x:localYuki?g.x:peer.x,y:localYuki?g.y:peer.y,z:20},center:{x:0,y:height(0,17),z:17},angle:Math.PI,phase:'charge',progress:.75}]:[];
 const basics=[];
 const snapshot=()=>JSON.stringify({x:g.x,y:g.y,z:g.z,face:g.face,hp:g.hp,riteEnabled:g.riteEnabled,riteActive:g.riteActive,rite:g.rite,fx:g.fxEvents,peer,casts,basics});
 const snapshots=[];
 const counts={staff:riteScepter().finish().length/7,wisp:riteDrone().finish().length/7,aura:riteAura().finish().length/7,blade:windSword().body.finish().length/7};
 // Two fixed frames; no local Game.update/action calls occur.
 for(let i=0;i<2;i++){
  const before=snapshot();calls=refs=0;for(const k of Object.keys(draws))delete draws[k];
  r.draw(g,{width:w,height:h},peer,null,casts,basics,null,solo?undefined:1);
  gl.finish();if(gl.getError())throw Error('GL error');
  const after=snapshot();if(before!==after)throw Error('presentation mutated local or host data');
  snapshots.push({img:c.toDataURL(),calls,refs,staff:draws[counts.staff]||0,wisp:draws[counts.wisp]||0,aura:draws[counts.aura]||0,blade:draws[counts.blade]||0,game:after});
  g.time+=.4;
 }
 r.dispose();c.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();return {counts,snapshots};
}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for quality,w,h in [('high',844,390),('balanced',640,320)]:
  for mode in ['solo-lissa','solo-yuki','coop-lissa','coop-local-yuki','coop-remote-yuki','coop-local-yuki-field','coop-remote-yuki-field']:
   results=[]
   for ix,path in enumerate([old,new]):
    page=b.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content('<html><body style="margin:0"></body></html>');page.add_script_tag(path=str(glmat));page.add_script_tag(content=bundle(path))
    result=page.evaluate('args=>('+script+')(args)',dict(w=w,h=h,mode=mode,quality=quality))
    for j,row in enumerate(result['snapshots']):
     (dest/f'{quality}-{mode}-{ix}-{j}.png').write_bytes(base64.b64decode(row.pop('img').split(',')[1]))
    assert not errors,errors;page.close();results.append(result)
   for j,(before,after) in enumerate(zip(results[0]['snapshots'],results[1]['snapshots'])):
    a=Image.open(dest/f'{quality}-{mode}-0-{j}.png').convert('RGB');bimg=Image.open(dest/f'{quality}-{mode}-1-{j}.png').convert('RGB')
    diff=ImageChops.difference(a,bimg).getbbox()
    assert before['game']==after['game'],(mode,j)
    if mode.startswith('solo') or mode=='coop-lissa':
     assert diff is None,(quality,mode,j,diff)
     assert before==after,(mode,before,after)
    else:
     assert diff is not None
     assert after['staff']==before['staff']+1,(mode,before,after)
     assert after['wisp']==before['wisp']+2,(mode,before,after)
     if 'local' in mode:assert after['blade']==before['blade']-1,(mode,before,after)
     else:assert after['blade']==before['blade'],(mode,before,after)
   (dest/f'{quality}-{mode}.json').write_text(json.dumps(results))
   print(quality,mode,'pixel exact' if mode.startswith('solo') or mode=='coop-lissa' else 'staff +1, wisps +2, correct sword visibility, immutable data',flush=True)
 b.close()
