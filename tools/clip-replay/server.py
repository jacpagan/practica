"""Loopback-only recorded-clip experiment; no outbound requests or cloud storage."""

import argparse
import json
import math
import mimetypes
import os
from pathlib import Path
import re
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse
import uuid
import webbrowser

ROOT = Path(__file__).resolve().parents[2]
WEB = Path(__file__).parent / 'web'
PRIVATE = ROOT / 'local-drumming'
MAX_VIDEO_BYTES = 600 * 1024 * 1024
ID = re.compile(r'^[a-f0-9]{32}$')


def write_json(path, value):
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(value, allow_nan=False))
    temporary.replace(path)


class Experiment:
    def __init__(self, directory=PRIVATE, binary=None):
        self.directory = Path(directory)
        self.binary = binary or PRIVATE / 'bin/clip-tracker'
        self.directory.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.directory.chmod(0o700)
        for name in ['inputs', 'runs']:
            destination = self.directory / name
            destination.mkdir(parents=True, exist_ok=True, mode=0o700)
            destination.chmod(0o700)
        self.lock = threading.Lock()
        self.active = None
        self.states = {}

    def clip(self, identity):
        if not ID.fullmatch(identity):
            raise ValueError('Unknown clip.')
        path = self.directory / 'inputs' / f'{identity}.json'
        data = json.loads(path.read_text())
        return data, self.directory / 'inputs' / data['stored_name']

    def clips(self):
        values = []
        for path in sorted((self.directory / 'inputs').glob('*.json'), reverse=True):
            try:
                data = json.loads(path.read_text())
                self.clip(data['id'])
                values.append({key: data[key] for key in ['id', 'name', 'size', 'imported_at']})
            except (ValueError, OSError, KeyError):
                continue
        return sorted(values, key=lambda clip: clip['imported_at'], reverse=True)

    def start(self, payload):
        clip, source = self.clip(str(payload.get('clip_id', '')))
        start = float(payload['start_seconds'])
        if not math.isfinite(start) or not 0 <= start < 120:
            raise ValueError('Choose a start time within a two-minute clip.')
        request = {'video_path': str(source), 'start_seconds': start}
        for hand in ['left', 'right']:
            point = payload[hand]
            x, y = float(point['x']), float(point['y'])
            if not all(math.isfinite(value) and 0 <= value <= 1 for value in [x, y]):
                raise ValueError('Select both tips inside the video.')
            request[hand] = {'x': x, 'y': y}
        with self.lock:
            if self.active:
                raise ValueError('A run is already active. Wait for it to finish.')
            identity = uuid.uuid4().hex
            destination = self.directory / 'runs' / identity
            destination.mkdir(mode=0o700)
            write_json(destination / 'request.json', request)
            self.states[identity] = {'id': identity, 'status': 'running', 'frames': 0, 'clip_id': clip['id']}
            self.active = identity
        threading.Thread(target=self.analyze, args=(identity, destination), daemon=True).start()
        return identity

    def analyze(self, identity, destination):
        process = None
        try:
            with (destination / 'engine.log').open('w') as errors:
                process = subprocess.Popen([str(self.binary), str(destination / 'request.json')],
                                           stdout=subprocess.PIPE, stderr=errors, text=True)
                # Offline analysis may be slower than replay on the owner's Intel Mac.
                timer = threading.Timer(900, process.kill)
                timer.start()
                try:
                    result = None
                    for line in process.stdout:
                        message = json.loads(line)
                        if message['type'] == 'progress':
                            with self.lock:
                                self.states[identity].update(message)
                        elif message['type'] == 'error':
                            raise ValueError(message['message'])
                        elif message['type'] == 'result':
                            result = message
                    code = process.wait()
                    if code or result is None:
                        raise ValueError('Analysis stopped. The original clip is retained; check the local engine log.')
                    result['clip_id'] = self.states[identity]['clip_id']
                    result['run_id'] = identity
                    write_json(destination / 'result.json', result)
                    with self.lock:
                        self.states[identity]['status'] = 'complete'
                finally:
                    timer.cancel()
        except (OSError, ValueError, KeyError) as error:
            if process and process.poll() is None:
                process.kill()
                process.wait()
            with self.lock:
                self.states[identity].update(status='failed', error=str(error))
        finally:
            if process and process.stdout:
                process.stdout.close()
            with self.lock:
                self.active = None

    def state(self, identity):
        if not ID.fullmatch(identity):
            raise ValueError('Unknown run.')
        destination = self.directory / 'runs' / identity
        with self.lock:
            state = dict(self.states.get(identity, {}))
        result_path = destination / 'result.json'
        if result_path.exists():
            state.update(id=identity, status='complete', result=json.loads(result_path.read_text()))
            review_path = destination / 'reviews.json'
            state['reviews'] = json.loads(review_path.read_text()) if review_path.exists() else []
        if not state:
            raise ValueError('Run not available. Start another run; existing files remain on disk.')
        return state

    def review(self, identity, payload):
        state = self.state(identity)
        if state['status'] != 'complete':
            raise ValueError('Wait for analysis to finish.')
        index = payload['frame_index']
        hand, verdict = payload['hand'], payload['verdict']
        if hand not in ['left', 'right'] or verdict not in ['correct', 'wrong', 'unclear']:
            raise ValueError('Invalid review.')
        frame = next((row for row in state['result']['frames'] if row['frame_index'] == index), None)
        if frame is None:
            raise ValueError('Unknown source frame.')
        review = {'frame_index': index, 't_seconds': frame['t_seconds'], 'hand': hand,
                  'verdict': verdict, 'source': 'owner_visual_check'}
        with self.lock:
            path = self.directory / 'runs' / identity / 'reviews.json'
            existing = json.loads(path.read_text()) if path.exists() else []
            existing = [row for row in existing if (row['frame_index'], row['hand']) != (index, hand)]
            existing.append(review)
            write_json(path, existing)
        return existing


