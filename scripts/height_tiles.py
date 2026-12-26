"""Fetch the local 256 x 256 tiles from Wu's CC BY 4.0 CNBH-10m raster.
Only the range of bytes covering Huazhou is needed. Run at repository root.
"""
from pathlib import Path
from io import BytesIO
import subprocess
import struct
import numpy as np
from PIL import Image

directory = Path('.work/geo')
directory.mkdir(parents=True,exist_ok=True)
url='https://zenodo.org/api/records/7824061/files/CNBH10m_X111Y21.tif/content'
def get(name,lo,hi):
    p=directory/name
    if not p.exists() or p.stat().st_size!=hi-lo+1:
        subprocess.run(['curl','-fsSL','--retry','2','--range',f'{lo}-{hi}',url,'-o',str(p)],check=True)
    assert p.stat().st_size==hi-lo+1
    return p.read_bytes()

# Convert one LZW Float32 TIFF tile to a single-strip image without expanding
# the original 20922×22169 pixel raster in memory.
def unpack_tile(payload,size=256):
    tags=[(256,4,size),(257,4,size),(258,3,32),(259,3,5),(262,3,1),(273,4,0),
          (277,3,1),(278,4,size),(279,4,len(payload)),(339,3,3)]
    header=struct.pack('<2sHIH',b'II',42,8,len(tags))
    offset=len(header)+len(tags)*12+4
    for tag,typ,v in tags:
        header+=struct.pack('<HHII',tag,typ,1,offset if tag==273 else v)
    tile=Image.open(BytesIO(header+bytes(4)+payload))
    return np.array(tile)

Image.MAX_IMAGE_PIXELS=500000000
header=get('height-header',0,74999)
im=Image.open(BytesIO(header))
t=im.tag_v2
assert t[259]==5 and t[322]==t[323]==256 and t[33922][3:5]==(395390.,2433170.)
assert t[33550][:2]==(10.,10.) and '49N' in t[34737]
cols=(im.width+255)//256
rows=[]
for row in range(13,17):
    i=row*cols+24
    lo=t[324][i]
    hi=t[324][i+3]+t[325][i+3]
    data=get('height-wide-'+str(row),lo,hi-1)
    tiles=[]
    for index in range(i,i+4):
        start=t[324][index]-lo
        tiles.append(unpack_tile(data[start:start+t[325][index]]))
    rows.append(np.hstack(tiles))
height=np.vstack(rows)
print(height.shape, np.nanpercentile(height,[0,25,50,85,95,99,99.9,100]))
print('positive heights',np.nanpercentile(height[height>0],[0,25,50,85,95,99,99.9,100]))
np.save(directory/'height.npy',height)
