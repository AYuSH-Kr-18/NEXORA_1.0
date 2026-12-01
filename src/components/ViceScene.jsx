import { useEffect, useRef, useState } from 'react'
import { createVice, heroProgress } from '../gl/vice.js'
import { isFrozen, frozenT, reducedMotion, T } from '../lib/clock.js'
import './vice.css'

// Fixed full-screen 3D city behind the page. Falls back to a CSS sunset without
// WebGL, and to a still frame (redrawn on scroll) when the user prefers reduced motion.
export default function ViceScene({ heroRef, intro, revealed, onProgress }) {
  const ref = useRef(null)
  const [ok, setOk] = useState(true)
  useEffect(() => {
    let city = null
    const getProgress = () => heroProgress(heroRef.current, 3)
    try { city = createVice(ref.current, { getProgress, introEnd: intro ? T.done : 0, onProgress }) } catch (e) { console.warn('WebGL fallback', e) }
    if (!city) { setOk(false); return }
    const still = isFrozen || reducedMotion
    const onResize = () => { city.resize(); if (still) city.renderAt(frozenT ?? 9000) }
    const onScroll = () => {
      if (still) return city.renderAt(frozenT ?? 9000)
      const el = heroRef.current
      city.setActive(!el || el.getBoundingClientRect().bottom > -2 * innerHeight)
    }
    addEventListener('resize', onResize); addEventListener('scroll', onScroll, { passive: true })
    if (still) city.renderAt(frozenT ?? 9000)
    else city.start()
    return () => { removeEventListener('resize', onResize); removeEventListener('scroll', onScroll); city.destroy() }
  }, [intro, heroRef])
  return (
    <div className={`vice ${revealed ? 'is-revealed' : ''}`} aria-hidden="true">
      {ok ? <canvas ref={ref} className="vice__canvas" /> : <div className="vice__fallback" />}
      <div className="vice__veil" />
    </div>
  )
}
