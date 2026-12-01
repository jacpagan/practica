import React, { useState } from 'react'
import SessionListItem from './SessionListItem'
import { isDrumSession } from '../drumTracking'

const StickHeightTest = React.lazy(() => import('./StickHeightTest'))

export default function DrumLibrary({ sessions, loading, highlightSession, onRecord, onBack, onOpenSession }) {
  const [showTest, setShowTest] = useState(false)
  const drums = sessions.filter(isDrumSession)
    .sort((left, right) => new Date(right.recorded_at || right.created_at) - new Date(left.recorded_at || left.created_at))

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <button type="button" onClick={onBack} className="text-sm text-gray-600 hover:text-gray-950">← All videos</button>
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-gray-950">Drums</h1>
          <p className="mt-2 text-sm text-gray-500">Your private drumming videos</p>
        </div>
        <button type="button" onClick={onRecord} className="rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white">Record drums</button>
      </header>
      <section className="rounded-xl border border-gray-200 p-4">
        <button type="button" aria-expanded={showTest} onClick={() => setShowTest(!showTest)} className="text-sm font-semibold text-gray-950">
          {showTest ? 'Hide stick-height test' : 'Try the stick-height test'}
        </button>
        {showTest && <StickHeightTest />}
      </section>
      {loading ? <p role="status" className="text-sm text-gray-500">Loading videos</p> : drums.length > 0 ? (
        <div className="space-y-3">
          {drums.map((session) => <SessionListItem key={session.id} session={session} highlight={highlightSession?.id === session.id} onOpen={() => onOpenSession(session)} />)}
        </div>
      ) : <p className="text-sm text-gray-600">No drumming videos found yet.</p>}
      {!loading && <p className="text-sm text-gray-600">To include a clip here, open it in All videos and set its practice series to Drums, or add “drums” to its title.</p>}
    </div>
  )
}
