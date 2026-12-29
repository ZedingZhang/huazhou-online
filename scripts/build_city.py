"""Build the distributable local-metre city database. See docs/地理数据.md for inputs."""
import json
import math
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image
import shapely as sh
from shapely import geometry as g
from shapely.affinity import affine_transform
from shapely.ops import unary_union

INPUT = Path('.work/geo')
OUT = Path('src/geo')
OUT.mkdir(parents=True, exist_ok=True)
rng = Random(40090)
bounds = (-2560, -2690, 2260, 2230)
area = g.box(-2990, -3060, 2810, 2690)
water_area = g.box(-3550, -3620, 3410, 3420)
origin = (110.632, 21.654)
scales = (103496, 110731)
def xy(x, z, dx, dz, theta):
    s, c = math.sin(theta), math.cos(theta)
    return x + c*dx + s*dz, z - s*dx + c*dz

def rectangle(x, z, w, d, theta=0):
    return g.Polygon([xy(x, z, i*w/2, j*d/2, theta)
                      for i, j in [(-1,-1),(1,-1),(1,1),(-1,1)]])

def segment(x1,z1,x2,z2,w,extension=0):
    return rectangle((x1+x2)/2, (z1+z2)/2, w, math.hypot(x2-x1,z2-z1)+2*extension,
                     math.atan2(x2-x1,z2-z1))

def project(x,y):
    return (x-origin[0])*scales[0], (origin[1]-y)*scales[1]

def flat(points, n=1):
    return [round(k,n) for p in points for k in p]

def outline(p):
    return flat(p.exterior.coords[:-1])

def parts(collection, kind='Polygon'):
    if collection.is_empty: return
    if collection.geom_type==kind:
        yield collection
    elif collection.geom_type in ('GeometryCollection','MultiPolygon','MultiLineString'):
        for item in collection.geoms:
            yield from parts(item, kind)

def write(name, data):
    path=OUT/(name+'.json')
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(name,len(data),path.stat().st_size,'B',flush=True)

def street_name(t):
    n=t.get('name:zh-Hans') or t.get('name','')
    return n.split(' ')[-1].translate(str.maketrans('橋東橫場','桥东横场'))

core=json.loads((INPUT/'wider.json').read_text(encoding='utf-8'))['elements']
nodes={n['id']:project(n['lon'],n['lat']) for n in core if n['type']=='node'}
ways={w['id']:([nodes[n] for n in w['nodes']],w.get('tags',{})) for w in core if w['type']=='way'}
def polygon(i):
    return g.Polygon(ways[i][0]).buffer(0)
river=unary_union([polygon(i) for i in [13978254,13978681,48800785,13977218]]).intersection(water_area).simplify(.35)
# Endpoints in the deck layer are the midpoints between carriageways. The road
# layer retains the measured curvature, including the northern roundabout.
spans=[
    [-768,-400,-763,-619,22,'北岸大桥',49132329],
    [-315,-597,-312,-456,12,'民主桥',829560469],
    [-76,-1051,196,-1053,33,'北京桥',49132323],
    [-64,217.5,265,142.5,31,'化州大桥',236360323],
    [-47,325,275,232,7,'河茂铁路桥',48997560],
    [849,1548,1165,1644,16,'下郭大桥',49132565],
    [-2295.5,-745.7,-2082.1,-823.75,34.5,'罗江大桥',386979454],
    [-562.5,-2029.25,-354,-2163.1,34.5,'鉴江大桥',521156949],
]
decks=[segment(*row[:5],extension=2) for row in spans]
bank=river.boundary.difference(unary_union(decks)).intersection(water_area.buffer(-1))
# This wider margin behind the railing is kept out of routing.
wet=river.difference(unary_union([p.buffer(-.72) for i,p in enumerate(decks) if i!=4]))
pier=g.box(89,-498.5,107,-485.5)
wet=wet.difference(pier)
bank=bank.difference(pier)
assert not any(len(x.interiors) for x in parts(wet))
# Authored plazas and individual landmarks follow their surveyed street orientation.
oldstreet=rectangle(-470,-241,54,55,.303)
drum=rectangle(-485.05,-290.15,19.2,13,.268)
academy=polygon(1225580973)
market=rectangle(-676,-307,27,24,.38)
gardens=g.Polygon([(1222,1090),(1277,1202),(1273,1382),(1231,1483),
                   (1164,1584),(1092,1550),(1147,1401),(1190,1308),(1213,1200)])
