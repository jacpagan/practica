import test from 'node:test'
import assert from 'node:assert/strict'
import { frameAtTime, candidateLabel, reviewSummary } from '../web/helpers.mjs'

test('no candidate before seed time or across a timestamp gap', () => {
  const frames = [{ t_seconds: 1, left: { x: 0.2, y: 0.3 } }, { t_seconds: 1.1, left: { missing_reason: 'lost' } }, { t_seconds: 2 }]
  assert.equal(frameAtTime(frames, 0.9), null)
  assert.equal(frameAtTime(frames, 1.01), frames[0])
  assert.equal(frameAtTime(frames, 1.11), frames[1])
  assert.equal(frameAtTime(frames, 1.5), null)
  assert.equal(frameAtTime(frames, 2.5), null)
})

test('missing candidates do not become zero or measured heights', () => {
  assert.equal(candidateLabel({ missing_reason: 'occluded' }), 'occluded')
  assert.match(candidateLabel({ x: 0, y: 0, confidence: 0.8 }), /similarity 0.800/)
})

test('owner checks remain distinct from whole-clip accuracy', () => {
  assert.equal(reviewSummary([{ verdict: 'wrong' }, { verdict: 'correct' }, { verdict: 'unclear' }]),
    '3 hand/frame checks: 1 correct, 1 wrong, 1 unclear. This selected sample is not full-clip accuracy.')
})
