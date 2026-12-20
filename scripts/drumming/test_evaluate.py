import unittest

from evaluate import evaluate


class ReferenceEvaluationTests(unittest.TestCase):
    def row(self, event, observed='', session='one'):
        return {'session_id': session, 'event_id': event, 'reference': '10',
                'observed': observed, 'reference_uncertainty': '0.01'}

    def test_missing_reference_events_count_against_coverage(self):
        result = evaluate([self.row('a', '11'), self.row('b'), self.row('c', '9')])
        self.assertEqual(result['aggregate']['missing_count'], 1)
        self.assertAlmostEqual(result['aggregate']['coverage'], 2 / 3)
        self.assertEqual(result['aggregate']['bias'], 0)
        self.assertEqual(result['aggregate']['rmse'], 1)
        self.assertFalse(result['production_ready'])

    def test_empty_sessions_do_not_disappear_into_aggregate(self):
        result = evaluate([self.row('a', '10'), self.row('b', session='two')])
        self.assertEqual(result['sessions']['two']['coverage'], 0)
        self.assertIsNone(result['sessions']['two']['mae'])

    def test_duplicate_pairings_and_nonfinite_values_are_rejected(self):
        for rows in [[self.row('a', '10')] * 2, [self.row('a', 'NaN')]]:
            with self.assertRaises(ValueError):
                evaluate(rows)


if __name__ == '__main__':
    unittest.main()
