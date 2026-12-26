"""ESA WorldCover 2021 v200. Fetch only the two Deflate tiles covering the game."""
import json
import subprocess
from io import BytesIO
from pathlib import Path
import zlib

import numpy as np
from PIL import Image

folder=Path('.work/geo')
folder.mkdir(parents=True,exist_ok=True)
src='https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N21E108_Map.tif'
def fetch(name,lo,hi):
    file=folder/name
    if not file.exists() or file.stat().st_size!=hi-lo:
        subprocess.run(['curl','-fsSL','--retry','2','--range',f'{lo}-{hi-1}',src,'-o',str(file)],check=True)
    assert file.stat().st_size==hi-lo
    return file.read_bytes()
Image.MAX_IMAGE_PIXELS=1400000000
im=Image.open(BytesIO(fetch('worldcover-head',0,250000)))
tags=im.tag_v2
assert tags[259]==8 and tags[322]==tags[323]==1024 and tags[33922][3:5]==(108.,24.)
idx=27*36+30
lo,mid=tags[324][idx],tags[324][idx+1]
end=mid+tags[325][idx+1]
payload=fetch('worldcover-data',lo,end)
def tile(i):
    start=tags[324][i]-lo
    return np.frombuffer(zlib.decompress(payload[start:start+tags[325][i]]),dtype=np.uint8).reshape((1024,1024))
cover=np.hstack([tile(idx),tile(idx+1)])
# Resample onto a regular ten-metre local grid in metres, not degrees.
x=np.arange(-3295,3300,10)
z=np.arange(-3295,3300,10)
cols=((110.632-108+x/103496)*12000).astype(int)-30*1024
rows=((24-21.654+z/110731)*12000).astype(int)-27*1024
labels=cover[rows[:,None],cols]
print(dict(zip(*np.unique(labels,return_counts=True))))
np.save(folder/'landcover.npy',labels)
# Store as compact run lengths. Codes are original ESA classes.
values,counts=np.unique(labels,return_counts=True)
data=[]
prev=-1
for value in labels.flatten().tolist():
    if value!=prev:
        data.extend([value,1])
        prev=value
    else:data[-1]+=1
output={'origin':[-3300,-3300],'step':10,'size':660,'rle':data}
Path('src/geo/cover.json').write_text(json.dumps(output,separators=(',',':')),encoding='utf-8')
print('runs',len(data)//2)
