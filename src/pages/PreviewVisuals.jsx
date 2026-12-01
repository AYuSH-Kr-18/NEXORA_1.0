// Phase 4 preview only: all 6 mission visuals in a grid
import { events } from '../data/event.js'
import { RoboTrack, BgmiMap, FreeFireBooyah, PlaneCockpit } from '../components/cards/visuals.jsx'
const VIS = { bgmi: BgmiMap, freefire: FreeFireBooyah, 'robo-race': RoboTrack, 'plane-race': PlaneCockpit }
export default function PreviewVisuals() {
  return (
    <main style={{ position: 'relative', zIndex: 2, padding: '90px 28px 40px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))', gap: 18, background: '#0b0614' }}>
      {events.map((e) => { const V = VIS[e.id]; return (
        <figure key={e.id} style={{ margin: 0 }}>
          <div style={{ borderRadius: 14, overflow: 'hidden', aspectRatio: '600/380', border: '1px solid rgba(255,246,236,.12)' }}><V e={e} /></div>
          <figcaption className="mono" style={{ fontSize: 12, letterSpacing: '.14em', textTransform: 'uppercase', marginTop: 8, color: 'var(--gold)' }}>{e.name}</figcaption>
        </figure>) })}
    </main>
  )
}
