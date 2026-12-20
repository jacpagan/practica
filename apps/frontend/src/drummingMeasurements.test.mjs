import test from 'node:test'
import assert from 'node:assert/strict'
import { observationPaths, coverageLabel } from './drummingMeasurements.js'

test('missing observations and long gaps break candidate trails', () => {
  const rows = [
    { hand: 'unknown', t_seconds: 0, y: 0.2 },
    { hand: 'unknown', t_seconds: 0.1, y: null },
    { hand: 'unknown', t_seconds: 0.2, y: 0.4 },
    { hand: 'unknown', t_seconds: 1, y: 0.5 },
  ]
  assert.deepEqual(observationPaths(rows, 1, 'unknown'), ['0.00,40.00', '200.00,80.00', '1000.00,100.00'])
  assert.deepEqual(observationPaths(rows, 1, 'left'), [])
})

test('unavailable coverage remains unavailable instead of zero', () => {
  assert.equal(coverageLabel(null), 'Unavailable')
  assert.equal(coverageLabel(0), '0.0%')
  assert.equal(coverageLabel(0.975), '97.5%')
})