grove=rectangle(-2040,510,103,62)
grove_gate=segment(-2019,535,-2034,606,4.56)
plaza=rectangle(-285,-205,33,45,.095)
parks=[polygon(521156903),polygon(1396722966),gardens,grove]
lawns=[g.Polygon(p).buffer(0) for _,(p,t) in ways.items() if t.get('landuse')=='grass'
       and len(p)>3 and area.intersects(g.Polygon(p))]
hall=rectangle(339.4,-1492,126,66,.009)
square=rectangle(339.4,-1436,165,81,.009)
south_square=rectangle(339.4,-1310,164,126,.009)
galaxy=polygon(1226965486)
fountain=polygon(1294942920)
east_estate=polygon(1408270058)
station_estate=g.Polygon([(1367,-301),(1426,-440),(1536,-436),(1505,-346),(1442,-277)])
# Avoid placing inferred shops on the civic forecourt or on the main lawns.
public=[hall,square,south_square,*lawns]
pitches=[polygon(i) for i,(p,t) in ways.items() if t.get('leisure')=='pitch' and
         t.get('sport')=='soccer' and len(p)>2 and area.intersects(g.Polygon(p))]
reserved=[grove_gate,oldstreet,drum,academy,market,plaza,*parks,*pitches,*public,rectangle(1205.64,1353.5,67,85),rectangle(105,-492,28,50)]
# rank: 0 paths, 1 alleys, 2 street, 3 arterial, 4 pedestrian street, 5 railway
kinds={
    'trunk':(3,8.7),'secondary':(3,7.1),'primary':(3,8.6),
    'tertiary':(2,4.5),'pedestrian':(4,5.5),'residential':(1,2.6),
    'unclassified':(1,3.1),'service':(1,2.0),'rail':(5,2.4)}
# Jichang Avenue has three lanes each way, as reported for the underpass at
# the railway (2023). Its unnamed northbound tube belongs to the same road.
avenue_width=5.25
avenue_tube=868342846
# Beside the ramps of the underpass the pavement runs behind the retaining
# walls, so the lots there stand farther back.
underpass={868342846,868342847,868342843,1227066809}
ramps=g.box(-2200,1040,-2020,1305)
streets=[]
axes=[]
widths=[]
cuts=[]
widened=[]
for i,(p,t) in ways.items():
    key=t.get('highway',t.get('railway','')).replace('_link','')
    if key not in kinds and key not in ('path','footway','steps','cycleway'): continue
    rank,w=kinds.get(key,(0,1.55))
    name=street_name(t)
    if 'G207' in t.get('ref','') and not name:name='广海路'
    if i==49132329:name='北岸大桥'
    if i in (386979453,386979454):name='罗江大桥'
    if i in (521156949,521156952):name='鉴江大桥'
    if i==1396734522:name='鼓楼环岛'
    if rank==1 and name and '巷' not in name:w=max(w,3.25)
    one=t.get('oneway')=='yes' or t.get('junction')=='roundabout'
    if one and rank in [2,3]:w=3.7 if rank==3 else 3.3
    if name=='中山路':w=4.65
    if i==1396734522:w=3.85
    if i==49132329:w=8.7
    bridge=t.get('bridge')=='yes'
    if bridge and one:w=5.08 if name in ('罗江大桥','鉴江大桥') else 6.4
    if name=='民主桥':w=4.6
    axis=g.LineString(p).simplify(.14).intersection(area)
    for l in parts(axis,'LineString'):
        if l.length<.8:continue
        axes.append(l)
        wide=avenue_width if name=='机场大道' or i==avenue_tube else w
        if wide>w:widened.append(l.buffer(wide+1.95,quad_segs=3,join_style='round'))
        if i in underpass:widened.append(l.intersection(ramps).buffer(10.25,quad_segs=3,join_style='round'))
        streets.append([i,name,rank,wide,int(one),int(bridge),flat(l.coords)])
        widths.append(w)
        cuts.append(l.buffer(w+(.6 if rank<=1 else 1.95),quad_segs=3,join_style='round'))
