// SPDX-License-Identifier: MIT
// Basic binary transport validation; not a manifold/printability test.
export function checkBinaryStl(bytes) {
  if(!(bytes instanceof Uint8Array)||bytes.byteLength<134) throw Error('Missing or empty binary STL');
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=dv.getUint32(80,true);
  if(!n||84+50*n!==bytes.byteLength) throw Error('Invalid binary STL length');
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<n;i++) for(let v=0;v<3;v++) for(let j=0;j<3;j++) {
    const x=dv.getFloat32(84+i*50+12+v*12+j*4,true);
    if(!Number.isFinite(x)) throw Error('Nonfinite STL vertex');
    min[j]=Math.min(min[j],x);max[j]=Math.max(max[j],x);
  }
  return {triangles:n,size:max.map((x,j)=>x-min[j])};
}
