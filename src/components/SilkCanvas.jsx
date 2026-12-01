import { useEffect, useRef } from 'react'
import { isFrozen, frozenT, reducedMotion } from '../lib/clock.js'

// Apekon-style background: soft curved light sheets ("silk") with bright edges
// and slow drifting specks, recoloured to the Vice Sunset palette.
// mode: 'silk'  = silk replaces the v1 sunset (opaque ink base)
//       'layer' = silk glows on top of the v1 sunset (screen blend)
//       'below' = v1 sunset hero, silk fades in once you scroll past it
const FRAG = `
precision mediump float;
uniform vec2 uRes; uniform float uTime, uOpaque, uFade; uniform vec2 uMouse;
const vec3 INK = vec3(.043,.024,.078);
const vec3 PLUM = vec3(.20,.06,.24);
const vec3 ROSE = vec3(.91,.27,.44);
const vec3 PINK = vec3(1.,.24,.55);
const vec3 ORANGE = vec3(1.,.48,.24);
const vec3 GOLD = vec3(1.,.77,.42);
const vec3 TEAL = vec3(0.,.76,.78);
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
vec3 sheet(vec2 p, float cx, float w, float ph, float t, vec3 tint){
  float x = cx + .10*sin(p.y*1.7 + t*.16 + ph) + .045*sin(p.y*4.1 - t*.11 + ph*2.3) + uMouse.x*.02;
  float d = p.x - x;
  float body = exp(-d*d/(w*w)) * .22;                        // wide soft glow
  float e = (d - w*.55) / (w*.10);
  float edge = exp(-e*e) * .9;                               // bright rim on one side
  float env = smoothstep(-.15,.45,p.y) * (1. - smoothstep(.55,1.25,p.y + .25*sin(ph + t*.07)));
  vec3 rim = mix(GOLD, vec3(1.,.93,.85), .35);
  vec3 film = .5 + .5*cos(6.2831*(p.y*.8 + ph + vec3(0.,.33,.67)));  // faint rainbow fringe like the ref
  float g = (d - w*.68)/(w*.06); float fr = exp(-g*g) * .25;
  return (tint*body + rim*edge*.55 + film*fr) * env;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float a = uRes.x / uRes.y;
  vec2 p = vec2(uv.x*a, uv.y);
  float t = uTime;
  vec3 c = mix(INK, PLUM*.55, (1. - smoothstep(0.,1.1,length(uv-vec2(.5,1.05)))));
  vec3 s = vec3(0.);
  s += sheet(p, a*.18, .13, 0.0, t, ROSE);
  s += sheet(p, a*.42, .10, 1.9, t, ORANGE) * .8;
  s += sheet(p, a*.63, .16, 3.7, t, PINK);
  s += sheet(p, a*.86, .12, 5.2, t, GOLD) * .85;
  s += sheet(p, a*1.02, .09, 2.6, t, TEAL) * .5;
  // drifting specks
  float sp = 0.;
  for (int L = 0; L < 2; L++) {
    float sc = L == 0 ? 26. : 52.;
    vec2 q = p*sc + vec2(t*.15*(1.+float(L)), -t*.35*(1.+float(L)*.6));
    vec2 id = floor(q), f = fract(q) - .5;
    float r = h21(id + float(L)*17.);
    if (r > .93) {
      vec2 o = vec2(h21(id+3.1), h21(id+7.7)) - .5;
      float dd = length(f - o*.6);
      float sz = mix(.05, .11, h21(id+1.3)) * (L == 0 ? 1. : .7);
      sp += (1. - smoothstep(0., sz, dd)) * (.45 + .55*sin(t*1.3 + r*40.)) * (L == 0 ? 1. : .55);
    }
  }
  vec3 col = c*uOpaque + s + vec3(1.,.92,.86)*sp*.75;
  gl_FragColor = vec4(col * uFade, 1.);
}`
const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`

export default function SilkCanvas({ mode = 'silk' }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) return
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s }
    const pr = gl.createProgram()
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const U = (n) => gl.getUniformLocation(pr, n)
    const uRes = U('uRes'), uTime = U('uTime'), uOpaque = U('uOpaque'), uFade = U('uFade'), uMouse = U('uMouse')
    const scale = 0.6 // render below native res: the look is soft anyway, keeps it cheap
    const resize = () => { cv.width = Math.round(innerWidth * Math.min(devicePixelRatio, 1.5) * scale); cv.height = Math.round(innerHeight * Math.min(devicePixelRatio, 1.5) * scale); gl.viewport(0, 0, cv.width, cv.height) }
    resize(); addEventListener('resize', resize)
    const m = { x: 0, y: 0, tx: 0, ty: 0 }
    const onMove = (e) => { m.tx = e.clientX / innerWidth - 0.5; m.ty = e.clientY / innerHeight - 0.5 }
    addEventListener('pointermove', onMove, { passive: true })
    const fade = () => (mode === 'below' ? Math.min(1, Math.max(0, (scrollY / innerHeight - 0.35) / 0.5)) : 1)
    const draw = (ms) => {
      m.x += (m.tx - m.x) * 0.04; m.y += (m.ty - m.y) * 0.04
      gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uTime, ms / 1000)
      gl.uniform1f(uOpaque, mode === 'layer' ? 0 : 1); gl.uniform1f(uFade, 1); if (mode === 'below') cv.style.opacity = fade().toFixed(3); gl.uniform2f(uMouse, m.x, m.y)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    let raf
    if (isFrozen) draw(frozenT)
    else if (reducedMotion) draw(12000)
    else { const loop = (ms) => { draw(ms + 12000); raf = requestAnimationFrame(loop) }; raf = requestAnimationFrame(loop) }
    const onScroll = () => { if (mode === 'below') cv.style.opacity = fade().toFixed(3); if (isFrozen || reducedMotion) draw(12000) }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); removeEventListener('scroll', onScroll) }
  }, [mode])
  return <canvas ref={ref} className={`silk silk--${mode}`} aria-hidden="true" />
}

// Phase 1 decision (2026-11-27): user kept v1's background, so silk is off by
// default. ?bg=silk|layer|below still previews it (not remembered).
export function bgMode() {
  return new URLSearchParams(location.search).get('bg') || 'v1'
}
