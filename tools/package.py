from pathlib import Path
import hashlib,sys,zipfile
root=Path('.')
target=Path('out')/('Windwood-Godot-'+sys.argv[1]+'-source.zip')
target.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for base in ['project','tools','native','game','README.md','REPORT.md','evidence']:
  d=Path(base)
  for f in sorted(d.rglob('*')) if d.is_dir() else [d]:
   if not f.is_file() or any(k in f.parts for k in ['.godot','build','__pycache__','.git','node_modules','android']) or f.name in ['pose.generated.ts','export_credentials.cfg'] or f.suffix in ['.keystore','.apk','.pck','.tmp']:continue
   if 'gl-matrix' in f.parts and f.name not in ['gl-matrix-min.js','LICENSE.md']:continue
   z.write(f,'Windwood/'+str(f))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 print(target,len(z.namelist()),target.stat().st_size,hashlib.sha256(target.read_bytes()).hexdigest())
