const drumsPattern = /\b(?:drums?|drumming|drum[ -]?(?:pad|kit|sticks?)|paradiddles?|rudiments?|double stroke roll|single stroke roll)\b/i

export function isDrumSession(session) {
  return Boolean(session.can_edit && [session.title, session.practice_series, ...(session.tag_names || [])]
    .some((value) => drumsPattern.test(value || '')))
}

// Track the center of each fluorescent tape marker in a downsampled frame.
export function findDrumMarkers(pixels, width) {
  const markers = {
    pink: { x: 0, y: 0, count: 0 },
    green: { x: 0, y: 0, count: 0 },
  }
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index]
    const green = pixels[index + 1]
    const blue = pixels[index + 2]
    let marker
    if (red > 145 && blue > 95 && red - green > 65 && blue - green > 35) marker = markers.pink
    else if (green > 145 && green - red > 35 && green - blue > 65) marker = markers.green
    if (!marker) continue
    const pixel = index / 4
    marker.x += pixel % width
    marker.y += Math.floor(pixel / width)
    marker.count += 1
  }
  return Object.fromEntries(Object.entries(markers).map(([color, { x, y, count }]) => [
    color, count >= 4 ? { x: x / count, y: y / count } : null,
  ]))
}

export function markerHeight(y, padY, referenceY, referenceCm) {
  return (padY - y) * referenceCm / (padY - referenceY)
}
