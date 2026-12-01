// Cinematic mission transition: v3 bars + title card, re-themed to v1 Vice Sunset,
// with v1's police lights built in (user, Phase 2: "close to v3 but i want to have
// that police start thing too so integrate them").
// Use: const go = useMissionNav(); go('/events/bgmi', event)
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { setQuiet, useWanted } from '../lib/wanted.js'
import './transition.css'

const Ctx = createContext(null)
const NAV = 750, OUT = 1500, END = 2300 // ms: navigate, bars open, done

export function TransitionProvider({ children }) {
  const nav = useNavigate()
  const [st, setSt] = useState(null)
  const busy = useRef(false)
  const { event: wanted } = useWanted()
  const [raised, setRaised] = useState(null)
  // a wanted level gained during the transition shows in the title card, not as a separate toast
  useEffect(() => { if (st && wanted?.quiet && wanted.kind === 'wanted') setRaised(wanted) }, [wanted, st])

  const go = (to, e = {}) => {
    if (busy.current) return; busy.current = true
    setRaised(null); setQuiet(true)
    setSt({ phase: 'in', e })
    setTimeout(() => { nav(to); window.scrollTo(0, 0) }, NAV)
    setTimeout(() => setSt((s) => s && { ...s, phase: 'out' }), OUT)
    setTimeout(() => { setSt(null); setQuiet(false); busy.current = false }, END)
  }
  const e = st?.e || {}
  return (
    <Ctx.Provider value={go}>
      {children}
      {st && (
        <div className={`tx tx--${st.phase}`} aria-hidden="true">
          <div className="tx__bar tx__bar--t" />
          <div className="tx__bar tx__bar--b" />
          <div className="tx__lightbar" />
          <div className="tx__police" />
          <div className="tx__card">
            <span className="mono tx__sub">{e.category === 'tech' ? 'Tech mission' : 'Esports mission'}</span>
            <span className="display tx__title">{e.name}</span>
            <span className="script tx__code">{e.codename}</span>
          </div>
          <div className="tx__card tx__card--low">
            <span className="tx__stars" aria-label={`Wanted level ${e.wanted} of 5`}>
              {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= (e.wanted || 0) ? 'on' : ''} style={{ '--i': i }}>★</i>)}
            </span>
            <span className={`mono tx__msg ${raised ? 'is-up' : ''}`}>{raised ? `Wanted level up · ${raised.msg}` : `Wanted level ${e.wanted}`}</span>
          </div>
        </div>
      )}
    </Ctx.Provider>
  )
}
export const useMissionNav = () => useContext(Ctx)
