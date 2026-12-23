"""Update only the existing songwriting static site from an immutable source commit."""
import hashlib
import json
import os
import pathlib
import re
import shutil
import sys
import tarfile
import tempfile
import urllib.request

sha = sys.argv[1]
assert re.fullmatch(r'[0-9a-f]{40}', sha)
root = pathlib.Path('/opt/songwriting')
current = root / 'current'
assert current.is_symlink(), 'Expected the existing songwriting release link'
previous = current.resolve()
assert previous.is_relative_to(root / 'releases')
release = root / 'releases' / ('iphone-' + sha) / 'site'
allowed = {'localized-audio.js', 'translations.js', 'language.js', 'challenges.js', 'index.html', 'reader.css', 'lessons.js', 'reading-support.js', 'read-aloud.js',
           'card-reader.js', 'card-audio.js', 'card-word-timings.js', 'workshop.css', 'lesson-app.js', 'lesson-view.js', 'narration.js'}

def health():
    for url in ['https://practica.jpagan.com/health', 'https://quotespeak.jpagan.com/health/', 'https://jpagan.com']:
        with urllib.request.urlopen(url, timeout=30) as response:
            assert response.status == 200, url

health()
if not release.exists():
    shutil.copytree(previous, release)
with tempfile.NamedTemporaryFile(suffix='.tar.gz') as download:
    with urllib.request.urlopen('https://codeload.github.com/jacpagan/practica/tar.gz/' + sha, timeout=90) as response:
        shutil.copyfileobj(response, download)
    download.flush()
    prefix = 'practica-' + sha + '/scripts/songwriting/site/'
    count = 0
    with tarfile.open(download.name) as archive:
        for member in archive:
            if not member.name.startswith(prefix) or member.isdir():
                continue
            name = member.name[len(prefix):]
            assert member.isfile() and not member.issym() and not member.islnk()
            assert name in allowed or re.fullmatch(r'audio/[0-9a-f]{24}\.mp3', name) or re.fullmatch(r'images/[a-z-]+\.svg', name), name
            target = release / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.extractfile(member).read())
            target.chmod(0o644)
            count += 1
    assert count >= 291, 'Incomplete source archive'
assert 'card-audio.js' in (release / 'index.html').read_text()
assert 'card-word-timings.js' in (release / 'index.html').read_text()
assert (release / 'card-word-timings.js').is_file()
assert len(list((release / 'audio').glob('*.mp3'))) >= 271
manifest_text = (release / 'localized-audio.js').read_text()
manifest = json.loads(manifest_text.split('=', 1)[1].strip().removesuffix(';'))
for language in ['es', 'fr']:
    assert len(manifest[language]) >= 350
    for entry in manifest[language].values():
        assert re.fullmatch(r'audio/[0-9a-f]{24}\.mp3', entry['src'])
        assert (release / entry['src']).stat().st_size > 1000
next_link = root / ('next-' + sha)
next_link.symlink_to(release)
os.replace(next_link, current)
try:
    with urllib.request.urlopen('https://songwriting.jpagan.com/index.html?release=' + sha, timeout=30) as response:
        assert response.read() == (release / 'index.html').read_bytes()
    with urllib.request.urlopen('https://songwriting.jpagan.com/card-word-timings.js?release=' + sha, timeout=30) as response:
        assert response.read() == (release / 'card-word-timings.js').read_bytes()
    for name in ['translations.js', 'language.js', 'localized-audio.js', 'card-reader.js', 'challenges.js']:
        with urllib.request.urlopen('https://songwriting.jpagan.com/' + name + '?release=' + sha, timeout=30) as response:
            assert response.read() == (release / name).read_bytes(), name
    sample = sorted((release / 'audio').glob('*.mp3'))[0]
    request = urllib.request.Request('https://songwriting.jpagan.com/audio/' + sample.name, headers={'Range': 'bytes=0-1023'})
    with urllib.request.urlopen(request, timeout=30) as response:
        assert response.status == 206, 'Audio seeking requires HTTP byte ranges'
    for language in ['es', 'fr']:
        assert len(manifest[language]) >= 350
        entry = next(iter(manifest[language].values()))
        asset = entry['src']
        assert re.fullmatch(r'audio/[0-9a-f]{24}\.mp3', asset)
        request = urllib.request.Request('https://songwriting.jpagan.com/' + asset, headers={'Range': 'bytes=0-1023'})
        with urllib.request.urlopen(request, timeout=30) as response:
            assert response.status == 206, language + ' narration does not support byte ranges'
            assert response.read() == (release / asset).read_bytes()[:1024], language
    health()
except Exception:
    next_link.symlink_to(previous)
    os.replace(next_link, current)
    raise
print('Activated', count, 'static assets from', sha, '; previous release retained at', previous)
