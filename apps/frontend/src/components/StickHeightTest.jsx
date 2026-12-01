import React, { useEffect, useRef, useState } from 'react'
import { findDrumMarkers, markerHeight } from '../drumTracking'

const formatHeight = (height) => Number.isFinite(height) ? `${height.toFixed(1)} cm` : '—'

function HeightHistory({ samples }) {
  if (samples.length < 2) return null

  const start = samples[0].time
  const duration = samples.at(-1).time - start
  const heights = samples.flatMap(({ pink, green }) => [pink, green]).filter(Number.isFinite)
  const maximum = Math.max(1, ...heights)
  const minimum = Math.min(0, ...heights)
  const plotY = (value) => 76 - (value - minimum) * 72 / (maximum - minimum)

  const pathFor = (color) => {
    let hasPrevious = false
    return samples.map((sample) => {
      const value = sample[color]
      const command = hasPrevious ? 'L' : 'M'
      hasPrevious = Number.isFinite(value)
      return hasPrevious
        ? `${command}${((sample.time - start) * 400 / duration).toFixed(1)},${plotY(value).toFixed(1)}`
        : ''
    }).join(' ')
  }

  return (
    <figure className="rounded-lg border border-gray-200 p-3">
      <figcaption className="mb-2 text-xs text-gray-600">
        Recent height · <span className="text-pink-700">Left</span> · <span className="text-lime-800">Right</span>
      </figcaption>
      <svg role="img" aria-label="Estimated stick heights over the past ten seconds" viewBox="0 0 400 80" className="block h-24 w-full" preserveAspectRatio="none">
        <line x1="0" x2="400" y1={plotY(0)} y2={plotY(0)} stroke="#9ca3af" strokeDasharray="3 3" />
        <path d={pathFor('pink')} stroke="#be185d" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" />
        <path d={pathFor('green')} stroke="#4d7c0f" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
    </figure>
  )
}

