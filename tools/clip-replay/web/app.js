import { frameAtTime, candidateLabel, reviewSummary } from './helpers.mjs'

const $ = (id) => document.getElementById(id)
const video = $('video'), canvas = $('overlay'), ctx = canvas.getContext('2d')
let clip = null, seeds = {}, marking = null, seedTime = null, report = null, runId = null, busy = false, reviews = []
const status = (message) => { $('status').textContent = message }
const api = async (path, body) => {
  const response = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Local request failed.')
  return result
}
const reset = () => {
  seeds = {}; marking = null; seedTime = null; report = null; runId = null; reviews = []
  $('results').hidden = true
  $('instruction').textContent = 'Pause on a clear, still frame. Mark each actual tip while keeping the frame unchanged.'
  controls()
}
function controls() {
  $('run').disabled = busy || report !== null || !seeds.left || !seeds.right || video.readyState < 2 || !Number.isFinite(video.duration) || video.duration > 120
  for (const id of ['left', 'right', 'restart', 'file', 'clips']) $(id).disabled = busy
  $('stage').classList.toggle('marking', marking !== null)
}
function selectClip(value) {
  clip = value; reset()
  $('workspace').hidden = false
  $('clip-name').textContent = value.name
  $('media-error').hidden = true
  video.src = `/video/${value.id}`
  video.load()
  status('Choose a clear frame and mark the two tips. Nothing is sent off this Mac.')
}
async function refreshClips(selected = null) {
  const result = await api('/api/clips')
  $('clips').replaceChildren(new Option('Choose a local clip', ''))
  for (const item of result.clips) $('clips').add(new Option(item.name, item.id))
  $('clips').onchange = () => {
    const value = result.clips.find((item) => item.id === $('clips').value)
    if (value) selectClip(value)
  }
  if (selected) { $('clips').value = selected.id; selectClip(selected) }
}
$('file').onchange = async () => {
  const file = $('file').files[0]
  if (!file) return
  if (file.size > 600 * 1024 * 1024) { status('Use a short recording under 600 MiB.'); return }
  busy = true; controls(); status('Importing into the private folder on this Mac…')
  try {
    const response = await fetch(`/api/clips?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error)
    await refreshClips(result)
  } catch (error) { status(error.message) }
  finally { busy = false; controls() }
}
video.onloadedmetadata = () => {
  $('stage').style.aspectRatio = `${video.videoWidth}/${video.videoHeight}`
  $('stage').style.maxWidth = `${Math.floor(innerHeight * 0.65 * video.videoWidth / video.videoHeight)}px`
  if (video.duration > 120) status('This clip is longer than two minutes. Choose a shorter original sample.')
}
video.onloadeddata = controls
video.onerror = () => { $('media-error').hidden = false; status('The original video could not be played in this browser.') }
for (const hand of ['left', 'right']) $(hand).onclick = () => {
  video.pause()
  if (report) reset()
  if (seedTime !== null && Math.abs(video.currentTime - seedTime) > 0.001) seeds = {}
  seedTime = video.currentTime; marking = hand
  $('instruction').textContent = `Click the actual ${hand} stick tip in the video. Keep this frame paused.`
  controls()
}
canvas.onclick = (event) => {
  if (!marking) return
  const rect = canvas.getBoundingClientRect()
  seeds[marking] = { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) }
  marking = null
  $('instruction').textContent = seeds.left && seeds.right ? 'Both tips marked. Track forward from this frame.' : 'Mark the other tip on this same paused frame.'
  controls()
}
video.onseeking = () => {
  if (!busy && !report && seedTime !== null && Math.abs(video.currentTime - seedTime) > 0.001) {
    seeds = {}; seedTime = null; marking = null
    $('instruction').textContent = 'The frame changed. Mark both tips again on the new frame.'
    controls()
  }
}
$('restart').onclick = () => { video.pause(); reset(); status('Choose a new frame. Previous run files remain in the private local folder.') }
$('speed').onchange = () => { video.playbackRate = Number($('speed').value) }
$('run').onclick = async () => {
  if (busy || !clip || !seeds.left || !seeds.right) return
  video.pause(); busy = true; controls()
  try {
    const started = await api('/api/runs', { clip_id: clip.id, start_seconds: seedTime, left: seeds.left, right: seeds.right })
    runId = started.id
    status('Analyzing locally. This may take longer than the recording on this Mac…')
    while (true) {
      await new Promise((resolve) => setTimeout(resolve, 800))
      const state = await api(`/api/runs/${runId}`)
      if (state.status === 'failed') throw new Error(state.error)
      if (state.status === 'complete') {
        report = state.result; reviews = state.reviews; marking = null
        $('results').hidden = false
        const summary = report.summary
        $('summary').textContent = ['left', 'right'].map((hand) => `${hand}: ${(summary[hand].candidate_coverage * 100).toFixed(1)}% candidates · ${summary[hand].missing_count}/${summary[hand].samples} missing`).join(' | ')
        $('run-details').textContent = `${report.analysis_seconds.toFixed(1)} s offline analysis · ${report.processed_width}×${report.processed_height} tracking image · seed at ${report.seed_time_seconds.toFixed(3)} s (requested ${report.requested_start_seconds.toFixed(3)} s) · ${report.timestamp_gaps} timestamp gaps. This is not live latency.`
        $('review-summary').textContent = reviewSummary(reviews)
        video.currentTime = report.seed_time_seconds
        $('instruction').textContent = 'Replay and pause to check the marks. Choose a new start to initialize another run.'
        status('Run saved locally. Play slowly and pause to check where marks drift or disappear.')
        break
      }
      if (state.frames) status(`Analyzing locally: ${state.frames} frames · ${Number(state.source_time).toFixed(1)} / ${Number(state.duration).toFixed(1)} s`)
    }
  } catch (error) { status(error.message) }
  finally { busy = false; controls() }
}
for (const button of document.querySelectorAll('[data-verdict]')) button.onclick = async () => {
  if (!report || !runId) return
  video.pause()
  const frame = frameAtTime(report.frames, video.currentTime, report.nominal_fps)
  if (!frame) { status('Seek to an analyzed source frame before reviewing.'); return }
  try {
    const data = await api(`/api/runs/${runId}/reviews`, { frame_index: frame.frame_index, hand: button.dataset.hand, verdict: button.dataset.verdict })
    reviews = data.reviews; $('review-summary').textContent = reviewSummary(reviews)
    status(`Saved your ${button.dataset.hand} check at source frame ${frame.frame_index}, ${frame.t_seconds.toFixed(3)} s.`)
  } catch (error) { status(error.message) }
}
function draw() {
  const rect = canvas.getBoundingClientRect()
  const w = Math.max(1, Math.round(rect.width * devicePixelRatio)), h = Math.max(1, Math.round(rect.height * devicePixelRatio))
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  ctx.clearRect(0, 0, w, h)
  const frame = report ? frameAtTime(report.frames, video.currentTime, report.nominal_fps) : null
  for (const [hand, color] of [['left', '#67e8f9'], ['right', '#f9a8d4']]) {
    const candidate = report ? frame?.[hand] : seedTime !== null && Math.abs(video.currentTime - seedTime) < 0.002 ? seeds[hand] : null
    $(hand + '-state').textContent = `${hand} · ${report ? candidateLabel(candidate) : candidate ? 'seed selected' : 'uninitialized'}`
    if (candidate && Number.isFinite(candidate.x) && Number.isFinite(candidate.y)) {
      const x = candidate.x * w, y = candidate.y * h
      ctx.strokeStyle = color; ctx.lineWidth = 2 * devicePixelRatio
      ctx.beginPath(); ctx.arc(x, y, 7 * devicePixelRatio, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = color; ctx.font = `${12 * devicePixelRatio}px system-ui`; ctx.fillText(hand, Math.min(w - 45 * devicePixelRatio, x + 10 * devicePixelRatio), Math.max(16 * devicePixelRatio, y - 8 * devicePixelRatio))
    }
  }
  for (const button of document.querySelectorAll('[data-verdict]')) button.disabled = !frame || busy || !video.paused
  requestAnimationFrame(draw)
}
refreshClips().catch((error) => status(error.message))
requestAnimationFrame(draw)
