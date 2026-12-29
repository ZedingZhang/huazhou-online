"""Cut Huazhou out of the 3D-GloBFP building heights (CC BY 4.0).
The grid tile is a 140 MB archive, kept in the cache. Run at repository root.
"""
from pathlib import Path
import hashlib
import json
import struct
import subprocess
import zipfile
import numpy as np

directory=Path('.work/geo/globfp')
directory.mkdir(parents=True,exist_ok=True)
archive=directory/'tile2266.zip'
name='2266_110.0_21.25_111.25_22.5_guangdongCN_guangxiCN'
if not archive.exists():
    subprocess.run(['curl','-fsSL','--retry','2','-o',str(archive),
                    'https://ndownloader.figshare.com/files/54101495'],check=True)
with archive.open('rb') as f:
    assert hashlib.file_digest(f,'md5').hexdigest()=='4bfa930ebee99b0a3e448043bf7bf774'
west,south,east,north=110.602,21.627,110.661,21.684
with zipfile.ZipFile(archive) as z:
    assert 'GCS_WGS_1984' in z.read(name+'.prj').decode()
    index=np.frombuffer(z.read(name+'.shx')[100:],'>i4').reshape(-1,2)[:,0].astype(np.int64)*2
    shp=z.read(name+'.shp')
    table=z.read(name+'.dbf')
rows,head,width=struct.unpack('<IHH',table[4:12])
assert rows==len(index)
fields={}
at=1
for i in range(32,head-1,32):
    label=table[i:i+11].split(b'\0')[0].decode()
    if not label:break
    fields[label]=(at,at+table[i+16])
    at+=table[i+16]
print(rows,fields)
lo,hi=next(v for k,v in fields.items() if k.lower()=='height')
# Record header, shape type, then the four doubles of the bounding box.
raw=np.frombuffer(shp,np.uint8)
box=np.stack([raw[index+12+k] for k in range(32)],1).copy().view('<f8')
near=np.flatnonzero((box[:,0]<east)&(box[:,2]>west)&(box[:,1]<north)&(box[:,3]>south))
out=[]
for k in near:
    o=int(index[k])+8
    kind,=struct.unpack_from('<i',shp,o)
    if kind!=5:continue
    parts,points=struct.unpack_from('<2i',shp,o+36)
    starts=struct.unpack_from(f'<{parts}i',shp,o+44)
    xy=np.frombuffer(shp,'<f8',points*2,o+44+4*parts).reshape(-1,2)
    # The outer ring comes first. Courtyards do not matter for a height.
    ring=xy[:starts[1] if parts>1 else points]
    row=head+int(k)*width
    out.append([round(float(table[row+lo:row+hi]),2),ring.round(7).tolist()])
h=np.array([r[0] for r in out])
print('footprints',len(out),'heights',np.percentile(h,[0,1,5,25,50,75,95,99,99.9,100]).round(1))
Path('.work/geo/globfp.json').write_text(json.dumps(out),encoding='utf8')