export default function StickHeightTest() {
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [padY, setPadY] = useState(null)
  const [referenceY, setReferenceY] = useState(null)
  const [referenceCm, setReferenceCm] = useState('10')
  const [points, setPoints] = useState(null)
  const [samples, setSamples] = useState([])
  const [peaks, setPeaks] = useState({ pink: null, green: null })
  const [error, setError] = useState('')
  const videoRef = useRef(null)
  const [aspect, setAspect] = useState(null)
  const calibrating = padY === null || referenceY === null
  const calibrated = !calibrating && padY - referenceY >= 0.02 && Number(referenceCm) > 0

  useEffect(() => {
    if (!file) return
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !calibrated) return
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      setError('Frame analysis is unavailable in this browser.')
      return
    }

    let callback
    let lastFrameTime = -1
    let lastSampleTime = -1
    function analyzeFrame() {
      if (video.readyState < 2 || !video.videoWidth) return
      const width = Math.min(video.videoWidth, 640)
      const height = Math.max(1, Math.round(width * video.videoHeight / video.videoWidth))
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const markers = findDrumMarkers(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width)
      const sample = (marker) => marker && ({
        x: marker.x / canvas.width,
        y: marker.y / canvas.height,
        height: markerHeight(marker.y / canvas.height, padY, referenceY, Number(referenceCm)),
      })
      const pink = sample(markers.pink)
      const green = sample(markers.green)
      setPoints({ pink, green })
      const time = video.currentTime
      if (!video.paused && (lastSampleTime < 0 || time < lastSampleTime || time - lastSampleTime >= 0.05)) {
        lastSampleTime = time
        setSamples((previous) => [
          ...previous.filter((sample) => sample.time < time && sample.time >= time - 10),
          { time, pink: pink?.height, green: green?.height },
        ])
      }
      if (!video.paused && pink && green) {
        setPeaks((previous) => ({
          pink: Math.max(previous.pink ?? -Infinity, pink.height),
          green: Math.max(previous.green ?? -Infinity, green.height),
        }))
      }
    }

    function nextFrame() {
      if (video.currentTime !== lastFrameTime) {
        lastFrameTime = video.currentTime
        analyzeFrame()
      }
      scheduleFrame()
    }

    const useVideoCallback = typeof video.requestVideoFrameCallback === 'function'
    function scheduleFrame() {
      callback = useVideoCallback ? video.requestVideoFrameCallback(nextFrame) : requestAnimationFrame(nextFrame)
    }

    function clearHistory() {
      setSamples([])
      lastSampleTime = -1
    }

    video.addEventListener('seeking', clearHistory)
    video.addEventListener('loadeddata', analyzeFrame)
    video.addEventListener('seeked', analyzeFrame)
    analyzeFrame()
    scheduleFrame()
    return () => {
      video.removeEventListener('seeking', clearHistory)
      video.removeEventListener('loadeddata', analyzeFrame)
      video.removeEventListener('seeked', analyzeFrame)
      if (useVideoCallback) video.cancelVideoFrameCallback(callback)
      else cancelAnimationFrame(callback)
    }
  }, [url, calibrated, padY, referenceY, referenceCm])

  function resetCalibration() {
    videoRef.current?.pause()
    setPadY(null)
    setReferenceY(null)
    setPoints(null)
    setSamples([])
    setPeaks({ pink: null, green: null })
    setError('')
  }

  function placeReference(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height))
    if (padY === null) {
      setPadY(y)
    } else if (padY - y < 0.02) {
      setError('Choose a ruler mark higher above the pad.')
    } else {
      setReferenceY(y)
      setError('')
    }
  }

  return (
    <div className="mt-4 space-y-4 text-sm text-gray-700">
      <p>Film slow strokes from a fixed side view. Put bright pink tape near the left tip and lime green tape near the right tip. Keep other objects of those colors out of frame. Keep the camera level. Put a vertical ruler next to the sticks with zero level with the pad.</p>
      <label className="block font-medium">
        Choose a side-view clip
        <input type="file" accept="video/*" className="mt-2 block w-full text-sm" onChange={(event) => {
          const selected = event.target.files?.[0]
          if (!selected) return
          resetCalibration()
          setAspect(null)
          setUrl('')
          setFile(selected)
        }} />
      </label>
      <p className="text-gray-500">The clip stays in your browser. Estimates work best when the markers move in the same plane as the ruler.</p>
      {url && (
        <>
          <label className="block">
            Ruler mark height above the pad (cm)
            <input type="number" min="0.1" step="any" value={referenceCm} onChange={(event) => {
              setReferenceCm(event.target.value)
              setPoints(null)
              setSamples([])
              setPeaks({ pink: null, green: null })
            }} className="ml-2 w-20 rounded border border-gray-300 p-1.5" />
          </label>
          {aspect && calibrating && (
            <p id="drum-calibration-instruction" className="font-medium">
              {padY === null ? 'Click the ruler at pad level.' : 'Click the ruler at the height entered above.'}
            </p>
          )}
          <div className="relative overflow-hidden rounded-lg bg-black" style={{ aspectRatio: aspect || '16 / 9' }}>
            <video
              key={url}
              ref={videoRef}
              src={url}
              controls={!calibrating}
              playsInline
              className="block h-full w-full"
              onLoadedMetadata={(event) => {
                const video = event.currentTarget
                if (video.videoWidth) setAspect(video.videoWidth / video.videoHeight)
              }}
              onError={() => setError('This clip could not be played. Try a browser-compatible MP4.')}
            />
            {aspect && calibrating && (
              <div aria-describedby="drum-calibration-instruction" className="absolute inset-0 cursor-crosshair" onClick={placeReference} />
            )}
            {padY !== null && <div className="pointer-events-none absolute inset-x-0 border-t border-white/70" style={{ top: `${padY * 100}%` }} />}
            {calibrated && Object.entries(points || {}).map(([color, point]) => point && (
              <span key={color} aria-hidden="true" className={`pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${color === 'pink' ? 'border-pink-400' : 'border-lime-300'}`} style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }} />
            ))}
          </div>
          {aspect && <button type="button" onClick={resetCalibration} className="font-medium text-gray-950 underline">Reset calibration</button>}
          {!calibrating && !calibrated && <p>Enter a ruler height greater than zero.</p>}
          {calibrated && (
            <>
              <dl className="grid grid-cols-3 gap-2 rounded-lg bg-gray-50 p-3 tabular-nums">
                <div><dt>Left</dt><dd>{formatHeight(points?.pink?.height)}</dd></div>
                <div><dt>Right</dt><dd>{formatHeight(points?.green?.height)}</dd></div>
                <div><dt>Left − right</dt><dd>{formatHeight(points?.pink && points?.green ? points.pink.height - points.green.height : null)}</dd></div>
              </dl>
              {(!points?.pink || !points?.green) && <p>A marker is missing in this frame.</p>}
              <HeightHistory samples={samples} />
              <p>Playback peaks · Left {formatHeight(peaks.pink)} · Right {formatHeight(peaks.green)} · Difference {formatHeight(peaks.pink === null ? null : peaks.pink - peaks.green)}</p>
              <button type="button" onClick={() => setPeaks({ pink: null, green: null })} className="font-medium text-gray-950 underline">Clear peaks</button>
            </>
          )}
        </>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </div>
  )
}
