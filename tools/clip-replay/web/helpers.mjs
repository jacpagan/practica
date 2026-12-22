export function frameAtTime(frames, time, nominalFPS = 30) {
  let lo = 0, hi = frames.length - 1, found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (frames[mid].t_seconds <= time + 0.0005) { found = mid; lo = mid + 1 } else hi = mid - 1
  }
  if (found < 0) return null
  const frame = frames[found]
  const maxAge = Math.max(0.05, 2.5 / (nominalFPS > 0 ? nominalFPS : 30))
  return time - frame.t_seconds <= maxAge ? frame : null
}

export function candidateLabel(candidate) {
  if (!candidate || !Number.isFinite(candidate.x) || !Number.isFinite(candidate.y)) return candidate?.missing_reason || 'not analyzed at this time'
  return `candidate · similarity ${candidate.confidence.toFixed(3)}`
}

export function reviewSummary(reviews) {
  const counts = { correct: 0, wrong: 0, unclear: 0 }
  for (const row of reviews) if (Object.hasOwn(counts, row.verdict)) counts[row.verdict]++
  return `${reviews.length} hand/frame checks: ${counts.correct} correct, ${counts.wrong} wrong, ${counts.unclear} unclear. This selected sample is not full-clip accuracy.`
}
