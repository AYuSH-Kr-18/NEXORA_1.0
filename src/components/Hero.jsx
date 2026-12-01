import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { fest } from '../data/event.js'
import { now, isFrozen, frozenT, T, shouldPlayIntro, markIntroSeen, reducedMotion } from '../lib/clock.js'
import { setIntro } from '../lib/intro.js'
import ViceScene from './ViceScene.jsx'
import { heroProgress } from '../gl/vice.js'
import Loader from './Loader.jsx'
import { unlock } from '../lib/achievements.js'
import './hero.css'

function useCountdown(iso, frozen) {
  const target = new Date(iso).getTime()
  const [n, setN] = useState(() => (frozen ? target - 86 * 864e5 - 4 * 36e5 - 1234e3 : Date.now()))
  useEffect(() => { if (frozen) return; const id = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(id) }, [frozen])
  const ms = Math.max(0, target - (frozen ? target - 86 * 864e5 - 4 * 36e5 - 1234e3 : n))
  const d = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, mm = Math.floor(ms / 6e4) % 60, ss = Math.floor(ms / 1e3) % 60
  const p = (x) => String(x).padStart(2, '0')
  return `${d}D ${p(hh)}H ${p(mm)}M ${p(ss)}S`
}

export default function Hero() {
  const [intro] = useState(() => shouldPlayIntro() && !reducedMotion)
  const [t, setT] = useState(() => (intro ? (isFrozen ? frozenT : 0) : 1e9))
  const [skipped, setSkipped] = useState(false)
  const heroRef = useRef(null)
  const chapRefs = useRef([])
  const countdown = useCountdown(fest.startsAt, isFrozen)

  // drive the intro timeline
  useEffect(() => {
    if (!intro || isFrozen) return
    let raf
    const tick = () => { const v = now(); setT(v); if (v < T.done + 200) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [intro])
  const tt = skipped ? 1e9 : t
  const hudIn = tt >= T.hudStart
  useEffect(() => { setIntro({ playing: tt < T.done, hud: hudIn }) }, [hudIn, tt < T.done])
  useEffect(() => { if (tt >= T.done) markIntroSeen() }, [tt >= T.done])
  useEffect(() => () => setIntro({ playing: false, hud: true }), [])
  useEffect(() => {
    document.body.style.overflow = tt < T.hudStart ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [tt < T.hudStart])

  // scroll: the hero is a tall track; --p (0..1) drives the title, and each fact
  // gets its own moment on screen while the camera drives into the city
  useEffect(() => {
    const el = heroRef.current
    const on = () => {
      const p = heroProgress(el)
      el.style.setProperty('--p', p.toFixed(4))
      chapRefs.current.forEach((c, i) => {
        if (!c) return
        const d = p - (0.17 + i * 0.115) // all five done by ~0.7, before the next section slides in
        c.style.opacity = Math.min(1, Math.max(0, (0.075 - Math.abs(d)) / 0.03)).toFixed(3)
        c.style.setProperty('--d', d.toFixed(4))
      })
      if (p > 0.8) unlock('tour')
    }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [])

  const skip = () => { setSkipped(true); markIntroSeen() }

  return (
    <section className={`hero ${hudIn ? 'is-in' : ''}`} ref={heroRef} aria-label={`${fest.name} ${fest.version}`}>
      <ViceScene heroRef={heroRef} intro={intro && !skipped} revealed={tt >= T.revealStart} />
      {intro && tt < T.loaderOut + 400 && <Loader t={tt} onSkip={skip} />}

      <div className="hero__stage">
        <div className="hero__inner">
          <h1 className="hero__title">
            <span className="hero__line display">{fest.name.split('').map((c, i) => <span key={i} style={{ '--i': i }}>{c}</span>)}</span>
            <span className="hero__line hero__line--ver display">{fest.version.split('').map((c, i) => <span key={i} style={{ '--i': i + 6 }}>{c}</span>)}</span>
            <span className="hero__script script">{fest.edition}</span>
          </h1>
        </div>

        <ol className="hero__chapters">
          {fest.heroInfo.map((x, i) => (
            <li key={x.k} ref={(n) => { chapRefs.current[i] = n }} className={`hero__chap hero__chap--${i % 2 ? 'r' : 'l'}`} style={{ opacity: 0 }}>
              <span className="mono hero__k">{String(i + 1).padStart(2, '0')} / {x.k}</span>
              <b className="display hero__big">{x.v}</b>
            </li>
          ))}
          <li ref={(n) => { chapRefs.current[fest.heroInfo.length] = n }} className="hero__chap hero__chap--c" style={{ opacity: 0 }}>
            <span className="mono hero__k">Organised by</span>
            <b className="display hero__big hero__org">
              <img src={fest.organiserLogo} alt="" width="276" height="320" />{fest.organiserShort}
            </b>
          </li>
        </ol>

        <div className="hero__bl hud-fade" style={{ '--d': 7 }}>
          <a href="#briefing" className="hero__down" aria-label="Scroll to briefing">
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 4v15M5 12l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          </a>
          <p className="mono"><b>Scroll to drive in</b><br />{fest.tagline}</p>
        </div>

        <div className="hero__br hud-fade" style={{ '--d': 8 }}>
          <div className="hero__count frame">
            <span className="mono hero__k">Starts in</span>
            <span className="mono hero__cd">{countdown}</span>
            <span className="stars mono" aria-label="Wanted level 3 of 5">★★★<span className="off">★★</span></span>
          </div>
          <div className="hero__ctas">
            <Link to="/register" className="btn btn--hot">Start the heist</Link>
            <a href="#missions" className="btn">View missions ↓</a>
          </div>
        </div>
      </div>
    </section>
  )
}
