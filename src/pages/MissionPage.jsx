// Mission detail page (v4): apekon product-page structure (dark hero, dark sunset sheet slides over it),
// dressed in v1's GTA kit: Anton titles, mono HUD labels, pink script, corner brackets, radar, cash counter,
// GTA mission language with each game's own terms as kickers.
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { raise } from '../lib/wanted.js'
import { getEvent, inr, prizeTotal, teamLabel, venues } from '../data/event.js'
import { missionCopy, GTA, RANKS } from '../data/missionCopy.js'
import { Skyline, useInView } from '../components/sections/common.jsx'
import OfficialArt from '../components/cards/OfficialArt.jsx'
import { RoboTrack, BgmiMap, FreeFireBooyah, PlaneCockpit } from '../components/cards/visuals.jsx'
import NotFound from './NotFound.jsx'
import './missionpage.css'

const VIS = { bgmi: BgmiMap, freefire: FreeFireBooyah, 'robo-race': RoboTrack, 'plane-race': PlaneCockpit }
const OFFICIAL = new Set(['bgmi', 'freefire'])
const PLACE = ['1st', '2nd', '3rd']

// GTA-style radar: campus venues as blips, this mission's venue pulsing
function Radar({ venueId }) {
  return (
    <svg className="radar" viewBox="0 0 100 100" aria-hidden="true">
      <defs><clipPath id="radarClip"><circle cx="50" cy="50" r="46" /></clipPath></defs>
      <circle cx="50" cy="50" r="48" className="radar__ring" />
      <g clipPath="url(#radarClip)">
        <rect width="100" height="100" className="radar__bg" />
        <path d="M0 40 H100 M0 72 H100 M30 0 V100 M66 0 V100 M10 100 L60 0" className="radar__road" />
        {Object.entries(venues).map(([id, v]) => (id === venueId ? null : <circle key={id} cx={v.x} cy={v.y} r="2.4" className="radar__blip" />))}
        {venues[venueId] && <g transform={`translate(${venues[venueId].x} ${venues[venueId].y})`}><circle r="7" className="radar__pulse" /><circle r="3.6" className="radar__you" /></g>}
        <path d="M50 44 l4 10 -4 -2.5 -4 2.5z" className="radar__me" />
      </g>
      <text x="50" y="9" textAnchor="middle" className="radar__n">N</text>
    </svg>
  )
}

