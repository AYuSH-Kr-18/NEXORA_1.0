// /missions: index of every mission (nav "Missions"). Same dark hero + dark sunset sheet as the mission pages.
// Layout (user picks): big index list, each row shows its animated visual; dark sunset sheet.
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { events, inr, prizeTotal, totalPrizePool, teamLabel } from '../data/event.js'
import { useMissionNav } from '../components/Transition.jsx'
import { Skyline } from '../components/sections/common.jsx'
import OfficialArt from '../components/cards/OfficialArt.jsx'
import { RoboTrack, BgmiMap, FreeFireBooyah, PlaneCockpit } from '../components/cards/visuals.jsx'
import './missionpage.css'
import './missionsindex.css'

const VIS = { bgmi: BgmiMap, freefire: FreeFireBooyah, 'robo-race': RoboTrack, 'plane-race': PlaneCockpit }
const OFFICIAL = new Set(['bgmi', 'freefire'])
const GROUPS = [{ cat: 'gaming', title: 'Gaming' }, { cat: 'tech', title: 'Technical' }]
const pad = (n) => String(n).padStart(2, '0')
const Visual = ({ e }) => { const V = VIS[e.id]; return OFFICIAL.has(e.id) ? <OfficialArt id={e.id} fallback={<V e={e} />} /> : <V e={e} /> }

export default function MissionsIndex() {
  const layout = 'list'
  const go = useMissionNav()
  const root = useRef(null)
  const open = (ev, e) => { if (ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); go(`/events/${e.id}`, e) }

  // hero fades as the sheet slides over it
  useEffect(() => {
    const el = root.current
    const on = () => el.style.setProperty('--k', Math.min(1, scrollY / innerHeight).toFixed(3))
    on(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on)
  }, [])

  let n = 0
  return (
    <main className={`msn mi mi--${layout} mi--dark`} ref={root}>
      <section className="msn__hero mi__hero">
        <div className="msn__sky" aria-hidden="true"><div className="msn__glow" /><div className="msn__specks" /><Skyline seed={23} className="msn__city" /></div>
        <i className="msn__corner msn__corner--tl" aria-hidden="true" /><i className="msn__corner msn__corner--br" aria-hidden="true" />
        <div className="msn__topbar"><Link className="mono msn__back" to="/">← Back to the city</Link><p className="mono msn__radio"><span className="msn__eq" aria-hidden="true"><i /><i /><i /></span>Radio · Vice Beat 99.1</p></div>
        <div className="msn__heroTxt mi__heroTxt">
          <p className="mono msn__status"><i className="msn__dot" />Jobs board · {events.length} missions available · 2 days</p>
          <h1 className="display mi__title">Missions<span className="script">pick your job</span></h1>
          <p className="mono mi__total">Total score on the table <b className="display">{inr(totalPrizePool)}</b></p>
        </div>
        <p className="msn__objective">Pick a <b>job</b>, gather your <b>crew</b> and report to the <b>safehouse</b> on fest day.</p>
      </section>

      <div className="msn__sheet mi__sheet">
        {GROUPS.map((g) => {
          const list = events.filter((e) => e.category === g.cat)
          return (
            <section key={g.cat} className="mi__group">
              <header className="msn__head">
                <p className="mono msn__kick"><span className="msn__tick" />{pad(list.length)} {g.cat === 'gaming' ? 'esports' : 'tech'} jobs available<span className="msn__hud" /></p>
                <h2 className="display msn__h">{g.title}<span className="script">missions</span></h2>
              </header>
              <ol className={`mi__items mi__items--${layout}`}>
                {list.map((e) => {
                  n += 1
                  return (
                    <li key={e.id} className="mi__item">
                      <Link to={`/events/${e.id}`} className="mi__link" onClick={(ev) => open(ev, e)}>
                        <div className="mi__txt">
                          <span className="mono mi__num">{pad(n)}<em>● Available</em></span>
                          <span className="display mi__name">{e.name}</span>
                          <span className="script mi__code">{e.codename}</span>
                          <span className="mi__meta mono">
                            <span>Day {e.day}</span><span>Crew {teamLabel(e)}</span><span>Score <b className="mi__prize">{inr(prizeTotal(e))}</b></span>
                            <span>Wanted <b className="mi__stars">{'★'.repeat(e.wanted)}<i>{'★'.repeat(5 - e.wanted)}</i></b></span>
                          </span>
                        </div>
                        <div className="mi__thumb frame"><Visual e={e} /></div>
                        <span className="mi__go" aria-hidden="true">→</span>
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </section>
          )
        })}
      </div>

    </main>
  )
}
