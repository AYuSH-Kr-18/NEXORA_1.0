import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { raise } from '../../lib/wanted.js'
import { events } from '../../data/event.js'
import { useMissionNav } from '../Transition.jsx'
import { HorizonBreak } from './common.jsx'
import OfficialArt from '../cards/OfficialArt.jsx'
import { RoboTrack, BgmiMap, FreeFireBooyah, PlaneCockpit } from '../cards/visuals.jsx'
import './mlist.css'

// Homepage events (v4 "Homepage events v2"): v3's pinned mission list, re-themed to v1.
// Two lists: Gaming 01-03, then Technical 01-03. Left: rolling counter + dashes.
// Right: rows; the active one opens to codename + short description + animated visual.
// Click title or visual = police transition to the mission page. Phone: stacked, all open.
const GROUPS = [
  { id: 'missions', cat: 'gaming', title: 'Gaming', label: 'esports' },
  { id: 'tech-missions', cat: 'tech', title: 'Technical', label: 'tech' },
]
const BRIEF = {
  bgmi: 'Drop in as a squad of four, loot fast and outlast the circle across six matches. Placement and finishes both pay.',
  freefire: 'A ten-minute island, four-player squads, five matches. Rotate fast, fight smart and chase the Booyah.',
  'robo-race': 'Bring the bot you built. Ramps, sand and hairpins stand between you and the fastest clean lap.',
  'plane-race': 'Six air gates, three laps and one landing that counts. Clean lines beat raw speed up here.',
}
const VIS = { bgmi: BgmiMap, freefire: FreeFireBooyah, 'robo-race': RoboTrack, 'plane-race': PlaneCockpit }
const OFFICIAL = new Set(['bgmi', 'freefire']) // official art when /official/<id>.jpg exists
const pad = (n) => String(n).padStart(2, '0')
const STEP = 0.9 // viewport heights of scroll per mission

function useStatic() {
  const get = () => innerWidth <= 760 || matchMedia('(prefers-reduced-motion: reduce)').matches
  const [s, setS] = useState(get)
  useEffect(() => { const on = () => setS(get()); addEventListener('resize', on); return () => removeEventListener('resize', on) }, [])
  return s
}

