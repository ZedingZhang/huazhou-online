import pyarrow.parquet as pq
import pyarrow.fs as fs
import json, shapely
import duckdb
from pathlib import Path

root = Path('.work/geo')
east, south, west, north = 110.661,21.627,110.602,21.684
db=duckdb.connect()
files=db.execute("""select assets.aws.href from read_parquet('.work/geo/collections.parquet')
where collection='building' and bbox.xmin<? and bbox.xmax>? and bbox.ymin<? and bbox.ymax>?""",(east,west,north,south)).fetchall()
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',connect_timeout=20,request_timeout=90)
out=[]
for (url,) in files:
    path=url.replace('.s3.us-west-2.amazonaws.com','').replace('https://','')
    print(path,flush=True)
    reader=pq.ParquetFile(path,filesystem=s3,pre_buffer=True)
    cols=[reader.schema.column(i).path for i in range(reader.metadata.num_columns)]
    print(reader.num_row_groups,cols[:10],flush=True)
    groups=[]
    for i in range(reader.num_row_groups):
        meta=reader.metadata.row_group(i)
        xmin,ymin,xmax,ymax=[meta.column(cols.index('bbox.'+field)).statistics for field in ['xmin','ymin','xmax','ymax']]
        if xmin.min>east or xmax.max<west or ymin.min>north or ymax.max<south:continue
        groups.append(i)
    print(groups,flush=True)
    for group in groups:
        rows=reader.read_row_group(group,columns=['id','geometry','height','num_floors','bbox','sources'])
        selected=db.sql(f"""select id,geometry,height,num_floors,sources from rows
                where bbox.xmin<{east} and bbox.ymin<{north} and bbox.xmax>{west} and bbox.ymax>{south}""").fetchall()
        print(group,len(selected),flush=True)
        for i,g,h,n,s in selected:
            p=shapely.from_wkb(bytes(g))
            out.append([i,shapely.geometry.mapping(p),h,n,[it.get('dataset') for it in s]])
print('geometries',len(out),'heights',sum(1 for v in out if v[2]),'sources',set(x for row in out for x in row[4]))
(root/'overture-wide.json').write_text(json.dumps(out),encoding='utf8')