// GTA cash counter: ticks up once it scrolls into view
function Cash({ value }) {
  const [ref, seen] = useInView({ threshold: 0.4 })
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    let raf; const t0 = performance.now(), D = 1400
    const step = (now) => { const k = Math.min(1, (now - t0) / D); setN(Math.round(value * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [seen, value])
  return <span ref={ref} className="display msn__cash">{inr(n)}</span>
}

function Head({ num, kicker, title, script }) {
  return (
    <header className="msn__head">
      <p className="mono msn__kick"><span className="msn__tick" />{num} · {kicker}<span className="msn__hud" /></p>
      <h2 className="display msn__h">{title}{script && <span className="script">{script}</span>}</h2>
    </header>
  )
}

export default function MissionPage() {
  const { id } = useParams()
  const e = getEvent(id)
  const c = missionCopy[id]
  const root = useRef(null)
  useEffect(() => raise(2), [])

  // hero fades as the sheet slides over it
  useEffect(() => {
    const el = root.current; if (!el) return
    const on = () => el.style.setProperty('--k', Math.min(1, scrollY / innerHeight).toFixed(3))
    on(); addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [id])

  if (!e || !c) return <NotFound />
  const V = VIS[e.id], v = venues[e.venue], S = c.sec
  const visual = OFFICIAL.has(e.id) ? <OfficialArt id={e.id} fallback={<V e={e} />} /> : <V e={e} />

  return (
    <main className="msn" ref={root}>
      <section className="msn__hero" data-num="01" data-label={GTA.briefing}>
        <div className="msn__sky" aria-hidden="true"><div className="msn__glow" /><div className="msn__specks" /><Skyline seed={e.id.length * 11} className="msn__city" /></div>
        <i className="msn__corner msn__corner--tl" aria-hidden="true" /><i className="msn__corner msn__corner--br" aria-hidden="true" />
        <div className="msn__topbar">
          <Link className="mono msn__back" to="/missions">← Jobs board</Link>
          <p className="mono msn__radio"><span className="msn__eq" aria-hidden="true"><i /><i /><i /></span>Radio · {c.radio}</p>
        </div>
        <div className="msn__heroTxt">
          <p className="mono msn__status"><i className="msn__dot" />{c.status} · {e.category === 'gaming' ? 'Esports' : 'Tech'} job · Day {e.day}</p>
          <h1 className="display msn__title">{e.name}<span className="script msn__code">{e.codename}</span></h1>
          <p className="msn__lead">{c.hero}</p>
        </div>
        <div className="msn__heroSide">
          <Radar venueId={e.venue} />
          <div className="msn__wanted frame">
            <span className="mono">Wanted level</span>
            <span className="msn__stars" aria-label={`Wanted level ${e.wanted} of 5`}>{'★'.repeat(e.wanted)}<i>{'★'.repeat(5 - e.wanted)}</i></span>
          </div>
        </div>
        <p className="msn__objective">{c.objective.map(([t, hl], i) => (hl ? <b key={i}>{t}</b> : <span key={i}>{t}</span>))}</p>
      </section>

      <div className="msn__sheet">
        <section className="msn__sec" data-num="02" data-label={GTA.briefing}>
          <Head num="02" kicker={`${GTA.briefing} · ${S.briefing}`} title={e.codename} script="the job" />
          <p className="msn__big">{c.overview}</p>
        </section>

        <section className="msn__media" data-num="03" data-label="Recon">
          <div className="msn__frame">{visual}</div>
          <p className="mono msn__caption"><span>Recon photo · {e.name}</span><span>{v?.name} · Day {e.day}</span></p>
        </section>

        <section className="msn__sec" data-num="04" data-label={GTA.format}>
          <Head num="04" kicker={S.format} title={GTA.format} />
          <dl className="msn__format">
            {(e.format || []).map((f) => <div key={f.k} className="frame"><dt className="mono">{f.k}</dt><dd>{f.v}</dd></div>)}
            <div className="frame"><dt className="mono">Crew · {c.words.crew}</dt><dd>{teamLabel(e)}</dd></div>
            <div className="frame"><dt className="mono">Buy-in · {c.words.buyin}</dt><dd>{inr(e.fee)}<small>{e.teamMax === 1 ? ' per player' : ' per crew'}</small></dd></div>
          </dl>
        </section>

        <section className="msn__sec msn__two" data-num="05" data-label={GTA.rules}>
          <div>
            <Head num="05" kicker={S.rules} title={GTA.rules} />
            <ul className="msn__rules">{e.rules.map((r, i) => <li key={i}>{r}</li>)}</ul>
          </div>
          <div className="msn__prizes">
            <Head num="06" kicker={S.score} title={GTA.score} />
            <p className="mono msn__cashK">Total cut</p>
            <Cash value={prizeTotal(e)} />
            <ol className="msn__podium">
              {e.prizes.map((p, i) => <li key={i} className={`msn__place msn__place--${i + 1} frame`}><span className="mono">{PLACE[i]} · {RANKS[i]}</span><b className="display">{inr(p)}</b></li>)}
            </ol>
          </div>
        </section>

        <section className="msn__sec" data-num="07" data-label={GTA.safehouse}>
          <Head num="07" kicker={S.safehouse} title={GTA.safehouse} />
          <dl className="msn__intel">
            <div className="frame"><dt className="mono">Meet time</dt><dd>Day {e.day}<small>{e.time}</small></dd></div>
            <div className="frame"><dt className="mono">Safehouse</dt><dd>{v?.name}<small>{v?.where}</small></dd></div>
            <div className="frame"><dt className="mono">Contact</dt><dd>{e.contact.name}<small><a href={`tel:${e.contact.phone.replace(/\s/g, '')}`}>☎ {e.contact.phone}</a></small></dd></div>
          </dl>
        </section>

        <section className="msn__end" data-num="08" data-label={GTA.start}>
          <p className="mono msn__kick"><span className="msn__tick" />Objective · {c.cta}<span className="msn__hud" /></p>
          <h2 className="display msn__endH">{GTA.start}<span className="script">{c.cta.toLowerCase()}</span></h2>
          <div className="msn__ctas">
            <Link className="btn btn--hot" to={`/register?event=${e.id}`}>Accept mission · {inr(e.fee)}</Link>
            <Link className="btn msn__ghost" to="/missions">Back to the jobs board</Link>
          </div>
        </section>
      </div>

    </main>
  )
}
