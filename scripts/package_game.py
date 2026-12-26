"""Create and validate the portable offline edition after npm run build."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
DOCS = ROOT / 'docs'
PAGE = DIST / '化州漫游.html'
ARCHIVE = DIST / '化州漫游-城区版.zip'


def main():
    files = {
        PAGE.name: PAGE,
        '开始游戏.txt': DOCS / '开始游戏.txt',
        'LICENSES.txt': DIST / 'LICENSES.txt',
        'docs/地理数据.md': DOCS / '地理数据.md',
        'docs/素材来源.md': DOCS / '素材来源.md',
        'docs/实景参考.md': DOCS / '实景参考.md',
    }
    for shot in sorted((DOCS / '实机').glob('*.jpg')):
        files[shot.relative_to(ROOT).as_posix()] = shot
    temporary = ARCHIVE.with_suffix('.tmp')
    with ZipFile(temporary, 'w') as archive:
        for name, path in files.items():
            entry = ZipInfo(name, date_time=(2026, 12, 26, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            method = ZIP_STORED if name.endswith('.jpg') else ZIP_DEFLATED
            archive.writestr(entry, path.read_bytes(), method, compresslevel=8)
    with ZipFile(temporary) as archive:
        if archive.testzip() or set(archive.namelist()) != set(files):
            raise ValueError('Archive failed integrity checks')
        for name, path in files.items():
            if archive.read(name) != path.read_bytes():
                raise ValueError(f'Archive content mismatch for {name}')
    temporary.replace(ARCHIVE)
    print(f'{ARCHIVE.name}  {ARCHIVE.stat().st_size:,} bytes  {len(files)} files verified')


if __name__ == '__main__':
    main()