function MissionList({ g, list, staticMode }) {
  const go = useMissionNav()
  const secRef = useRef(null), listRef = useRef(null), pinRef = useRef(null)
  const [active, setActive] = useState(0)
  const [offset, setOffset] = useState(0)
  const N = list.length

  // active index from scroll progress through the tall section
  // + scroll locks: one wheel flick / key / swipe = exactly one mission, input locked while it moves;
  //   entering the list from above or below locks onto its first/last mission; past the ends the page scrolls on.
  useEffect(() => {
    if (staticMode) return
    const range = () => { const r = secRef.current; return { top: r.getBoundingClientRect().top + scrollY, len: r.offsetHeight - innerHeight } }
    const yOf = (i) => { const { top, len } = range(); return top + (i / (N - 1)) * len }
    let raf = 0, anim = 0, animating = false, lockUntil = 0, lastInput = 0, idle = 0
    const update = () => {
      const { top, len } = range(), p = (scrollY - top) / len
      setActive(Math.min(N - 1, Math.max(0, Math.round(p * (N - 1)))))
      // fallback for scrollbar drags: settle on the nearest mission once scrolling stops
      clearTimeout(idle)
      idle = setTimeout(() => {
        if (animating) return
        const { top, len } = range(), p = (scrollY - top) / len
        if (p <= 0.001 || p >= 0.999) return
        const y = yOf(Math.round(p * (N - 1)))
        if (Math.abs(y - scrollY) > 4) glide(y, 400)
      }, 300)
    }
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update) }
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
    function glide(to, ms = 550) {
      cancelAnimationFrame(anim); animating = true
      const from = scrollY, t0 = performance.now()
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms)
        scrollTo({ top: from + (to - from) * ease(k), behavior: 'instant' })
        if (k < 1) anim = requestAnimationFrame(step); else animating = false
      }
      anim = requestAnimationFrame(step)
      lockUntil = performance.now() + ms + 80
    }
    // dir: +1 next, -1 previous. Returns true when the list handled (and so blocks) the input.
    const move = (dir) => {
      const { top, len } = range(), now = performance.now()
      const inside = scrollY >= top - 2 && scrollY <= top + len + 2
      // keep swallowing input while gliding or while a trackpad's momentum is still arriving
      if (now < lockUntil || (now - lastInput < 140 && animating)) {
        // `animating` covers the entry glide from outside the list: native scroll must not fight it (that was the jitter)
        if (inside || animating) { lastInput = now; lockUntil = Math.max(lockUntil, Math.min(now + 140, lockUntil + 600)); return true }
        return false
      }
      lastInput = now
      if (!inside) {
        // entering from above or below: lock onto the first / last mission
        const vh = innerHeight
        if (dir > 0 && scrollY < top && scrollY > top - vh * 0.6) { glide(top); return true }
        if (dir < 0 && scrollY > top + len && scrollY < top + len + vh * 0.6) { glide(top + len); return true }
        return false
      }
      const i = Math.round(((scrollY - top) / len) * (N - 1))
      const to = i + dir
      if (to < 0 || to > N - 1) return false // past the ends: let the page scroll on
      glide(yOf(to))
      return true
    }
    const onWheel = (e) => { if (Math.abs(e.deltaY) < 2 || e.ctrlKey) return; if (move(Math.sign(e.deltaY))) e.preventDefault() }
    const onKey = (e) => {
      if (/input|textarea|select/i.test(e.target.tagName)) return
      const d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]
      if (d && move(d)) e.preventDefault()
    }
    let ty = null
    const onTouchStart = (e) => { ty = e.touches[0].clientY }
    const onTouchMove = (e) => {
      if (ty == null) return
      const dy = ty - e.touches[0].clientY
      if (Math.abs(dy) > 24) { if (move(Math.sign(dy))) e.preventDefault(); ty = null }
      else { const { top, len } = range(); if (scrollY > top + 2 && scrollY < top + len - 2) e.preventDefault() }
    }
    on()
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    addEventListener('wheel', onWheel, { passive: false }); addEventListener('keydown', onKey)
    addEventListener('touchstart', onTouchStart, { passive: true }); addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      clearTimeout(idle); cancelAnimationFrame(raf); cancelAnimationFrame(anim)
      removeEventListener('scroll', on); removeEventListener('resize', on)
      removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey)
      removeEventListener('touchstart', onTouchStart); removeEventListener('touchmove', onTouchMove)
    }
  }, [staticMode, N])

  // keep the active row near 30% of the viewport by sliding the list; line the counter up with its title
  useLayoutEffect(() => {
    if (staticMode || !listRef.current) return
    const row = listRef.current.querySelector('.ml__row')
    const body = row?.querySelector('.ml__body')
    const h = row ? row.offsetHeight - (body ? body.offsetHeight : 0) : 160
    const rowTop = Math.max(150, innerHeight * 0.26 - h * 0.55)
    setOffset(rowTop - active * h)
    const title = row?.querySelector('.ml__title')
    if (title) pinRef.current.style.setProperty('--cTop', rowTop + title.offsetTop + 'px')
  }, [active, staticMode])

  const open = (e) => go(`/events/${e.id}`, e)
  return (
    <section id={g.id} ref={secRef} className={`ml ${staticMode ? 'ml--static' : ''}`} style={staticMode ? undefined : { height: `${100 + STEP * 100 * (N - 1)}vh` }}>
      <div className="ml__pin" ref={pinRef}>
        <div className="ml__left">
          <header className="sec-head ml__sechead">
            <p className="mono sec-head__kicker"><span className="sec-head__tick" aria-hidden="true" />{N} {g.label} jobs available<span className="sec-head__hud" aria-hidden="true" /></p>
            <h2 className="display sec-head__title">{g.title}<span className="script sec-head__script">missions</span></h2>
          </header>
          {!staticMode && (
            <div className="ml__counter" aria-hidden="true">
              <div className="ml__count display">
                <span className="ml__total mono">/{pad(N)}</span>
                <span className="ml__g">0</span>
                <span className="ml__digit"><span className="ml__strip" style={{ transform: `translateY(${-active * 100 / N}%)` }}>
                  {list.map((_, i) => <span key={i}>{i + 1}</span>)}
                </span></span>
              </div>
              <div className="ml__dashes">{list.map((_, i) => <i key={i} className={i <= active ? 'on' : ''} />)}</div>
            </div>
          )}
        </div>
        <div className="ml__right">
          <ol className="ml__list" ref={listRef} style={staticMode ? undefined : { transform: `translateY(${offset}px)` }}>
            {list.map((e, i) => {
              const on = staticMode || i === active
              const V = VIS[e.id]
              return (
                <li key={e.id} className={`ml__row ${on ? 'is-on' : ''}`}>
                  <span className="ml__line" aria-hidden="true" />
                  <span className="mono ml__num">Mission {pad(i + 1)}<em>/{pad(N)}</em></span>
                  <h3 className="ml__title"><button type="button" className="display" onClick={() => open(e)}>{e.name}</button></h3>
                  <div className="ml__body" aria-hidden={!on}>
                    <div className="ml__inner">
                      <div className="ml__copy">
                        <p className="script ml__code">{e.codename}</p>
                        <p className="ml__blurb">{BRIEF[e.id] || e.blurb}</p>
                        <p className="mono ml__status"><i />Mission available<span>Wanted <b>{'★'.repeat(e.wanted)}</b><em>{'★'.repeat(5 - e.wanted)}</em></span></p>
                      </div>
                      <button type="button" className="ml__vis frame" onClick={() => open(e)} tabIndex={-1} aria-label={`Open ${e.name}`}>
                        {V ? (OFFICIAL.has(e.id) ? <OfficialArt id={e.id} fallback={<V e={e} />} /> : <V e={e} />) : null}
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

export default function Missions() {
  const staticMode = useStatic()
  // first wanted star when the missions board scrolls into view
  useEffect(() => {
    const el = document.getElementById('missions'); if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { raise(1); io.disconnect() } }, { threshold: 0.1 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return (
    <>
      <div className="ml__horizon"><HorizonBreak seed={19} /></div>
      {GROUPS.map((g) => <MissionList key={g.id} g={g} list={events.filter((e) => e.category === g.cat)} staticMode={staticMode} />)}
    </>
  )
}