# Smaller water polygons. Preserve crossings where OSM roads span a stream.
islet=polygon(28532800)
ponds=[g.Polygon(p).buffer(0) for i,(p,t) in ways.items()
       if t.get('natural')=='water' and (t.get('water') in ('pond','lake',None) or i==948165386)
       and len(p)>2 and area.intersects(g.Polygon(p))]
small=unary_union(ponds).intersection(area).difference(river.buffer(2.2))
small=small.difference(unary_union([c for c in cuts if small.intersects(c)])).simplify(.44)
small=[p for p in parts(small) if p.area>445 and p.is_valid and not len(p.interiors)]
# Lay out the city with the class widths, then trim just the lots and ponds
# beside the widened avenue. The random sequence, the order of the rows and
# with it the look of every other building stay as they are.
avenue=unary_union(widened)
sh.prepare(avenue)
shores=[q for p in small for q in (parts(p.difference(avenue)) if avenue.intersects(p) else [p]) if q.area>445]
print('Ponds and streams',len(small),flush=True)
write('streets',streets)
write('water',{
    'water':[outline(x) for x in parts(river)], 'decks':spans,
    'ponds':[outline(x) for x in shores], 'islands':[outline(islet)],
    'blocked':[outline(x) for x in parts(wet)],
    'banks':[flat(x.coords) for x in parts(bank,'LineString') if x.length>1],
    'parks':[outline(x) for x in parks], 'pitches':[outline(x) for x in pitches],
    'lawns':[outline(x) for x in lawns], 'galaxy':outline(galaxy), 'fountain':outline(fountain),
    'academy':outline(academy),'market':outline(polygon(984371176)),
    'bounds':bounds,'origin':origin,'scales':scales
})
# Sample a neighbourhood in the DSM. A DSM mixes terrain, roof and vegetation
# at 30 m resolution. Treat this strictly as a hint for typical storey counts.
dem=np.asarray(Image.open(INPUT/'dem.tif'),dtype=np.float32)
# 2020 CNBH 10 m raster in UTM zone 49N. UTM origins and the two
# basis vectors below come from the projection at our origin and at 1 km.
cnbh=np.load(INPUT/'height.npy')
by_height=0
def floors(p,fill):
    global by_height
    x,z=p.centroid.coords[0]
    y=round((22-origin[1]+z/scales[1])*3600)
    u=round((origin[0]-110+x/scales[0])*3600)
    surface=.48*dem[y,u]+.52*dem[y-1:y+2,u-1:u+2].mean()
    ground=max(11,min(25,float(dem[y-8:y+9,u-8:u+9].min())+3.7))
    scale=1.16 if p.area<130 else 1.36
    jitter=rng.uniform(-1.7,1.6)
    floor_guess=2+(float(surface)-ground)*scale/3.3+jitter
    e=461923.084+.9997573*x-.0023686*z
    n=2394575.534-.0023384*x-.9995661*z
    i=int((e-395390)/10)-6144
    j=int((2433170-n)/10)-3328
    if 1<=i<cnbh.shape[1]-1 and 1<=j<cnbh.shape[0]-1:
        clip=cnbh[j-1:j+2,i-1:i+2]
        valid=clip[np.isfinite(clip)]
        if valid.size:
            by_height+=1
            peak=float(valid.max())
            central=cnbh[j,i]
            ref=float(central) if np.isfinite(central) else float(np.median(valid))
            if p.area>323:ref=.49*ref+.51*peak
            ratio=.78 if np.isfinite(central) else .54
            if ref>24:ratio=.924
            floor_guess=(1-ratio)*floor_guess+ratio*((ref-1.03)/3.13+.39*jitter)
    if galaxy.contains(p.centroid) and p.area>4500:return 31
    # Background silhouettes visible in the public square and station photos.
    # Retain each measured footprint. The floor counts are visual estimates.
    if not fill and p.area>293 and east_estate.contains(p.centroid):
        return 27+round(jitter*1.1)
    if not fill and 420<p.area<1500 and station_estate.contains(p.centroid):
        return 22+round(jitter*1.6)
    highrise=16 if p.area>250 else 11
    if fill:highrise=8
    if (x+485)**2+(z+290)**2<235**2:highrise=6
    if -1100<x<-600 and 160<z<430:highrise=5
    return min(highrise,max(2,round(floor_guess)))

