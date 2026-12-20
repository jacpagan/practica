#!/usr/bin/env python3
"""Describe independently paired reference CSV data; never certify an engine.

Every reference event must have a row, including missing predictions. Required
columns: session_id,event_id,reference,observed,reference_uncertainty.
Use inches for height, milliseconds for timing/latency. Leave observed empty
when unavailable. Pair events before evaluating, without nearest-match cherry
picking. Reference provenance and instrument calibration belong in the dataset
manifest, not in a generated or synthetic benchmark.
"""

import argparse
import csv
import json
import math
from pathlib import Path
import statistics


def percentile(values, fraction):
    ordered = sorted(values)
    position = (len(ordered) - 1) * fraction
    lower = math.floor(position)
    upper = math.ceil(position)
    return ordered[lower] + (ordered[upper] - ordered[lower]) * (position - lower)


def finite(value):
    number = float(value)
    if not math.isfinite(number):
        raise ValueError('References and observations must be finite.')
    return number


def evaluate(rows):
    sessions = {}
    identities = set()
    for row in rows:
        identity = (row['session_id'].strip(), row['event_id'].strip())
        if not all(identity) or identity in identities:
            raise ValueError('Every reference event needs a unique session/event identity.')
        identities.add(identity)
        reference = finite(row['reference'])
        uncertainty = finite(row['reference_uncertainty'])
        if uncertainty < 0:
            raise ValueError('Reference uncertainty must be nonnegative.')
        session = sessions.setdefault(identity[0], {'expected': 0, 'errors': [], 'uncertainties': []})
        session['expected'] += 1
        if str(row['observed']).strip():
            session['errors'].append(finite(row['observed']) - reference)
            session['uncertainties'].append(uncertainty)
    if not sessions:
        raise ValueError('No reference events supplied.')

    def describe(session):
        errors = session['errors']
        return {
            'reference_count': session['expected'], 'matched_count': len(errors),
            'missing_count': session['expected'] - len(errors),
            'coverage': len(errors) / session['expected'],
            'bias': statistics.mean(errors) if errors else None,
            'mae': statistics.mean(abs(error) for error in errors) if errors else None,
            'rmse': math.sqrt(statistics.mean(error ** 2 for error in errors)) if errors else None,
            'p95_absolute_error': percentile([abs(error) for error in errors], 0.95) if errors else None,
            'max_reference_uncertainty': max(session['uncertainties']) if errors else None,
        }

    aggregate = {
        'expected': sum(session['expected'] for session in sessions.values()),
        'errors': [error for session in sessions.values() for error in session['errors']],
        'uncertainties': [value for session in sessions.values() for value in session['uncertainties']],
    }
    return {
        'production_ready': False,
        'decision': 'Descriptive report only. Apply the pre-registered independent validation protocol.',
        'session_count': len(sessions), 'aggregate': describe(aggregate),
        'sessions': {key: describe(value) for key, value in sorted(sessions.items())},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv_path', type=Path)
    parser.add_argument('--metric', choices=['height_inches', 'timing_ms', 'latency_ms'], required=True)
    args = parser.parse_args()
    try:
        with args.csv_path.open(newline='') as source:
            report = evaluate(csv.DictReader(source))
    except (ValueError, KeyError, OSError) as error:
        parser.exit(2, f'Invalid benchmark: {error}\n')
    report['metric'] = args.metric
    print(json.dumps(report, indent=2, allow_nan=False))


if __name__ == '__main__':
    main()
