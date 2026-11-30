"""Validate release packages and detect already-published versions."""
import argparse
import hashlib
import json
import re
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def check(root, archive):
    package = json.loads((root / 'package.json').read_text(encoding='utf-8'))
    with zipfile.ZipFile(archive) as vsix:
        names = vsix.namelist()
        if len(names) != len(set(names)):
            raise ValueError('Duplicate VSIX entries')
        actual = json.loads(vsix.read('extension/package.json'))
        if actual != package:
            raise ValueError('Packaged manifest differs from source')
        files = [root / 'extension.cjs', root / 'sources.lock.json', root / package['icon']]
        files += list(root.glob('package.nls*.json'))
        for folder in ['translations', 'licenses']:
            files += [p for p in (root / folder).rglob('*') if p.is_file()]
        files += [p for p in (root / 'tools').iterdir() if p.suffix in ('.cjs', '.mjs', '.ps1') and p.name != 'audit_ui_ast.cjs']
        for source in files:
            name = 'extension/' + source.relative_to(root).as_posix()
            if vsix.read(name) != source.read_bytes():
                raise ValueError('Packaged content differs: ' + name)
        for source, name in [('CHANGELOG.md', 'changelog.md'), ('LICENSE', 'LICENSE.txt')]:
            if vsix.read('extension/' + name) != (root / source).read_bytes():
                raise ValueError('Packaged document differs: ' + source)
        if not vsix.read('extension/readme.md').strip():
            raise ValueError('README is empty')
    return package


def release_notes(root, tag):
    version = json.loads((root / 'package.json').read_text(encoding='utf-8'))['version']
    if not re.fullmatch(r'v\d+\.\d+\.\d+', tag) or tag != 'v' + version:
        raise ValueError('Release tag must match package.json version')
    text = (root / 'CHANGELOG.md').read_text(encoding='utf-8')
    match = re.search(r'^## ' + re.escape(version) + r' - \d{4}-\d{2}-\d{2}\s*\n(.*?)(?=^## |\Z)', text, re.M | re.S)
    if not match or not match.group(1).strip():
        raise ValueError('Dated changelog entry is required')
    return match.group(1).strip()


def registry_status(archive):
    with zipfile.ZipFile(archive) as vsix:
        package = json.loads(vsix.read('extension/package.json'))
    identity = [package['publisher'], package['name'], package['version']]
    if any(not re.fullmatch(r'[A-Za-z0-9_.-]+', part) for part in identity):
        raise ValueError('Invalid extension identity')
    url = 'https://open-vsx.org/api/' + '/'.join(identity)
    try:
        with urllib.request.urlopen(url, timeout=60) as response:
            metadata = json.load(response)
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return 'missing'
        raise
    download = metadata['files']['download']
    if not download.startswith('https://open-vsx.org/'):
        raise ValueError('Unexpected registry download origin')
    with urllib.request.urlopen(download, timeout=60) as response:
        digest = hashlib.sha256(response.read()).hexdigest()
    if digest != hashlib.sha256(Path(archive).read_bytes()).hexdigest():
        raise ValueError('This version is already published with different bytes; use a new version')
    return 'published'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['check', 'notes', 'registry'])
    parser.add_argument('value')
    args = parser.parse_args()
    if args.command == 'check':
        package = check(ROOT, args.value)
        print(f"Verified {package['publisher']}.{package['name']} {package['version']}")
    elif args.command == 'notes':
        print(release_notes(ROOT, args.value))
    else:
        print(registry_status(args.value))
