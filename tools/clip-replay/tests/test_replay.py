"""Synthetic video fixtures verify plumbing, not precision on real drumsticks."""

import http.client
import importlib.util
import json
import os
from pathlib import Path
import random
import shutil
import subprocess
import tempfile
import threading
import time
import unittest

TOOL = Path(__file__).resolve().parents[1]
ROOT = TOOL.parents[1]
spec = importlib.util.spec_from_file_location('clip_server', TOOL / 'server.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def fixture(path):
    rng = random.Random(1234)
    patches = [[rng.choice([5, 245]) for _ in range(169)] for _ in range(2)]
    frames = bytearray()
    for frame in range(30):
        image = bytearray([35] * (160 * 96))
        for hand, cx in [(0, 40 + frame // 2), (1, 115 - frame // 3)]:
            if (hand == 0 and frame >= 12) or (hand == 1 and frame >= 23):
                continue
            for dy in range(-6, 7):
                for dx in range(-6, 7):
                    image[(28 + dy) * 160 + cx + dx] = patches[hand][(dy + 6) * 13 + dx + 6]
        frames.extend(image)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'gray',
                    '-video_size', '160x96', '-framerate', '30', '-i', '-', '-c:v', 'libx264',
                    '-profile:v', 'high', '-crf', '18', '-pix_fmt', 'yuv420p', str(path)], input=frames, check=True)


class LocalReplayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not shutil.which('ffmpeg'):
            raise unittest.SkipTest('ffmpeg needed only to generate synthetic test fixtures')
        cls.temporary = tempfile.TemporaryDirectory(prefix='practica-clip-test-')
        cls.root = Path(cls.temporary.name)
        cls.video = cls.root / 'synthetic.mp4'
        fixture(cls.video)
        cls.server = module.ThreadingHTTPServer(('127.0.0.1', 0), module.Handler)
        cls.server.experiment = module.Experiment(cls.root / 'private', ROOT / 'local-drumming/bin/clip-tracker')
        cls.port = cls.server.server_port
        cls.origin = f'http://127.0.0.1:{cls.port}'
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.temporary.cleanup()

    def request(self, method, path, data=None, headers=None):
        headers = {'Origin': self.origin, **(headers or {})}
        if isinstance(data, dict):
            data = json.dumps(data)
            headers['Content-Type'] = 'application/json'
        connection = http.client.HTTPConnection('127.0.0.1', self.port, timeout=60)
        connection.request(method, path, body=data, headers=headers)
        response = connection.getresponse()
        body = response.read()
        result = (response.status, body, dict(response.getheaders()))
        connection.close()
        return result

    def imported(self):
        status, body, _ = self.request('POST', '/api/clips?name=synthetic.mp4', self.video.read_bytes())
        self.assertEqual(status, 201, body)
        return json.loads(body)['id']

    def payload(self, identity):
        return {'clip_id': identity, 'start_seconds': 0, 'left': {'x': 40 / 159, 'y': 28 / 95},
                'right': {'x': 115 / 159, 'y': 28 / 95}}

    def test_origin_and_host_fail_closed(self):
        status, _, _ = self.request('POST', '/api/runs', {}, {'Origin': 'https://example.com'})
        self.assertEqual(status, 403)
        status, _, _ = self.request('GET', '/api/clips', headers={'Host': f'evil.example:{self.port}'})
        self.assertEqual(status, 403)

    def test_import_range_and_original_retention(self):
        identity = self.imported()
        status, body, headers = self.request('HEAD', f'/video/{identity}')
        self.assertEqual((status, body), (200, b''))
        self.assertEqual(int(headers['Content-Length']), self.video.stat().st_size)
        status, body, headers = self.request('GET', f'/video/{identity}', headers={'Range': 'bytes=4-11'})
        self.assertEqual(status, 206)
        self.assertEqual(body, self.video.read_bytes()[4:12])
        self.assertIn('Content-Range', headers)
        self.assertIn("connect-src 'self'", headers['Content-Security-Policy'])
        status, body, _ = self.request('GET', f'/video/{identity}', headers={'Range': 'bytes=-8'})
        self.assertEqual(body, self.video.read_bytes()[-8:])
        status, _, _ = self.request('GET', f'/video/{identity}', headers={'Range': 'bytes=99999999-'})
        self.assertEqual(status, 416)
        self.assertTrue(self.video.exists())
        self.assertEqual(self.request('GET', '/video/../../etc/passwd')[0], 404)

    def test_rejects_nonfinite_requests_and_nonvideo_imports(self):
        identity = self.imported()
        payload = self.payload(identity)
        payload['left']['x'] = float('nan')
        self.assertEqual(self.request('POST', '/api/runs', payload)[0], 400)
        self.assertEqual(self.request('POST', '/api/clips?name=secret.txt', b'private')[0], 400)

    @unittest.skipUnless(os.environ.get('PRACTICA_BROWSER_TEST'), 'Opt-in browser fixture check')
    def test_browser_import_seed_track_and_review(self):
        result = subprocess.run(['node', str(TOOL / 'tests/browser.mjs'), self.origin, str(self.video)],
                                capture_output=True, text=True, timeout=90)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        print(result.stdout)

    def test_display_rotation_preserves_top_left_seed_coordinates(self):
        rotated = self.root / 'rotated.mov'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-display_rotation', '90', '-i', str(self.video),
                        '-c', 'copy', str(rotated)], check=True)
        metadata = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                                                       'stream_side_data=rotation', '-of', 'json', str(rotated)]))
        self.assertEqual(metadata['streams'][0]['side_data_list'][0]['rotation'], 90)
        request = {'video_path': str(rotated), 'start_seconds': 0,
                   'left': {'x': 28 / 95, 'y': 1 - 40 / 159},
                   'right': {'x': 28 / 95, 'y': 1 - 115 / 159}}
        path = self.root / 'rotation-request.json'
        path.write_text(json.dumps(request))
        process = subprocess.run([str(self.server.experiment.binary), str(path)], capture_output=True, text=True, timeout=60)
        self.assertEqual(process.returncode, 0, process.stdout + process.stderr)
        result = json.loads(process.stdout.splitlines()[-1])
        self.assertEqual((result['processed_width'], result['processed_height']), (154, 256))
        self.assertAlmostEqual(result['frames'][0]['left']['x'], 28 / 95, delta=0.02)
        self.assertAlmostEqual(result['frames'][0]['left']['y'], 1 - 40 / 159, delta=0.02)

    def test_full_shared_tracker_replay_marks_occlusion_and_saves_owner_checks(self):
        identity = self.imported()
        status, body, _ = self.request('POST', '/api/runs', self.payload(identity))
        self.assertEqual(status, 202, body)
        run = json.loads(body)['id']
        deadline = time.monotonic() + 60
        while time.monotonic() < deadline:
            _, body, _ = self.request('GET', f'/api/runs/{run}')
            state = json.loads(body)
            if state['status'] in ['failed', 'complete']:
                break
            time.sleep(0.1)
        self.assertEqual(state['status'], 'complete', state)
        result = state['result']
        self.assertEqual(len(result['frames']), 30)
        first = result['frames'][0]
        self.assertAlmostEqual(first['left']['x'], 40 / 159, delta=0.02)
        self.assertAlmostEqual(first['left']['y'], 28 / 95, delta=0.02)
        self.assertTrue(result['summary']['left']['missing_count'] > 0)
        self.assertNotIn('x', result['frames'][-1]['left'])
        self.assertIsNone(result['physical_height'])
        self.assertIsNone(result['strike_timing'])
        self.assertEqual(result['validation_status'], 'experimental')
        review = {'frame_index': first['frame_index'], 'hand': 'left', 'verdict': 'correct'}
        self.assertEqual(self.request('POST', f'/api/runs/{run}/reviews', review)[0], 200)
        review['verdict'] = 'wrong'
        _, body, _ = self.request('POST', f'/api/runs/{run}/reviews', review)
        self.assertEqual(len(json.loads(body)['reviews']), 1)
        self.assertEqual(json.loads(body)['reviews'][0]['verdict'], 'wrong')


if __name__ == '__main__':
    unittest.main()
