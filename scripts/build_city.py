"""Build the distributable local-metre city database. See docs/地理数据.md for inputs."""
import json
import math
from pathlib import Path
from random import Random

import numpy as np
import shapely as sh
from shapely import geometry as g
from shapely.affinity import affine_transform
from shapely.ops import unary_union

from estates import estates

INPUT = Path('.work/geo')
OUT = Path('src/geo')
OUT.mkdir(parents=True, exist_ok=True)
rng = Random(40090)
bounds = (-2860, -2690, 2260, 2230)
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
# 3D-GloBFP gives each footprint its own height estimate. Unlike the CNBH
# raster it follows the relief of the surface model and falls from the old
# town towards the villages. Use it for the ordinary houses.
survey=json.loads((INPUT/'globfp.json').read_text(encoding='utf-8'))
houses=[g.Polygon([project(*q) for q in ring]).buffer(0) for _,ring in survey]
tall=np.array([h for h,_ in survey])
by_outline=sh.STRtree(houses)
ordinary=np.array([p.area<500 for p in houses])
around=sh.STRtree([p.centroid for p in houses])
def neighbourhood(c):
    for r in (45,90,180,400):
        k=around.query(c,predicate='dwithin',distance=r)
        k=k[ordinary[k]]
        if len(k)>5:return float(np.median(tall[k]))
    return 8.
def measured(p):
    best,overlap=None,.3*p.area
    for k in by_outline.query(p,predicate='intersects'):
        a=p.intersection(houses[k]).area
        if a>overlap:best,overlap=float(tall[k]),a
    return best
by_height=0
def floors(p,fill):
    global by_height
    c=p.centroid
    if galaxy.contains(c) and p.area>4500:return 31
    h=neighbourhood(c)
    own=None if fill else measured(p)
    if own is not None:
        by_height+=1
        # A single estimate is off by several metres. Lean on the street, and
        # do not let the glow of a nearby tower lift a family house.
        h=.5*min(own,24)+.5*min(h,21)
    wide=p.area>650 and (own or h)<9.5
    guess=min(h,21)/3.25+.3+rng.uniform(-.55,.55)*(1.6 if fill else 1)
    top=3 if wide else 6 if p.area<60 else 9 if p.area>300 else 8
    if (c.x+485)**2+(c.y+290)**2<235**2:top=min(top,6)
    if -1100<c.x<-600 and 160<c.y<430:top=min(top,5)
    return min(top,max(2,round(guess)))

# CNBH marks where there were buildings in 2020 and shows the taller estates.
cnbh=np.load(INPUT/'height.npy')
cover=np.load(INPUT/'landcover.npy')
def height_cell(x,z):
    e=461923.084+.9997573*x-.0023686*z
    n=2394575.534-.0023384*x-.9995661*z
    return ((2433170-n)/10).astype(int)-3328,((e-395390)/10).astype(int)-6144
