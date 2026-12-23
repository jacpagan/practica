"""Render the site's fixed translated text with installed macOS language voices."""
import concurrent.futures
import json
import pathlib
import subprocess
import tempfile

root = pathlib.Path(__file__).resolve().parent
jobs = json.loads((root / 'localized-audio-jobs.json').read_text())

def render(job):
    target = root / 'site/audio' / job['file']
    if target.exists():
        return
    with tempfile.TemporaryDirectory(prefix='songwriting-language-') as temp:
        folder = pathlib.Path(temp)
        text, speech = folder / 'words.txt', folder / 'speech.aiff'
        text.write_text(job['text'])
        subprocess.run(['say', '-v', job['voice'], '-r', '165', '-f', str(text), '-o', str(speech)], check=True, capture_output=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(speech), '-codec:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-ac', '1', '-y', str(target)], check=True, capture_output=True)

if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for number, _ in enumerate(pool.map(render, jobs), 1):
            if number % 40 == 0:
                print(f'{number}/{len(jobs)} recordings ready', flush=True)
    print(f'{len(jobs)} Spanish and French recordings ready', flush=True)
