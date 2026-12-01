// Mission visuals in v1 Vice Sunset colours (original art, no game assets).
import { inr } from '../../data/event.js'
import { useEffect, useId, useRef } from 'react'
import './visuals.css'

const TRACK = 'M130,312 C80,312 62,278 78,236 L132,104 C144,74 170,64 200,72 L330,106 C356,113 374,106 388,90 L414,62 C430,44 458,42 476,56 L548,122 C572,145 566,172 540,188 L436,250 C414,263 404,280 398,296 C392,312 376,318 356,318 Z'
// Robo Race: kerbed circuit with the racing line and a ghost car lapping it (R47 idea, v1 colours)
export function RoboTrack() {
  const lineRef = useRef(null), carRef = useRef(null)
  // move the bot along the racing line (SMIL animateMotion stalls in some browsers); pauses while off-screen
  useEffect(() => {
    const path = lineRef.current, car = carRef.current
    const len = path.getTotalLength(), LAP = 7000
    let raf = 0, vis = true, t0 = performance.now()
    const place = (now) => {
      const d = (((now - t0) % LAP) / LAP) * len
      const a = path.getPointAtLength(d), b = path.getPointAtLength((d + 2) % len)
      car.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})`)
    }
    const loop = (now) => { place(now); if (vis) raf = requestAnimationFrame(loop) }
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(raf); if (vis) raf = requestAnimationFrame(loop) })
    io.observe(path.ownerSVGElement)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { place(t0); return () => io.disconnect() }
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [])
  return (
    <svg className="vis vis--track" viewBox="0 0 600 380" role="img" aria-label="Race track with a bot lapping it">
      <path d={TRACK} className="trk__shadow" />
      <path d={TRACK} className="trk__kerbBase" />
      <path d={TRACK} className="trk__kerb" />
      <path d={TRACK} className="trk__road" />
      <path d={TRACK} className="trk__line" ref={lineRef} />
      <g className="trk__start" transform="translate(150,298)">
        {[0, 1, 2, 3].map((i) => [0, 1].map((j) => <rect key={i + '' + j} x={i * 7} y={j * 7 + 6} width="7" height="7" className={(i + j) % 2 ? 'a' : 'b'} />))}
      </g>
      {[['T1', 96, 200], ['T4', 360, 98], ['T6', 545, 150], ['T9', 410, 300]].map(([t, x, y]) => (
        <g key={t} className="trk__turn"><circle cx={x} cy={y} r="14" /><text x={x} y={y + 4} textAnchor="middle">{t}</text></g>
      ))}
      <g className="trk__car" ref={carRef} transform="translate(130 312)">
        <rect x="-11" y="-6" width="22" height="12" rx="3" />
        <rect x="3" y="-4" width="5" height="8" rx="1" className="trk__glass" />
      </g>
    </svg>
  )
}

// BGMI: drop map poster. Island at dusk, flight path with the plane, white safe zone, shrinking teal blue-zone, drop pin.
const FLIGHT = 'M-40,40 L640,330'
export function BgmiMap() {
  const id = useId().replace(/:/g, '')
  return (
    <svg className="vis vis--bgmi" viewBox="0 0 600 380" role="img" aria-label="Island drop map with plane path and closing zone">
      <defs>
        <linearGradient id={`sea${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a0f4a" /><stop offset="1" stopColor="#120624" /></linearGradient>
        <clipPath id={`clip${id}`}><rect width="600" height="380" /></clipPath>
      </defs>
      <rect width="600" height="380" fill={`url(#sea${id})`} />
      <g clipPath={`url(#clip${id})`}>
        <g className="bg__grid">{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${i * 50} 0V380`} />)}{Array.from({ length: 8 }, (_, i) => <path key={'h' + i} d={`M0 ${i * 50}H600`} />)}</g>
        <path className="bg__island" d="M120,90 Q190,40 290,62 Q380,38 450,92 Q520,140 500,210 Q520,280 450,320 Q360,360 270,338 Q170,352 128,296 Q76,240 104,176 Q84,128 120,90Z" />
        <path className="bg__inland" d="M170,128 Q230,100 300,116 Q370,100 420,148 Q432,200 410,240 Q362,290 290,282 Q220,278 190,236 Q160,190 170,128Z" />
        <path className="bg__road" d="M150,280 Q260,250 360,290 M140,180 Q230,170 290,220 Q340,250 450,230 M300,90 Q300,170 290,280" />
        {[[210, 150], [350, 140], [250, 250], [400, 210], [180, 210]].map(([x, y], i) => <rect key={i} className="bg__town" x={x} y={y} width="14" height="10" />)}
        <path className="bg__flight" d={FLIGHT} />
        <g className="bg__plane"><path d="M-16,0 H16 M-4,-12 L6,0 L-4,12 M11,-6 V6" /></g>
        <circle className="bg__safe" cx="305" cy="205" r="72" />
        <circle className="bg__blue" cx="300" cy="200" r="230" />
        <g className="bg__pin" transform="translate(262 168)"><path d="M0,0 l-8,-16 h16z" /><rect x="-2.5" y="-34" width="5" height="18" /><circle r="5" /></g>
      </g>
      <g className="bg__hud">
        <rect x="16" y="16" width="168" height="30" /><text x="28" y="36">ZONE 1 CLOSING</text>
        <rect x="474" y="16" width="110" height="30" /><text x="486" y="36">ALIVE <tspan className="vis__gold">64</tspan></text>
        <text x="20" y="364" className="bg__coord">MARK YOUR DROP · SQUADS TPP</text>
      </g>
    </svg>
  )
}

// Free Fire: BOOYAH! #1 result screen. Striped v1 sun behind, squad of 4 slots with energy bars filling, kills ticking.
export function FreeFireBooyah({ e }) {
  const squad = [['P1', 0.95, 7], ['P2', 0.8, 4], ['P3', 0.65, 3], ['P4', 0.9, 5]]
  return (
    <svg className="vis vis--ff" viewBox="0 0 600 380" role="img" aria-label="Booyah, rank 1 result screen">
      <defs>
        <linearGradient id="ffSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a0b2e" /><stop offset=".55" stopColor="#7a1f6e" /><stop offset="1" stopColor="#e8466f" /></linearGradient>
        <linearGradient id="ffSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd27a" /><stop offset=".6" stopColor="#ff7a3d" /><stop offset="1" stopColor="#ff3d8b" /></linearGradient>
        <clipPath id="ffSunClip"><circle cx="300" cy="200" r="120" /></clipPath>
      </defs>
      <rect width="600" height="380" fill="url(#ffSky)" />
      <g className="ff__rays">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M300,200 L285,-300 L315,-300Z" transform={`rotate(${i * 30} 300 200)`} />)}</g>
      <g clipPath="url(#ffSunClip)"><rect x="180" y="80" width="240" height="240" fill="url(#ffSun)" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="180" y={208 + i * 16} width="240" height={3 + i * 1.6} fill="#7a1f6e" />)}</g>
      <rect y="250" width="600" height="130" className="ff__floor" />
      <g className="ff__rank"><path d="M44,26 h86 l-12,22 l12,22 h-86z" /><text x="80" y="56" textAnchor="middle">#1</text></g>
      <text x="580" y="46" textAnchor="end" className="vis__mono">RANK 1 / 12 SQUADS</text>
      <g className="ff__title">
        <text x="300" y="168" textAnchor="middle" className="ff__booyah">BOOYAH!</text>
        <text x="300" y="196" textAnchor="middle" className="ff__sub">SQUAD WINS · {inr(e.prizes[0])}</text>
      </g>
      {squad.map(([n, en, k], i) => (
        <g key={n} transform={`translate(${30 + i * 138} 270)`} className="ff__slot" style={{ '--i': i }}>
          <rect width="128" height="86" className="ff__card" />
          <text x="12" y="24" className="ff__name">{n}</text>
          <text x="116" y="24" textAnchor="end" className="ff__kills">{k} <tspan>KILLS</tspan></text>
          <text x="12" y="52" className="vis__mono vis__dim">ENERGY</text>
          <rect x="12" y="60" width="104" height="10" className="ff__barBg" />
          <rect x="12" y="60" width={104 * en} height="10" className="ff__bar" />
        </g>
      ))}
    </svg>
  )
}

// Plane Race: attitude indicator ("leveler") banking, plus the cockpit view flying through gate G3 into the sunset.
export function PlaneCockpit() {
  return (
    <svg className="vis vis--plane" viewBox="0 0 600 380" role="img" aria-label="Attitude indicator and cockpit view through gate G3">
      <defs>
        <linearGradient id="plSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a0f4a" /><stop offset=".55" stopColor="#b0287e" /><stop offset=".8" stopColor="#ff7a3d" /><stop offset="1" stopColor="#ffc56b" /></linearGradient>
        <clipPath id="plAdi"><circle cx="140" cy="190" r="104" /></clipPath>
        <clipPath id="plView"><rect x="276" y="20" width="304" height="340" rx="14" /></clipPath>
      </defs>
      <rect width="600" height="380" fill="#120624" />
      {/* leveler */}
      <circle cx="140" cy="190" r="122" className="pl__bezel" />
      <g clipPath="url(#plAdi)"><g className="pl__horizon">
        <rect x="-60" y="-20" width="400" height="210" fill="url(#plSky)" />
        <rect x="-60" y="190" width="400" height="230" className="pl__ground" />
        <path d="M-60,190 H340" className="pl__line" />
        {[-20, -10, 10, 20].map((p) => <path key={p} d={`M${140 - (p % 20 ? 16 : 30)},${190 - p * 3} H${140 + (p % 20 ? 16 : 30)}`} className="pl__pitch" />)}
      </g></g>
      {[-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60].map((d) => <path key={d} d="M140,72 v12" className={`pl__tick ${d % 30 ? '' : 'is-big'}`} transform={`rotate(${d} 140 190)`} />)}
      <path d="M72,190 h40 l10,12 l18,-12 l18,12 l10,-12 h40" className="pl__wings" />
      <circle cx="140" cy="190" r="4" className="pl__dot" />
      <text x="140" y="346" textAnchor="middle" className="vis__mono">ATTITUDE · LEVEL</text>
      {/* cockpit view */}
      <g clipPath="url(#plView)">
        <rect x="276" y="20" width="304" height="250" fill="url(#plSky)" />
        <circle cx="428" cy="250" r="56" className="pl__sun" />
        {[0, 1, 2].map((i) => <rect key={i} x="360" y={252 + i * 9} width="140" height={2 + i} fill="#b0287e" />)}
        <rect x="276" y="262" width="304" height="98" className="pl__ground" />
        <path d="M410,262 L446,262 L560,360 L296,360Z" className="pl__runway" />
        <g className="pl__gate">
          <path d="M392,200 V262 M464,200 V262" className="pl__pylon" />
          <path d="M386,196 H470" className="pl__banner" />
          <text x="428" y="192" textAnchor="middle" className="pl__g3">G3</text>
        </g>
        <g className="pl__craft"><path d="M428,300 l-46,8 h92z M428,286 v26 M416,318 h24" /></g>
      </g>
      <rect x="276" y="20" width="304" height="340" rx="14" className="pl__frame" />
      <text x="292" y="44" className="vis__mono">ALT 120 M</text>
      <text x="564" y="44" textAnchor="end" className="vis__mono vis__gold">GATE 3 / 6</text>
    </svg>
  )
}