class Handler(BaseHTTPRequestHandler):
    server_version = 'PracticaLocalReplay/1'

    def log_message(self, *_):
        pass  # Do not print private filenames or request contents.

    def allowed(self, mutation=False):
        expected = f'127.0.0.1:{self.server.server_port}'
        origin = self.headers.get('Origin')
        return self.headers.get('Host') == expected and (not mutation or origin == f'http://{expected}')

    def send_headers(self, status, size, content_type='application/json', extra=None):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(size))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Content-Security-Policy', "default-src 'self'; media-src 'self' blob:; connect-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'; form-action 'none'")
        for key, value in (extra or {}).items():
            self.send_header(key, value)
        self.end_headers()

    def reply(self, value, status=200):
        body = json.dumps(value, allow_nan=False).encode()
        self.send_headers(status, len(body))
        if self.command != 'HEAD':
            self.wfile.write(body)

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if not self.allowed():
            return self.reply({'error': 'Open the loopback address printed by the launcher.'}, 403)
        route = urlparse(self.path).path
        try:
            if route == '/api/clips':
                return self.reply({'clips': self.server.experiment.clips()})
            if route.startswith('/api/runs/'):
                return self.reply(self.server.experiment.state(route.split('/')[-1]))
            if route.startswith('/video/'):
                _, path = self.server.experiment.clip(route.split('/')[-1])
                return self.video(path)
            assets = {'/': 'index.html', '/app.js': 'app.js', '/helpers.mjs': 'helpers.mjs', '/style.css': 'style.css'}
            if route not in assets:
                return self.reply({'error': 'Not found.'}, 404)
            path = WEB / assets[route]
            body = path.read_bytes()
            content_type = 'text/javascript' if path.suffix in ['.js', '.mjs'] else mimetypes.guess_type(path)[0]
            self.send_headers(200, len(body), content_type)
            if self.command != 'HEAD':
                self.wfile.write(body)
        except (ValueError, KeyError, OSError):
            self.reply({'error': 'The requested local item was not found.'}, 404)

    def video(self, path):
        size = path.stat().st_size
        start, end = 0, size - 1
        requested = self.headers.get('Range') if self.command == 'GET' else None
        if requested:
            match = re.fullmatch(r'bytes=(\d*)-(\d*)', requested)
            if not match or not any(match.groups()):
                self.send_headers(416, 0, extra={'Content-Range': f'bytes */{size}'})
                return
            first, last = match.groups()
            if first:
                start, end = int(first), min(int(last), size - 1) if last else size - 1
            else:
                start = max(0, size - int(last))
            if start > end or start >= size:
                self.send_headers(416, 0, extra={'Content-Range': f'bytes */{size}'})
                return
        extra = {'Accept-Ranges': 'bytes'}
        if requested:
            extra['Content-Range'] = f'bytes {start}-{end}/{size}'
        self.send_headers(206 if requested else 200, end - start + 1, mimetypes.guess_type(path)[0] or 'video/mp4', extra)
        if self.command == 'HEAD':
            return
        with path.open('rb') as source:
            source.seek(start)
            remaining = end - start + 1
            while remaining:
                chunk = source.read(min(1024 * 1024, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)

    def do_POST(self):
        if not self.allowed(mutation=True):
            return self.reply({'error': 'Requests must come from this local page.'}, 403)
        parsed = urlparse(self.path)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if parsed.path == '/api/clips':
                if not 0 < size <= MAX_VIDEO_BYTES:
                    return self.reply({'error': 'Choose a video up to 600 MiB and no longer than two minutes.'}, 413)
                name = Path(parse_qs(parsed.query).get('name', ['clip.mov'])[0]).name[:180]
                suffix = Path(name).suffix.lower()
                if suffix not in ['.mov', '.mp4', '.m4v']:
                    raise ValueError('Choose an original MOV or MP4 recording.')
                identity = uuid.uuid4().hex
                stored_name = identity + suffix
                destination = self.server.experiment.directory / 'inputs' / stored_name
                with destination.open('xb') as output:
                    remaining = size
                    while remaining:
                        block = self.rfile.read(min(1024 * 1024, remaining))
                        if not block:
                            raise ValueError('The local import was interrupted. Choose the file again.')
                        output.write(block)
                        remaining -= len(block)
                clip = {'id': identity, 'name': name, 'stored_name': stored_name, 'size': size, 'imported_at': time.time()}
                write_json(destination.with_suffix('.json'), clip)
                return self.reply({key: clip[key] for key in ['id', 'name', 'size', 'imported_at']}, 201)
            if not 0 < size <= 16000:
                raise ValueError('Invalid request size.')
            payload = json.loads(self.rfile.read(size), parse_constant=lambda _: (_ for _ in ()).throw(ValueError('Use finite numbers.')))
            if not isinstance(payload, dict):
                raise ValueError('Expected a JSON object.')
            if parsed.path == '/api/runs':
                return self.reply({'id': self.server.experiment.start(payload)}, 202)
            match = re.fullmatch(r'/api/runs/([a-f0-9]{32})/reviews', parsed.path)
            if match:
                return self.reply({'reviews': self.server.experiment.review(match[1], payload)})
            return self.reply({'error': 'Not found.'}, 404)
        except (ValueError, KeyError, TypeError, OSError) as error:
            self.reply({'error': str(error) if isinstance(error, ValueError) else 'Invalid local request.'}, 400)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8784)
    parser.add_argument('--no-open', action='store_true')
    args = parser.parse_args()
    os.umask(0o077)
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    server.experiment = Experiment()
    url = f'http://127.0.0.1:{server.server_port}'
    print(f'Práctica local replay: {url}', flush=True)
    print('Private video and reports stay in local-drumming/. Press Control-C to stop.', flush=True)
    if not args.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
