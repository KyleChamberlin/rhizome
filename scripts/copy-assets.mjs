import { cp, mkdir, readFile } from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const source=new URL('cad/rhizome.scad',root),mirror=new URL('site/assets/rhizome.scad',root);
if(!(await readFile(source)).equals(await readFile(mirror)))throw Error('CAD asset is out of sync. Update assets and regenerate stock meshes before building.');
await mkdir(new URL('dist/assets/',root),{recursive:true});
await cp(new URL('site/assets/',root),new URL('dist/assets/',root),{recursive:true});
