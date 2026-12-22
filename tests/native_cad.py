#!/usr/bin/env python3
"""Render a changed design using exactly the browser adapter's -D flags.
Native OpenSCAD 2021.01 is an independent geometry oracle, not a WASM test.
Requires node, openscad, Python trimesh + numpy. No external network.
"""
import concurrent.futures, json, pathlib, subprocess, tempfile
import numpy as np
import trimesh
ROOT=pathlib.Path(__file__).resolve().parents[1]
SCRIPT="""import {DEFAULT,referencePlan,scadArgs} from './site/model.js';
const c={...DEFAULT,pot_bottom_d:164,soil_height:112,section_length:126,reservoir_height:92,closed_back_deg:90,organic_seed:29};
const p=referencePlan(c); if(p.errors.length) throw Error(p.errors.join('; '));
console.log(JSON.stringify({plan:p,jobs:p.parts.map(x=>({part:x,args:scadArgs(c,x.id)}))}));"""
job=json.loads(subprocess.check_output(['node','--input-type=module','-e',SCRIPT],cwd=ROOT,text=True))
with tempfile.TemporaryDirectory(prefix='rhizome-native-') as tmp:
 def render(item):
  p=item['part']; out=pathlib.Path(tmp)/f"{p['id']}.stl"
  result=subprocess.run(['openscad','--export-format','binstl','-o',str(out),*item['args'],str(ROOT/'cad/rhizome.scad')],capture_output=True,text=True,timeout=180)
  if result.returncode or 'ERROR:' in result.stderr or not out.exists(): raise RuntimeError(result.stderr)
  m=trimesh.load(out,force='mesh')
  assert m.is_watertight and m.is_winding_consistent and m.volume>0 and len(m.split())==1,p['id']
  assert np.allclose(m.extents,p['size'],atol=.6),f"{p['id']} {m.extents} != {p['size']}"
  return f"PASS {p['id']:12s} {len(m.faces):6d} triangles, extent {np.round(m.extents,2).tolist()} mm, volume {m.volume/1000:.2f} cm^3"
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
  for result in pool.map(render,job['jobs']):print(result,flush=True)
print('All custom family native renders passed. This does not verify the browser WASM runtime.')
