"""Copy an authorized original archive to a private, isolated local runtime."""
from pathlib import Path
import argparse
import hashlib
import json
import shutil
import xml.etree.ElementTree as ET


def prepare(source, destination):
    source = Path(source).resolve(strict=True)
    destination = Path(destination).resolve()
    if not all((source / p).is_file() for p in ['Bin/FarmSTEPS.exe', 'Input/ROTAT.mdb', 'Input/DE.mdb']):
        raise ValueError('Source must be the extracted original package root')
    if destination == source or source in destination.parents or destination in source.parents:
        raise ValueError('Runtime must be separate from the source archive')
    if destination.exists():
        raise ValueError('Destination already exists; use a new empty runtime directory')
    destination.mkdir(parents=True)
    for folder in ['Bin', 'Input', 'Docs', 'R']:
        if (source / folder).is_dir():
            shutil.copytree(source / folder, destination / folder)
    (destination / 'Output').mkdir()
    for name in ['applConfig.FarmSTEPS.ini', 'applConfig.ROTATplus.ini']:
        p = destination / 'Bin' / name
        if not p.exists():
            continue
        tree = ET.parse(p)
        for element in tree.getroot().findall('element'):
            setting = element.findtext('name')
            if setting in ('InputDirectoryPath', 'OutputDirectoryPath'):
                element.find('value').text = str(destination / ('Input' if setting.startswith('Input') else 'Output')) + '\\'
        tree.write(p, encoding='utf-8', xml_declaration=True)
    record = {'source': str(source), 'runtime': str(destination), 'originalExeSha256': hashlib.sha256((source / 'Bin/FarmSTEPS.exe').read_bytes()).hexdigest(), 'notice': 'Private original runtime; no automatic mapping of browser extension projects to MDB.'}
    (destination / 'runtime-record.json').write_text(json.dumps(record, indent=2), encoding='utf-8')
    return record


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--destination', type=Path, default=Path(__file__).resolve().parents[1] / '.data-cache' / 'farmsteps-runtime')
    args = parser.parse_args()
    result = prepare(args.source, args.destination)
    print(json.dumps({'ready': True, 'runtime': result['runtime'], 'originalExeSha256': result['originalExeSha256']}))
