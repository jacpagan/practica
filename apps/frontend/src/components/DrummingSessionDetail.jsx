import React, { useEffect, useRef, useState } from 'react'
import { coverageLabel, observationPaths } from '../drummingMeasurements'
import { sessionVideoSources } from '../utils'
import { useConfirm } from './ConfirmDialog'

export default function DrummingSessionDetail({ session, token, onBack, onSessionDelete, returnRoute, onOpenRecordingActions }) {
  const confirm = useConfirm()
  const [state, setState] = useState({ data: null, error: '' })
  const [time, setTime] = useState(0)
  const [rate, setRate] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState('')
  const player = useRef(null)
  const measurementId = session.drumming_measurement.id
  const available = session.drumming_measurement.available !== false
  useEffect(() => {
    if (!available) {
      setState({ data: null, error: 'The instrument is disabled on this server. Your saved observations remain in the archive.' })
      return undefined
    }
    const controller = new AbortController()
    setState({ data: null, error: '' })
    fetch(`/api/drumming-sessions/${measurementId}/`, {
      headers: { Authorization: `Token ${token}` }, signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error('Could not load observations. Check your connection and sign-in.')
      return response.json()
    }).then((data) => setState({ data, error: '' })).catch((error) => {
      if (error.name !== 'AbortError') setState({ data: null, error: error.message })
    })
    return () => controller.abort()
  }, [measurementId, token, attempt, available])
  const data = state.data
  const sources = sessionVideoSources(session)
  const duration = data?.duration_seconds || 1
  // Movie and observation clocks are not interchangeable without an explicit offset.
  const offset = data?.capture_metadata?.recording_time_origin_seconds
  const canAlign = typeof offset === 'number' && Number.isFinite(offset)
  const seek = (value) => {
    setTime(value)
    if (player.current && canAlign) player.current.currentTime = Math.max(0, value - offset)
  }
  const deleteSession = async () => {
    const accepted = await confirm({
      title: 'Delete practice?', message: 'Remove this session and its observations from your archive?',
      confirmLabel: 'Delete', cancelLabel: 'Keep', tone: 'danger',
    })
    if (!accepted) return
    setDeleting(true)
    setActionError('')
    try {
      const response = await fetch(`/api/sessions/${session.id}/`, {
        method: 'DELETE', headers: { Authorization: `Token ${token}` },
      })
      if (!response.ok) throw new Error('Could not delete this practice. Please try again.')
      await onSessionDelete?.(session.id, returnRoute)
    } catch (error) { setActionError(error.message) }
    finally { setDeleting(false) }
  }
  return (
    <div className="min-h-screen bg-gray-950 px-4 py-6 text-white sm:px-8">
      <button type="button" onClick={onBack} className="rounded-full border border-white/30 px-4 py-2">← Archive</button>
      <h1 className="mt-6 text-2xl font-semibold">{session.title}</h1>
      <p className="mt-2 text-sm text-amber-200">Experimental observations · physical accuracy has not been validated</p>
      {onOpenRecordingActions ? <button type="button" onClick={onOpenRecordingActions} className="mt-4 rounded-full border border-white/30 px-4 py-2 text-sm">Recording details and sharing</button> : null}
      {state.error ? <div role="alert" className="mt-6"><p>{state.error}</p>{available ? <button type="button" onClick={() => setAttempt(attempt + 1)} className="mt-3 underline">Retry</button> : null}</div> : !data ? <p role="status" className="mt-6">Loading observations…</p> : <>
        {sources.length ? <>
          <video ref={player} controls playsInline className="mt-6 max-h-[65vh] w-full rounded-xl bg-black" onTimeUpdate={(event) => {
            if (canAlign) setTime(Math.min(duration, event.currentTarget.currentTime + offset))
          }} onLoadedMetadata={() => { if (player.current) player.current.playbackRate = rate }}>
            {sources.map((source) => <source key={source} src={source} />)}
          </video>
          <label className="mt-3 block text-sm">Replay speed <select className="ml-3 rounded bg-gray-800 p-2" value={rate} onChange={(event) => {
            const value = Number(event.target.value)
            setRate(value)
            if (player.current) player.current.playbackRate = value
          }}>{[0.25, 0.5, 1].map((value) => <option key={value} value={value}>{value}×</option>)}</select></label>
          <p className="mt-2 text-xs text-gray-400">{canAlign ? 'Clock offset supplied by capture; synchronization error remains unvalidated.' : 'Recording and observation clocks are not aligned. Graph seeking is independent.'}</p>
        </> : <p className="mt-6 rounded-xl border border-white/20 p-5">Recording not preserved. Your observations remain in this session.</p>}
        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div><dt className="text-gray-400">Target tempo</dt><dd>{data.bpm} BPM · sixteenths</dd></div>
          <div><dt className="text-gray-400">Candidate coverage</dt><dd>{coverageLabel(data.summary.candidate_coverage)}</dd></div>
          <div><dt className="text-gray-400">Missing samples</dt><dd>{data.summary.missing_count} / {data.summary.sample_count}</dd></div>
          <div><dt className="text-gray-400">Calibration</dt><dd>{data.summary.calibration_status}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-gray-400">Candidate coverage counts saved image detections. It does not establish that the detections are stick tips or measure full camera-frame coverage.</p>
        <section className="mt-8" aria-label="Candidate image position over time">
          <h2 className="font-medium">Image position over time</h2>
          <p className="mt-1 text-xs text-gray-400">Image y: 0 at top, 1 at bottom. Gaps remain missing. These are inferred candidates, not measured heights.</p>
          <svg viewBox="0 0 1000 200" className="mt-4 w-full rounded bg-gray-900" role="img" aria-label="Candidate vertical image coordinates; gaps indicate missing observations">
            {[0.25, 0.5, 0.75].map((y) => <line key={y} x1="0" x2="1000" y1={y * 200} y2={y * 200} stroke="#374151" />)}
            {['left', 'right', 'unknown'].flatMap((hand, index) => observationPaths(data.observations, duration, hand).map((points, segment) => {
              const color = ['#67e8f9', '#f9a8d4', '#fbbf24'][index]
              if (!points.includes(' ')) {
                const [x, y] = points.split(',')
                return <circle key={`${hand}-${segment}`} cx={x} cy={y} r="3" fill={color} />
              }
              return <polyline key={`${hand}-${segment}`} points={points} fill="none" stroke={color} strokeWidth="2" />
            }))}
            <line x1={time / duration * 1000} x2={time / duration * 1000} y1="0" y2="200" stroke="white" />
          </svg>
          <p className="mt-2 text-xs text-gray-400">Cyan: left · Pink: right · Amber: unidentified</p>
          <label className="mt-4 block text-sm">Observation time: {time.toFixed(2)} s
            <input type="range" className="mt-2 w-full" min="0" max={duration} step="0.01" value={time} onChange={(event) => seek(Number(event.target.value))} />
          </label>
        </section>
        <p className="mt-6 text-sm text-gray-300">Stick height, strike accuracy, symmetry, fluidity, and endurance scores are unavailable until their measurements pass independent validation.</p>
        <p className="mt-3 text-xs text-gray-400">Engine: {String(data.capture_metadata.algorithm_version || 'unspecified')}. Confidence values are uncalibrated detector evidence, not probabilities.</p>
      </>}
      {session.can_edit && !onOpenRecordingActions ? <button type="button" onClick={deleteSession} disabled={deleting} className="mt-8 rounded-full border border-red-400 px-4 py-2 text-sm text-red-200 disabled:opacity-50">{deleting ? 'Deleting…' : 'Delete practice'}</button> : null}
      {actionError ? <p role="alert" className="mt-3 text-red-200">{actionError}</p> : null}
    </div>
  )
}
