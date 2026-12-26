"""Rebuild the four offline city layers. Run from the project root (Python 3.12)."""
from pathlib import Path
import subprocess
import sys
import json

cache = Path('.work/geo')
cache.mkdir(parents=True, exist_ok=True)
Path('src/geo').mkdir(parents=True, exist_ok=True)

def acquire(name, url):
    path = cache / name
    if path.is_file() and path.stat().st_size:
        return path
    tmp = path.with_suffix(path.suffix + '.part')
    print('Downloading', name, flush=True)
    subprocess.run(['curl', '-fSL', '--retry', '2', '--user-agent',
                    'HuazhouWalk/2.0 (local offline map build)', url, '-o', str(tmp)], check=True)
    tmp.replace(path)
    return path

def run(script):
    subprocess.run([sys.executable, str(Path(__file__).with_name(script))], check=True)

# The OSM endpoint returns the current map, not a historical snapshot. Only
# request this one small extract, and reuse it during subsequent builds.
osm = acquire('wider.json', 'https://api.openstreetmap.org/api/0.6/map.json?bbox=110.602,21.627,110.661,21.684')
if not json.loads(osm.read_text(encoding='utf-8')).get('elements'):
    raise ValueError(f'Invalid OSM extract {osm}')
if not (cache / 'overture-wide.json').is_file():
    acquire('collections.parquet','https://stac.overturemaps.org/2026-12-16.0/collections.parquet')
    run('building_extract.py')
tile = 'Copernicus_DSM_COG_10_N21_00_E110_00_DEM'
acquire('dem.tif', f'https://copernicus-dem-30m.s3.amazonaws.com/{tile}/{tile}.tif')
run('height_tiles.py')
run('landcover.py')
run('build_city.py')