def built_corners(p):
    c=np.array(p.exterior.coords[:4],float)
    j,i=height_cell(c[:,0],c[:,1])
    land=cover[((c[:,1]+3300)//10).astype(int),((c[:,0]+3300)//10).astype(int)]==50
    return np.count_nonzero(np.isfinite(cnbh[j,i])&land)

zones=[polygon(row[0]) if isinstance(row[0],int) else g.Polygon(row[0]) for row in estates]
estate_index=sh.STRtree(zones)
def estate(p):
    k=estate_index.query(p.centroid,predicate='intersects')
    return int(k[0]) if len(k) else -1
def box(p):
    """Length, width and heading of the long side of the tightest rectangle."""
    r=p.minimum_rotated_rectangle.exterior.coords
    a,b=math.dist(r[0],r[1]),math.dist(r[1],r[2])
    u,v=(r[0],r[1]) if a>b else (r[1],r[2])
    return max(a,b),min(a,b),math.atan2(v[0]-u[0],v[1]-u[1])
def tower(p):
    k=estate(p)
    if k<0 or not 180<p.area<2600:return None
    length,width,_=box(p)
    if not 8<width<34:return None
    c=p.centroid
    j,i=height_cell(np.array([c.x]),np.array([c.y]))
    near=cnbh[j[0]-1:j[0]+2,i[0]-1:i[0]+2]
    near=near[np.isfinite(near)]
    if near.size and near.max()<20 and (measured(p) or 0)<40:return None
    return k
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
def store(p,fill,high=0):
    p=p.simplify(.43)
    if len(p.interiors)>0:p=g.Polygon(p.exterior)
    # Simplifying and rounding can fold a narrow courtyard over itself.
    p=g.Polygon(np.round(p.exterior.coords,1))
    if not p.is_valid:
        p=max(parts(p.buffer(-.3).buffer(.3,join_style='mitre')),key=lambda q:q.area,default=g.Polygon())
        p=g.Polygon(np.round(p.simplify(.43).exterior.coords,1))
        if not p.is_valid:p=p.minimum_rotated_rectangle
    if p.area<23 or p.length**2>83*p.area or p.buffer(-1.35).is_empty:return
    if high:storeys=high
    else:
        storeys=floors(p,fill)
        # Only the podium shops stand between the towers of an estate and
        # the street. Anything taller there is a tower.
        if fill and estate(p)>=0:storeys=min(storeys,3)
    near=False
    for k in street_index.query(p,predicate='dwithin',distance=15):
        rank=streets[k][2]
        if rank in [2,3,4] and axes[k].distance(p)<widths[k]+8:
            near=True
            break
    kind=2 if storeys>9 or p.area>920 else 0 if near else 1
    (infill if fill else source).append(p)
    data.append([int(storeys),kind,int(fill),*outline(p)])
def terrace(p):
    """Cut a long merged outline into the family houses that share its walls."""
    length,width,a=box(p)
    if not (15<length<130 and 6<width<20 and length>1.75*width and p.area>.78*length*width) or estate(p)>=0:
        return [p]
    if any(q.intersects(p) for q in schools):return [p]
    n=round(length/9.6)
    c=p.minimum_rotated_rectangle.centroid
    out=[]
    for k in range(n):
        x,z=xy(c.x,c.y,0,((k+.5)/n-.5)*length,a)
        out.extend(q for q in parts(p.intersection(rectangle(x,z,width+4,length/n,a))) if q.area>1)
    return out if all(q.area>40 for q in out) else [p]
schools=[polygon(i) for i,(p,t) in ways.items() if t.get('amenity') in ('school','college','hospital','townhall') and len(p)>3]
standing=[[] for _ in estates]
for _,geom,h,num,src in json.loads((INPUT/'overture-wide.json').read_text(encoding='utf-8')):
    shape=affine_transform(g.shape(geom), [scales[0],0,0,-scales[1],-origin[0]*scales[0],origin[1]*scales[1]])
    if not area.intersects(shape):continue
    if not shape.is_valid:shape=shape.buffer(0)
    for p in parts(clip(shape)):
        k=tower(p)
        if k is not None:
            standing[k].append(p)
            store(p,False,estates[k][1]+rng.randint(-2,2))
        else:
            for unit in terrace(p):store(unit,False)
print('source',len(source),flush=True)
# Complete the estates that are only partly mapped. The plan has two wings
# to the south around a recessed bay, the usual one for these flats.
def slab(x,z,w,a):
    d,r=8.,w/6
    return g.Polygon([xy(x,z,u,v,a) for u,v in [(-w/2,-d),(w/2,-d),(w/2,d),(r,d),(r,d-3.4),(-r,d-3.4),(-r,d),(-w/2,d)]])
def complete(k):
    _,storeys,a,w,count=estates[k]
    zone=zones[k].intersection(area)
    if zone.is_empty:return 0
    x1,z1,x2,z2=zone.bounds
    c=zone.centroid;r=math.hypot(x2-x1,z2-z1)/2
    best=[]
    # Try a few offsets of the grid and keep the one that holds the most.
    for su in range(3):
        for sv in range(3):
            got=[]
            for j in range(-20,21):
                for i in range(-20,21):
                    u,v=(i+su/3)*(w+9),(j+sv/3)*43
                    if abs(u)>r or abs(v)>r or len(standing[k])+len(got)>=count:continue
                    p=slab(*xy(c.x,c.y,u,v,a),w,a)
                    if not zone.contains(p) or fixed.query(p,predicate='dwithin',distance=3).size:continue
                    if real.query(p,predicate='dwithin',distance=2.5).size:continue
                    if any(q.distance(p)<15 for q in standing[k]):continue
                    got.append(p)
            if len(got)>len(best):best=got
    for p in best:
        standing[k].append(p)
        store(p,2,storeys+rng.randint(-2,2))
    return len(best)
real=sh.STRtree(source)
mapped=sum(map(len,standing))
print('Estate towers mapped',mapped,'added',sum(complete(k) for k in range(len(estates))))
# Extra frontages only where the extraction has gaps. These never override
# the street plan or a measured footprint. Flag every such row for the map.
real=sh.STRtree([*source,*infill])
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
            width=rng.uniform(8.2,13.4)
            start=line.interpolate(d)
            end=line.interpolate(min(d+width,line.length))
            d+=width+(rng.uniform(1.4,3.6) if rng.random()<.12 else .04)
            if rng.random()>rate or start.distance(end)<5.3:continue
            theta=math.atan2(end.x-start.x,end.y-start.y)
            depth=rng.uniform(8,15)
            x,z=xy((start.x+end.x)/2,(start.y+end.y)/2,side*(w+3+depth/2),0,theta)
            p=rectangle(x,z,depth,start.distance(end),theta)
            if fixed.query(p,predicate='intersects').size:continue
            # Many roads run past fields, hills and the lake. Build only where
            # both rasters saw buildings, not along every kerb.
            if built_corners(p)<3:continue
            if real.query(p,predicate='intersects').size:continue
            if any(p.intersection(f).area>.3 for c in cells(p) for f in occupied.get(c,[])):continue
            store(p,1)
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
def fill_interior():
    # Reserve generous no-build setbacks around public grounds and waterfronts.
    secure=[galaxy.buffer(5),polygon(1398871043),rectangle(-121,-632,98,71),forecourt.buffer(26),rectangle(1613,-153,180,48,.283),
            rectangle(317,-1444,238,169),rectangle(-591,422,86,48,-.193),
            rectangle(-679,-304,57,45,.38),rectangle(-483,-262,82,116,.303),
            rectangle(-285,-205,54,63,.095),rectangle(92,-443,35,204,.025),
            *[z.buffer(4) for z in zones],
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
    # Start in the densest districts. Grow each house into a terrace along
    # the lane it faces, wall to wall, with a passage behind the row.
    order=np.argsort(-dense[candidate[usable]],kind='stable')
    extra={}
    added=0
    dice=Random(62024)
    for k in order:
        q=points[k];r=axes[roads[k]]
        if r.distance(q)>131:continue
        dist=r.project(q)
        v=r.interpolate(min(r.length,dist+9));u=r.interpolate(max(0,dist-9))
        a=math.atan2(v.x-u.x,v.y-u.y)
        depth=dice.uniform(9.4,13)
        row=[]
        def place(at,length):
            nonlocal added
            x,z=xy(q.x,q.y,0,at,a)
            p=rectangle(x,z,depth,length,a)
            if occupied.query(p,predicate='dwithin',distance=.9).size:return False
            zone=list(cells(p.buffer(2.2)))
            if any(f.distance(p)<2.2 and not any(f is o for o in row) for c in zone for f in extra.get(c,[])):return False
            # Do not spill into a neighbouring field with no height signal.
            if built_corners(p)<3:return False
            data.append([floors(p,True),1,2,*outline(p)])
            row.append(p)
            for c in zone:extra.setdefault(c,[]).append(p)
            added+=1
            return True
        first=dice.uniform(8.4,11.6)
        if not place(0,first):
            depth=8.8;first=7.6
            if not place(0,first):continue
        for side in (-1,1):
            end=first/2
            while end<46:
                length=dice.uniform(8.4,11.6)
                if not place(side*(end+length/2+.02),length):
                    length=6.2
                    if not place(side*(end+length/2+.02),length):break
                end+=length+.02
    print('Terraced houses inferred inside the blocks',added)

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
print('Houses with their own height estimate:',by_height)
write('buildings',data)
# WorldCover sees an estate as one built-up patch. The ground between its
# towers is planted: lawns with groups of trees, paved only beside the walls.
def landscape():
    ground=cover.copy()
    dice=Random(5310)
    placed=sh.STRtree([g.Polygon(list(zip(r[3::2],r[4::2]))) for r in data])
    for zone in zones:
        sh.prepare(zone)
        x1,z1,x2,z2=zone.bounds
        for j in range(int(z1+3300)//10,int(z2+3300)//10+1):
            for i in range(int(x1+3300)//10,int(x2+3300)//10+1):
                p=g.Point(i*10-3295,j*10-3295)
                if ground[j,i]!=50 or not zone.contains(p):continue
                if placed.query(p,predicate='dwithin',distance=6).size or fixed.query(p,predicate='dwithin',distance=4).size:continue
                ground[j,i]=10 if dice.random()<.42 else 30
    runs=[]
    prev=-1
    for value in ground.flatten().tolist():
        if value!=prev:runs.extend([value,1]);prev=value
        else:runs[-1]+=1
    write('cover',{'origin':[-3300,-3300],'step':10,'size':660,'rle':runs})
landscape()
