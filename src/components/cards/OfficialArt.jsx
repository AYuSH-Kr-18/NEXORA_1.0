// Official game art (v4, user: "use official stuff and animate them").
// Loads /official/<id>.jpg (+ optional /official/<id>-logo.png). Until the file exists, the drawn visual shows.
// Animation: slow zoom + pointer parallax, Vice Sunset tint, and a small in-game overlay per game.
import { useEffect, useRef, useState } from 'react'
import './official.css'

const CREDIT = { bgmi: '© Krafton', freefire: '© Garena' }

function Overlay({ id }) {
  if (id === 'bgmi') return (
    <svg className="oa__ov" viewBox="0 0 600 380" aria-hidden="true">
      <circle cx="300" cy="190" r="260" className="oa__zone" />
      <rect x="16" y="314" width="168" height="30" className="oa__chip" /><text x="28" y="334" className="oa__label">ZONE 1 CLOSING</text>
    </svg>
  )
  if (id === 'freefire') return (
    <svg className="oa__ov" viewBox="0 0 600 380" aria-hidden="true">
      <g className="oa__booyah"><text x="300" y="330" textAnchor="middle">BOOYAH!</text></g>
      <g className="oa__rank"><path d="M20,20 h70 l-10,18 l10,18 h-70z" /><text x="50" y="46" textAnchor="middle">#1</text></g>
    </svg>
  )
  return null
}

export default function OfficialArt({ id, fallback }) {
  const [ok, setOk] = useState(false)
  const [logo, setLogo] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const img = new Image(); img.onload = () => setOk(true); img.src = `/official/${id}.jpg`
    const lg = new Image(); lg.onload = () => setLogo(true); lg.src = `/official/${id}-logo.png`
  }, [id])
  useEffect(() => {
    const el = ref.current; if (!el || !ok) return
    const on = (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); el.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)) }
    const off = () => { el.style.setProperty('--mx', 0); el.style.setProperty('--my', 0) }
    el.addEventListener('pointermove', on); el.addEventListener('pointerleave', off)
    return () => { el.removeEventListener('pointermove', on); el.removeEventListener('pointerleave', off) }
  }, [ok])
  if (!ok) return fallback
  return (
    <div className={`oa oa--${id}`} ref={ref}>
      <div className="oa__img" style={{ backgroundImage: `url(/official/${id}.jpg)` }} />
      <div className="oa__tint" />
      <Overlay id={id} />
      {logo && <img className="oa__logo" src={`/official/${id}-logo.png`} alt="" />}
      <span className="oa__credit mono">{CREDIT[id]}</span>
    </div>
  )
}