forbidden=[river.buffer(6),*[lake.buffer(1.5) for lake in small],*reserved,*cuts]
fixed=sh.STRtree(forbidden)
source=[]
infill=[]
data=[]
def clip(p):
    hits=fixed.query(p,predicate='intersects')
    if len(hits):p=p.difference(unary_union([forbidden[k] for k in hits]))
    return p
street_index=sh.STRtree(axes)
def store(p,fill):
    p=p.simplify(.43)
    if len(p.interiors)>0:p=g.Polygon(p.exterior)
    if p.area<23 or p.length**2>83*p.area or p.buffer(-1.35).is_empty:return
    storeys=floors(p,fill)
    near=False
    for k in street_index.query(p,predicate='dwithin',distance=15):
        rank=streets[k][2]
        if rank in [2,3,4] and axes[k].distance(p)<widths[k]+8:
            near=True
            break
    kind=2 if storeys>9 or p.area>920 else 0 if near else 1
    (infill if fill else source).append(p)
    data.append([int(storeys),kind,int(fill),*outline(p)])
for _,geom,h,num,src in json.loads((INPUT/'overture-wide.json').read_text(encoding='utf-8')):
    shape=affine_transform(g.shape(geom), [scales[0],0,0,-scales[1],-origin[0]*scales[0],origin[1]*scales[1]])
    if not area.intersects(shape):continue
    if not shape.is_valid:shape=shape.buffer(0)
    for p in parts(clip(shape)):
        store(p,False)
print('source',len(source),flush=True)
# Extra frontages only where the extraction has gaps. These never override
# the street plan or a measured footprint. Flag every such row for the map.
real=sh.STRtree(source)
occupied={}
def cells(p):
    x,z,X,Z=p.bounds
    for i in range(math.floor(x/48),math.floor(X/48)+1):
        for j in range(math.floor(z/48),math.floor(Z/48)+1):yield i,j
for k in sorted(range(len(axes)),key=lambda k:-streets[k][2]):
    i,name,rank,_,one,bridge,_=streets[k]
    line=axes[k];w=widths[k]
    if rank in [0,5] or bridge or i==1396734522:continue
    if rank==1 and (not name or '巷' in name):continue
    for side in (-1,1):
        if one and side==1:continue
        d=rng.uniform(1,6)
        while d<line.length-4:
            rate=1 if rank>=2 else .52
            width=rng.uniform(6.5,14) if rank!=3 else rng.uniform(10,24)
            start=line.interpolate(d)
            end=line.interpolate(min(d+width,line.length))
            d+=width+rng.uniform(.15,1.8)
            if rng.random()>rate or start.distance(end)<5.3:continue
            theta=math.atan2(end.x-start.x,end.y-start.y)
            depth=rng.uniform(8,15)
            x,z=xy((start.x+end.x)/2,(start.y+end.y)/2,side*(w+3+depth/2),0,theta)
            p=rectangle(x,z,depth,start.distance(end),theta)
            if fixed.query(p,predicate='intersects').size:continue
            if real.query(p,predicate='intersects').size:continue
            if any(p.intersects(f) for c in cells(p) for f in occupied.get(c,[])):continue
            store(p,True)
            for c in cells(p):occupied.setdefault(c,[]).append(p)
print('added',len(infill),'floors median',np.median([row[0] for row in data]),'max',max(row[0] for row in data))
# Closed pedestrian areas are plazas, not streets lined with shops.
# As at the station, remove only synthetic lots after generating the
# frontages so this local correction keeps the other districts stable.
forecourt=rectangle(1596,-217,63,21,.19)
plazas=[polygon(i) for i,(p,t) in ways.items() if t.get('area')=='yes' and
        t.get('highway')=='pedestrian' and len(p)>3 and p[0]==p[-1]]
open_ground=unary_union([forecourt,*plazas])
sh.prepare(open_ground)
# Infer a second, conservative set of residential blocks inside unmapped
# courtyards. Only use high-density CNBH observations confirmed by WorldCover.
# Missing outlines remain synthetic, even if the measured heights agree.
cover=np.load(INPUT/'landcover.npy')
def height_cell(x,z):
    e=461923.084+.9997573*x-.0023686*z
    n=2394575.534-.0023384*x-.9995661*z
    return ((2433170-n)/10).astype(int)-3328,((e-395390)/10).astype(int)-6144

