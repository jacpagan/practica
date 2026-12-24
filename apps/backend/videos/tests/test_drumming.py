from copy import deepcopy
from uuid import uuid4

from django.contrib.auth.models import User
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from videos.models import DrummingMeasurement, Session


@override_settings(PRACTICA_DRUMMING_ENABLED=True)
class DrummingCaptureTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user('drummer')
        self.other = User.objects.create_user('other')
        self.client = APIClient()
        self.client.force_authenticate(self.owner)
        self.payload = {
            'client_session_id': str(uuid4()), 'started_at': timezone.now().isoformat(),
            'duration_seconds': 10.25, 'bpm': 200,
            'capture_metadata': {'algorithm_version': 'motion-candidate-v1', 'clock_basis': 'capture_pts'},
            'calibration': {'status': 'unvalidated', 'method': 'image_plane'},
            'observations': [
                {'t_seconds': 0, 'hand': 'unknown', 'x': 0.3, 'y': 0.4, 'confidence': 0.5, 'provenance': 'inferred'},
                {'t_seconds': 0.1, 'hand': 'unknown', 'missing_reason': 'occluded'},
            ], 'strikes': [],
        }

    def capture(self, payload=None):
        return self.client.post('/api/drumming-sessions/', payload or self.payload, format='json')

    def test_measurements_without_video_reuse_private_archive_and_do_not_claim_precision(self):
        response = self.capture()
        self.assertEqual(response.status_code, 201, response.data)
        session = Session.objects.get(pk=response.data['session'])
        self.assertEqual(session.user, self.owner)
        self.assertFalse(session.video_file)
        self.assertEqual(session.processing_status, 'measurements')
        self.assertEqual(response.data['duration_seconds'], 10.25)
        summary = response.data['summary']
        self.assertEqual(summary['candidate_coverage'], 0.5)
        self.assertEqual(summary['missing_count'], 1)
        for metric in ['height_inches', 'timing_accuracy_ms', 'fluidity', 'tracking_coverage']:
            self.assertIsNone(summary[metric])
        history = self.client.get('/api/sessions/').data
        history = history if isinstance(history, list) else history['results']
        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]['drumming_measurement']['id'], response.data['id'])
        self.assertEqual(history[0]['resolution']['code'], 'measurements_saved')
        index = self.client.get('/api/drumming-sessions/').data
        index = index if isinstance(index, list) else index['results']
        self.assertNotIn('observations', index[0])
        self.assertNotIn('strikes', index[0])

    def test_retry_is_idempotent_but_changed_payload_is_conflict(self):
        first = self.capture()
        retry = self.capture()
        self.assertEqual(retry.status_code, 200)
        self.assertEqual(first.data['id'], retry.data['id'])
        self.payload['bpm'] = 100
        self.assertEqual(self.capture().status_code, 409)
        self.assertEqual(Session.objects.count(), 1)

    def test_other_members_and_staff_cannot_access_measurements(self):
        created = self.capture().data
        self.other.is_staff = True
        self.other.save()
        self.client.force_authenticate(self.other)
        listing = self.client.get('/api/drumming-sessions/').data
        self.assertEqual(listing if isinstance(listing, list) else listing['results'], [])
        self.assertEqual(self.client.get(f"/api/drumming-sessions/{created['id']}/").status_code, 404)
        self.assertEqual(self.client.get(f"/api/sessions/{created['session']}/").status_code, 404)

    def test_requires_authentication_and_feature_opt_in(self):
        self.client.force_authenticate(None)
        self.assertIn(self.capture().status_code, [401, 403])
        self.client.force_authenticate(self.owner)
        with override_settings(PRACTICA_DRUMMING_ENABLED=False):
            self.assertEqual(self.capture().status_code, 404)

    def test_rejects_fabricated_height_invalid_calibration_and_bad_samples(self):
        for changes in [
            {'height_inches': 4}, {'x': None}, {'x': 1.1}, {'confidence': 'NaN'},
            {'t_seconds': 11}, {'uncertainty_inches': 0.25},
        ]:
            payload = deepcopy(self.payload)
            payload['observations'][0].update(changes)
            with self.subTest(changes=changes):
                self.assertEqual(self.capture(payload).status_code, 400)
        self.payload['calibration']['status'] = 'valid'
        self.assertEqual(self.capture().status_code, 400)
        self.assertFalse(Session.objects.exists())

    def test_rejects_duplicate_unordered_and_unexplained_missing_observations(self):
        for rows in [
            [self.payload['observations'][0]] * 2,
            list(reversed(self.payload['observations'])),
            [{'t_seconds': 0, 'hand': 'unknown'}],
        ]:
            payload = deepcopy(self.payload)
            payload['observations'] = rows
            self.assertEqual(self.capture(payload).status_code, 400)

    def test_optional_video_links_existing_owned_session_without_duplicate(self):
        recording = Session.objects.create(user=self.owner, title='Take', video_file='sessions/take.mov')
        self.payload['recording_session'] = recording.id
        response = self.capture()
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['session'], recording.id)
        self.assertEqual(Session.objects.count(), 1)
        self.payload['client_session_id'] = str(uuid4())
        self.assertEqual(self.capture().status_code, 400)

    def test_cannot_link_another_members_recording(self):
        recording = Session.objects.create(user=self.other, title='Private', video_file='sessions/private.mov')
        self.payload['recording_session'] = recording.id
        self.assertEqual(self.capture().status_code, 400)
        self.assertFalse(DrummingMeasurement.objects.exists())

    def test_deleting_archive_session_deletes_measurements(self):
        created = self.capture().data
        response = self.client.delete(f"/api/sessions/{created['session']}/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(DrummingMeasurement.objects.exists())

    def test_legacy_video_upload_still_requires_a_file(self):
        response = self.client.post('/api/sessions/', {'title': 'Missing video'}, format='json')
        self.assertEqual(response.status_code, 400)

    def test_request_limit_is_independent_of_large_legacy_video_limit(self):
        response = self.client.post('/api/drumming-sessions/', b' ' * (8 * 1024 * 1024 + 1), content_type='application/json')
        self.assertEqual(response.status_code, 413)
        self.assertFalse(Session.objects.exists())

    def test_empty_observations_do_not_claim_zero_tracking_error(self):
        self.payload['observations'] = []
        response = self.capture()
        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data['summary']['candidate_coverage'])
        self.assertIsNone(response.data['summary']['tracking_coverage'])

    def test_cross_account_uuid_collision_fails_without_disclosing_existing_data(self):
        self.capture()
        self.client.force_authenticate(self.other)
        response = self.capture()
        self.assertEqual(response.status_code, 409)
        self.assertNotIn('session', response.data)
        self.assertEqual(Session.objects.count(), 1)

    def test_disabling_instrument_keeps_archive_identifiable_and_deletable(self):
        created = self.capture().data
        with override_settings(PRACTICA_DRUMMING_ENABLED=False):
            response = self.client.get(f"/api/sessions/{created['session']}/")
            self.assertEqual(response.status_code, 200)
            self.assertFalse(response.data['drumming_measurement']['available'])
            self.assertEqual(response.data['processing_status'], 'measurements')
            self.assertEqual(self.client.get(f"/api/drumming-sessions/{created['id']}/").status_code, 404)
            self.assertEqual(self.client.delete(f"/api/sessions/{created['session']}/").status_code, 204)
