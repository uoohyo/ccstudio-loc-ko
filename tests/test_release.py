import importlib.util
import io
import json
import tempfile
import unittest
import urllib.error
import zipfile
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('release', Path(__file__).resolve().parents[1] / 'tools/release.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.package = {'name': 'ccstudio-loc-ko', 'publisher': 'uoohyo', 'version': '0.1.0', 'icon': 'imgs/icon.png'}
        self.files = {'package.json': json.dumps(self.package), 'extension.cjs': 'runtime', 'sources.lock.json': '{}',
                      'imgs/icon.png': 'image', 'translations/main.i18n.json': '{}', 'licenses/source.txt': 'license',
                      'tools/launch.mjs': 'launcher', 'LICENSE': 'license',
                      'CHANGELOG.md': '# Changelog\n\n## 0.1.0 - 2026-11-30\n\n- First release.\n'}
        for name, content in self.files.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding='utf-8')
        self.archive = self.root / 'pack.vsix'
        self.pack()

    def pack(self, changes=None):
        names = {'LICENSE': 'LICENSE.txt', 'CHANGELOG.md': 'changelog.md'}
        entries = {'extension/' + names.get(name, name): content for name, content in self.files.items()}
        entries['extension/readme.md'] = 'Package documentation'
        entries.update(changes or {})
        with zipfile.ZipFile(self.archive, 'w') as archive:
            for name, value in entries.items():
                archive.writestr(name, value)

    def test_matching_source_is_accepted(self):
        self.assertEqual(release.check(self.root, self.archive), self.package)

    def test_development_source_scanner_is_not_required_in_the_vsix(self):
        (self.root / 'tools/audit_ui_ast.cjs').write_text('development scanner')
        self.assertEqual(release.check(self.root, self.archive), self.package)

    def test_changed_runtime_or_manifest_is_rejected(self):
        for name in ['extension/extension.cjs', 'extension/translations/main.i18n.json', 'extension/package.json']:
            self.pack({name: '{"changed":true}'})
            with self.assertRaises(ValueError):
                release.check(self.root, self.archive)

    def test_changed_icon_is_rejected(self):
        (self.root / 'imgs/icon.png').write_text('replacement')
        with self.assertRaises(ValueError):
            release.check(self.root, self.archive)

    def test_tag_and_changelog_are_required(self):
        self.assertIn('First release', release.release_notes(self.root, 'v0.1.0'))
        for tag in ['v0.2.0', 'main', 'v0.1.0;echo unsafe']:
            with self.assertRaises(ValueError):
                release.release_notes(self.root, tag)
        (self.root / 'CHANGELOG.md').write_text('## Unreleased\n')
        with self.assertRaises(ValueError):
            release.release_notes(self.root, 'v0.1.0')

    def test_only_not_found_allows_new_upload(self):
        for code, expected in [(404, 'missing'), (403, None), (500, None)]:
            with patch.object(release.urllib.request, 'urlopen', side_effect=urllib.error.HTTPError('url', code, 'error', {}, None)):
                if expected:
                    self.assertEqual(release.registry_status(self.archive), expected)
                else:
                    with self.assertRaises(urllib.error.HTTPError):
                        release.registry_status(self.archive)

    def test_existing_version_requires_identical_bytes(self):
        metadata = json.dumps({'files': {'download': 'https://open-vsx.org/api/file.vsix'}}).encode()
        for data, matches in [(self.archive.read_bytes(), True), (b'different package', False)]:
            with patch.object(release.urllib.request, 'urlopen', side_effect=[io.BytesIO(metadata), io.BytesIO(data)]):
                if matches:
                    self.assertEqual(release.registry_status(self.archive), 'published')
                else:
                    with self.assertRaises(ValueError):
                        release.registry_status(self.archive)


if __name__ == '__main__':
    unittest.main()