def fill_interior():
    # Reserve generous no-build setbacks around public grounds and waterfronts.
    secure=[galaxy.buffer(5),rectangle(-121,-632,98,71),forecourt.buffer(26),rectangle(1613,-153,180,48,.283),
            rectangle(317,-1444,238,169),rectangle(-591,422,86,48,-.193),
            rectangle(-679,-304,57,45,.38),rectangle(-483,-262,82,116,.303),
            rectangle(-285,-205,54,63,.095),rectangle(92,-443,35,204,.025),
            *[l.buffer(12) for l,s in zip(axes,streets) if s[2]==5]]
    occupied=sh.STRtree([*source,*infill,*forbidden,*secure])
    z,x=np.mgrid[-2985:2600:5,-2955:2780:5]
    x=x.ravel();z=z.ravel()
    j,i=height_cell(x,z)
    # Demand observations in at least six of nine adjacent 10 m cells.
    valid=np.isfinite(cnbh)
    dense=sum(valid[j+u,i+v].astype(np.int8) for u in [-1,0,1] for v in [-1,0,1])
    land=(cover[(z+3300)//10,(x+3300)//10]==50)
    candidate=np.flatnonzero((dense>=6)&valid[j,i]&land)
    trial=sh.points(x[candidate],z[candidate])
    usable=np.ones(len(trial),bool)
    usable[occupied.query(trial,predicate='dwithin',distance=5.38)[0]]=False
    points=trial[usable]
    roads=street_index.nearest(points)
    # Try coherent districts first. The accepted outline must fit the open
    # gap with a small lane to either side, without trimming any original row.
    order=np.argsort(-dense[candidate[usable]],kind='stable')
    extra={}
    added=0
    dice=Random(62024)
    for k in order:
        q=points[k];r=axes[roads[k]]
        dist=r.project(q)
        v=r.interpolate(min(r.length,dist+9));u=r.interpolate(max(0,dist-9))
        a=math.atan2(v.x-u.x,v.y-u.y)
        w,d=dice.uniform(9.1,13.6),dice.uniform(15.2,22.7)
        if r.distance(q)>131:continue
        if any(f.distance(q)<5.14 for c in cells(q.buffer(5.14)) for f in extra.get(c,[])):continue
        for width,depth in [(w,d),(w*.814,d*.717),(7.6,9.1)]:
            p=rectangle(q.x,q.y,width,depth,a)
            if occupied.query(p,predicate='dwithin',distance=1.601).size:continue
            zone=list(cells(p.buffer(1.6)))
            if any(f.distance(p)<1.601 for c in zone for f in extra.get(c,[])):continue
            # Do not spill into a neighbouring field with no height signal.
            corners=np.array(p.exterior.coords[:4],float)
            cx,cz=corners[:,0],corners[:,1]
            jj,ii=height_cell(cx,cz)
            if np.count_nonzero(valid[jj,ii]&(cover[((cz+3300)//10).astype(int),((cx+3300)//10).astype(int)]==50))<3:continue
            count=floors(p,True)
            data.append([int(count),1,2,*outline(p)])
            for c in zone:extra.setdefault(c,[]).append(p)
            added+=1
            break
    print('Additional height-supported residential estimates',added)

fill_interior()
data=[row for row in data if row[2]==0 or
      not open_ground.intersects(g.Polygon(list(zip(row[3::2],row[4::2]))))]
def trim_avenue():
    split=[];gone=[]
    for k,row in enumerate(data):
        p=g.Polygon(list(zip(row[3::2],row[4::2])))
        if not avenue.intersects(p):continue
        rest=[q.simplify(.43) for q in parts(p.difference(avenue))]
        rest=[q for q in rest if q.area>=23 and q.length**2<=83*q.area and not q.buffer(-1.35).is_empty]
        rest.sort(key=lambda q:-q.area)
        if not rest:gone.append(k);continue
        data[k]=[*row[:3],*outline(rest[0])]
        split.extend([*row[:3],*outline(q)] for q in rest[1:])
    data.extend(split)
    # Move a row from the end into each gap rather than renumbering the rest.
    for k in reversed(gone):
        last=data.pop()
        if k<len(data):data[k]=last
    print('Lots beside the avenue: split',len(split),'removed',len(gone))

trim_avenue()
print('Heights with CNBH observations:',by_height)
write('buildings',data)
