// Image coordinates are candidate observations, never physical stick heights.
export function observationPaths(observations, duration, hand) {
  const paths = []
  let points = []
  let previous = null
  for (const row of observations.filter((item) => item.hand === hand)) {
    const t = row.t_seconds
    const valid = Number.isFinite(t) && Number.isFinite(row.y) && row.y >= 0 && row.y <= 1
    if (!valid || (previous !== null && t - previous > 0.35)) {
      if (points.length) paths.push(points.join(' '))
      points = []
    }
    if (valid) points.push(`${(t / duration * 1000).toFixed(2)},${(row.y * 200).toFixed(2)}`)
    previous = valid ? t : null
  }
  if (points.length) paths.push(points.join(' '))
  return paths
}

export function coverageLabel(value) {
  return typeof value === 'number' && Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : 'Unavailable'
}
