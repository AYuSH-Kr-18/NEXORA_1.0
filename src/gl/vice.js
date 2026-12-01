// ============================================================================
//  Hero background: a code-built 3D beach city at sunset (Three.js).
//  Scroll flies the camera from above the sea down onto a palm-lined neon
//  boulevard; the pointer tilts the camera. Blender facades occupy the existing boulevard lots.
// ============================================================================
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const SUN = new THREE.Vector3(-0.42, 0.045, -1).normalize() // low sun, ahead-left over the sea
const FOG = new THREE.Color('#867484')
const FOG_NEAR = 120, FOG_FAR = 1900
const SHORE = -34 // land starts at x > SHORE, sea is to the left
// beachfront hotel paints: flamingo, mint, peach, lilac, sky
const PASTEL = ['#ff8fb8', '#7fe0c8', '#ffb38a', '#c9a4ff', '#8fd3ff', '#fff0c8'].map((c) => new THREE.Color(c))

const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
float fogF(float d){ return clamp((d - ${FOG_NEAR}.) / (${FOG_FAR}. - ${FOG_NEAR}.), 0., 1.); }
`

// world position varying, shared by the custom shaders
const WORLD_VS = /* glsl */ `
varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vH; varying vec3 vCol; varying vec2 vC;
void main(){
  mat4 m = modelMatrix;
  vCol = vec3(0.); vC = vec2(0.);
  #ifdef USE_INSTANCING_COLOR
    vCol = instanceColor;
  #endif
  #ifdef USE_INSTANCING
    m = m * instanceMatrix;
    vSeed = instanceMatrix[3].x * .137 + instanceMatrix[3].z * .711;
    vH = length(instanceMatrix[1].xyz);
    vC = instanceMatrix[3].xz;
  #else
    vSeed = 0.; vH = 0.;
  #endif
  vec4 w = m * vec4(position, 1.);
  vW = w.xyz; vN = normalize(mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: NOISE + /* glsl */ `
      uniform vec3 uSun; uniform float uTime; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.);
        vec3 c = mix(vec3(.69, .42, .31), vec3(.44, .27, .30), smoothstep(.0, .06, h));
        c = mix(c, vec3(.21, .19, .29), smoothstep(.05, .18, h));
        c = mix(c, vec3(.055, .085, .16), smoothstep(.16, .5, h));
        float s = max(dot(d, uSun), 0.);
        c += vec3(1., .4, .15) * pow(s, 12.) * .45 + vec3(1., .5, .3) * pow(s, 120.) * .6;
        // long streaky clouds near the horizon, lit from below
        vec2 cp = vec2(atan(d.x, -d.z) * 2.2 + uTime * .004, h * 26.);
        float cl = smoothstep(.5, .78, fbm(cp * vec2(1., .35))) * smoothstep(.0, .03, h) * (1. - smoothstep(.08, .34, h));
        c = mix(c, mix(vec3(.25, .21, .28), vec3(.82, .54, .40), pow(s, 6.)), cl * .75);
        // sun disc (HDR so bloom picks it up), half sunk into the sea
        float disc = smoothstep(.9987, .9989, dot(d, uSun));
        c = mix(c, vec3(3.2, 2.2, 1.2), disc * (1. - cl * .6));
        gl_FragColor = vec4(c, 1.);
      }`,
  })
}

function seaMaterial(uTime) {
  return new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN }, uTime, uFog: { value: FOG } },
    vertexShader: WORLD_VS,
    fragmentShader: NOISE + /* glsl */ `
      uniform vec3 uSun, uFog; uniform float uTime;
      varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vH; varying vec3 vCol; varying vec2 vC;
      void main(){
        vec2 p = vW.xz;
        float e = .6;
        float a = noise(p * .09 + vec2(uTime * .12, 0.)) + .5 * noise(p * .37 - vec2(0., uTime * .3));
        float bx = noise((p + vec2(e, 0.)) * .09 + vec2(uTime * .12, 0.)) + .5 * noise((p + vec2(e, 0.)) * .37 - vec2(0., uTime * .3));
        float bz = noise((p + vec2(0., e)) * .09 + vec2(uTime * .12, 0.)) + .5 * noise((p + vec2(0., e)) * .37 - vec2(0., uTime * .3));
        vec3 n = normalize(vec3((a - bx) * 1.6, 1., (a - bz) * 1.6));
        vec3 V = normalize(vW - cameraPosition);
        vec3 R = reflect(V, n);
        float fres = pow(1. - max(-V.y, 0.), 5.);
        vec3 c = mix(vec3(.025, .055, .075), vec3(.48, .33, .34), fres);
        float s = max(dot(R, uSun), 0.);
        c += vec3(3., 1.7, .8) * pow(s, 400.) + vec3(1., .45, .35) * pow(s, 22.) * .35;
        c = mix(c, uFog, fogF(length(vW - cameraPosition)));
        gl_FragColor = vec4(c, 1.);
      }`,
  })
}

function buildingMaterial(uTime) {
  return new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN }, uTime, uFog: { value: FOG } },
    vertexShader: WORLD_VS,
    fragmentShader: NOISE + /* glsl */ `
      uniform vec3 uSun, uFog; uniform float uTime;
      varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vH; varying vec3 vCol; varying vec2 vC;
      vec3 deco(vec3 n){
        // pastel beachfront hotel: ribbon windows, neon roof trim, a vertical neon fin facing the road
        vec3 c = vCol * (.32 + .55 * max(dot(n, uSun), 0.) + .18 * clamp(vW.y / 20., 0., 1.));
        if (n.y > .5) return c * .6;
        float fl = fract(vW.y / 3.2);
        float ribbon = step(.38, fl) * step(fl, .68) * step(2.5, vW.y) * step(vW.y, vH - 2.);
        float lit = step(.45, hash(vec2(floor(vW.y / 3.2), floor((abs(n.x) > .5 ? vW.z : vW.x) / 4.)) + vSeed));
        c = mix(c, vec3(.06, .03, .1), ribbon * .75);
        c += vec3(1.6, 1.05, .6) * ribbon * lit * .8;
        vec3 neon = fract(vSeed * 5.3) > .5 ? vec3(2.6, .4, 1.4) : vec3(.3, 2.3, 2.4);
        c = mix(c, neon, step(vH - .55, vW.y));                                     // roof trim
        c = mix(c, neon.zxy * .9 + .2, step(2.1, vW.y) * step(vW.y, 2.4));        // ground-floor line
        float fin = step(n.x, -.5) * step(abs(vW.z - vC.y), .35) * step(4., vW.y) * step(vW.y, vH - 1.);
        return mix(c, neon, fin);
      }
      void main(){
        vec3 n = normalize(vN);
        if (dot(vCol, vCol) > .001) {
          gl_FragColor = vec4(mix(deco(n), uFog, fogF(length(vW - cameraPosition)) * .8), 1.);
          return;
        }
        float up = clamp(vW.y / 90., 0., 1.);
        vec3 c = mix(vec3(.028, .034, .052), vec3(.09, .095, .14), up);
        c += vec3(.68, .39, .25) * max(dot(n, uSun), 0.) * .45;         // warm sunset on sun-facing walls
        if (n.y < .5) {
          vec2 f = abs(n.x) > .5 ? vec2(vW.z, vW.y) : vec2(vW.x, vW.y);
          vec2 cell = floor(f / vec2(2.2, 3.));
          vec2 q = fract(f / vec2(2.2, 3.));
          float win = step(.22, q.x) * step(q.x, .78) * step(.28, q.y) * step(q.y, .72) * step(2., vW.y);
          float r = hash(cell + vSeed);
          float floorLight = hash(vec2(cell.y, vSeed));
          float lit = step(mix(.42, .83, floorLight), r) * win;
          vec3 wc = r > .93 ? vec3(.53, 1.15, 1.22) : r > .86 ? vec3(1.42, .64, .92) : vec3(1.65, 1.18, .78);
          c = mix(c, vec3(.03, .015, .06), win * .6);
          c += wc * lit * mix(.45, 1.15, floorLight) * (.93 + .07 * sin(uTime * .5 + r * 40.) * step(.97, r));
          // neon band under the roofline
          float band = step(vH - 1.4, vW.y) * step(vW.y, vH - .8) * step(.45, fract(vSeed * 3.7));
          c = mix(c, fract(vSeed * 9.1) > .5 ? vec3(2.4, .35, 1.3) : vec3(.25, 2.1, 2.2), band);
        }
        float fg = fogF(length(vW - cameraPosition));
        gl_FragColor = vec4(mix(c, uFog, fg * fg * .85), 1.);
      }`,
  })
}

function palmGeometry() {
  const parts = []
  const trunk = new THREE.CylinderGeometry(0.16, 0.3, 10, 7, 12, true).translate(0, 5, 0)
  const tp = trunk.attributes.position
  for (let i = 0; i < tp.count; i++) tp.setX(i, tp.getX(i) + 0.018 * tp.getY(i) ** 2)
  trunk.computeVertexNormals()
  parts.push(trunk)
  const top = new THREE.Vector3(0.018 * 100, 10, 0)
  for (let i = 0; i < 10; i++) {
    const leaf = new THREE.PlaneGeometry(5.2, 1, 10, 1)
    const lp = leaf.attributes.position
    for (let k = 0; k < lp.count; k++) {
      const u = (lp.getX(k) + 2.6) / 5.2 // 0 at trunk, 1 at tip
      const w = Math.sin(Math.min(1, u * 1.15) * Math.PI) * (0.55 - 0.25 * u) + 0.02
      lp.setXYZ(k, u * 5.2, -1.9 * u * u + 0.9 * u, lp.getY(k) * w * 1.4)
    }
    leaf.rotateY((i / 10) * Math.PI * 2 + (i % 2) * 0.25).translate(top.x, top.y, top.z)
    leaf.computeVertexNormals()
    parts.push(leaf)
  }
  return mergeGeometries(parts)
}

// 0..1 across the pinned hero; with max > 1 it keeps counting while the next section scrolls over
export function heroProgress(el, max = 1) {
  if (!el) return 0
  const span = el.offsetHeight - innerHeight
  return span > 0 ? Math.min(max, Math.max(0, -el.getBoundingClientRect().top / span)) : 0
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function createVice(canvas, { getProgress, introEnd = 0, onProgress }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.82
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(FOG, FOG_NEAR, FOG_FAR)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 4000)
  const uTime = { value: 0 }

  // seeded random so the city is the same on every load
  let seed = 20270219
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), skyMaterial())
  sky.renderOrder = -1
  scene.add(sky)

  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), seaMaterial(uTime))
  sea.position.y = -0.4
  scene.add(sea)

  const land = new THREE.Mesh(new THREE.PlaneGeometry(1200, 2400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#160818' }))
  land.position.set(SHORE + 600, 0, -800)
  scene.add(land)
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(26, 2400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#7a3f46' }))
  sand.position.set(SHORE + 13, 0.02, -800)
  scene.add(sand)

  // road with lane dashes drawn on a small canvas texture
  const rc = document.createElement('canvas'); rc.width = 64; rc.height = 256
  const rx = rc.getContext('2d')
  rx.fillStyle = '#1d0f24'; rx.fillRect(0, 0, 64, 256)
  rx.fillStyle = '#ffd27a'; rx.fillRect(30, 0, 4, 140)
  rx.fillStyle = '#ff9fc4'; rx.fillRect(2, 0, 2, 256); rx.fillRect(60, 0, 2, 256)
  const roadTex = new THREE.CanvasTexture(rc)
  roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 220); roadTex.colorSpace = THREE.SRGBColorSpace
  roadTex.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const road = new THREE.Mesh(new THREE.PlaneGeometry(10, 2400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: roadTex }))
  road.position.set(0, 0.04, -800)
  scene.add(road)

  scene.add(new THREE.HemisphereLight('#ced9f1', '#554044', 0.85))
  const sunLight = new THREE.DirectionalLight('#ffcca3', 1.8)
  sunLight.position.copy(SUN).multiplyScalar(100)
  scene.add(sunLight)

  // buildings: boulevard blocks on the right, downtown ahead, an island skyline across the bay
  const boxes = []
  for (let z = 40; z > -900; z -= 16 + rnd() * 10) {
    boxes.push([24 + rnd() * 4, z, 12 + rnd() * 6, 9 + rnd() * 12, 12 + rnd() * 5, PASTEL[Math.floor(rnd() * PASTEL.length)]])
    for (let row = 1; row < 3; row++) {
      const x = 22 + row * 28 + rnd() * 8
      const tall = z < -350 ? 1.8 : 1
      boxes.push([x, z, 10 + rnd() * 12, 16 + rnd() ** 2 * 40 * tall * (1 + row * 0.5), 10 + rnd() * 6])
    }
  }
  for (let i = 0; i < 70; i++) boxes.push([-60 + rnd() * 300, -950 - rnd() * 400, 14 + rnd() * 20, 30 + rnd() ** 1.6 * 150, 14 + rnd() * 20])
  for (let i = 0; i < 55; i++) boxes.push([-1000 + rnd() * 300, -1150 - rnd() * 260, 14 + rnd() * 18, 20 + rnd() ** 1.8 * 120, 14 + rnd() * 18])
  const bMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), buildingMaterial(uTime), boxes.length)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3()
  const black = new THREE.Color(0, 0, 0)
  boxes.forEach(([x, z, w, h, d, col], i) => { bMesh.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.identity(), s.set(w, h, d))); bMesh.setColorAt(i, col || black) })
  scene.add(bMesh)

  let disposed = false
  const loader = new GLTFLoader()
  function loadBuildings(file, skyline) {
    loader.load(import.meta.env.BASE_URL + file, ({ scene: library }) => {
      if (disposed) {
        library.traverse((part) => { part.geometry?.dispose(); part.material?.dispose?.() })
        return
      }
      // Fit each facade inside the original block envelope. Keep the original
      // instances visible until the replacement geometry has loaded.
      const lots = boxes.map((box, index) => ({ box, index })).filter(({ box }) => skyline ? !box[5] : !!box[5])
      const hidden = new THREE.Matrix4().makeScale(0, 0, 0)
      library.updateMatrixWorld(true)
      library.children.forEach((building, variant) => {
        const assigned = lots.filter((_, i) => i % library.children.length === variant)
        const bounds = new THREE.Box3().setFromObject(building)
        const size = bounds.getSize(new THREE.Vector3())
        const center = bounds.getCenter(new THREE.Vector3())
        building.traverse((part) => {
          if (!part.isMesh) return
          // Rear towers use the original world-space window and neon shader.
          const row = new THREE.InstancedMesh(part.geometry, skyline ? bMesh.material : part.material, assigned.length)
          if (skyline) part.material.dispose()
          assigned.forEach(({ box: [x, z, w, h, d] }, i) => {
            const fit = new THREE.Matrix4().makeScale(w / size.x, h / size.y, d / size.z)
            fit.setPosition(x - center.x * w / size.x, -bounds.min.y * h / size.y, z - center.z * d / size.z)
            row.setMatrixAt(i, fit.multiply(part.matrixWorld))
          })
          scene.add(row)
        })
        assigned.forEach(({ index }) => bMesh.setMatrixAt(index, hidden))
      })
      bMesh.instanceMatrix.needsUpdate = true
      composer.render()
    }, undefined, (error) => console.warn('City asset unavailable', file, error))
  }
  loadBuildings('city-blocks.glb', false)
  loadBuildings('skyline-towers.glb', true)

  // palms: both sides of the road plus a loose row on the beach
  const palmMat = new THREE.MeshLambertMaterial({ color: '#2a0d2a', side: THREE.DoubleSide })
  palmMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloat sw = sin(uTime * 1.1 + instanceMatrix[3].z * .21) * .0016 * position.y * position.y; transformed.x += sw; transformed.z += sw * .6;')
  }
  const spots = []
  for (let z = 30; z > -900; z -= 15) { spots.push([-8, z]); spots.push([8, z + 7]) }
  for (let z = 60; z > -900; z -= 9 + rnd() * 14) spots.push([SHORE + 4 + rnd() * 16, z])
  const palms = new THREE.InstancedMesh(palmGeometry(), palmMat, spots.length)
  spots.forEach(([x, z], i) => {
    const k = 0.8 + rnd() * 0.5
    palms.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), x < 0 ? rnd() * 0.8 + Math.PI : rnd() * 0.8), s.set(k, k, k)))
  })
  scene.add(palms)
  loader.load(import.meta.env.BASE_URL + 'coastal-palm.glb', ({ scene: model }) => {
    const tree = model.children[0]
    tree.material.dispose()
    if (disposed) {
      tree.geometry.dispose()
      return
    }
    palms.geometry.dispose()
    palms.geometry = tree.geometry
    palms.computeBoundingSphere()
    palmMat.color.set(0xffffff)
    palmMat.vertexColors = true
    palmMat.needsUpdate = true
    composer.render()
  }, undefined, (error) => console.warn('Palm model unavailable', error))

  // glowing street lamps in alternating pink / teal
  const lampPos = []
  for (let z = 22; z > -900; z -= 30) lampPos.push([-5.6, z], [5.6, z - 15])
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial(), lampPos.length)
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.07, 5, 5).translate(0, 2.5, 0), new THREE.MeshLambertMaterial({ color: '#1a0a1e' }), lampPos.length)
  const pink = new THREE.Color(3.2, 0.5, 1.6), teal = new THREE.Color(0.3, 2.6, 2.8)
  lampPos.forEach(([x, z], i) => {
    lamps.setMatrixAt(i, m4.compose(v.set(x, 5.1, z), q.identity(), s.set(1, 1, 1)))
    lamps.setColorAt(i, i % 4 < 2 ? pink : teal)
    poles.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.identity(), s.set(1, 1, 1)))
  })
  scene.add(lamps, poles)

  // ---- post: bloom makes the neon, windows and sun glow
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }))
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.26, 0.32, 1.1)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  // ---- camera path: aerial over the sea -> down onto the boulevard
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-95, 46, 150), new THREE.Vector3(-58, 26, 70), new THREE.Vector3(-14, 9, 10), new THREE.Vector3(0, 2.6, -70),
  ])
  const look = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-30, 22, -400), new THREE.Vector3(-10, 14, -400), new THREE.Vector3(0, 7, -400), new THREE.Vector3(0, 4.5, -400),
  ])
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3()
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }
  let p = getProgress()

  let lastT = 0
  function place(t) {
    const k = 1 - Math.exp(-Math.min(0.1, Math.max(0, t - lastT)) * 8); lastT = t // frame-rate independent ease
    p += (getProgress() - p) * k
    onProgress?.(p) // the hero text is painted from this same eased value, in this same frame, so text and city never drift apart
    const pc = Math.min(1, p), drive = Math.max(0, p - 1)
    const e = pc < 0.5 ? 2 * pc * pc : 1 - (-2 * pc + 2) ** 2 / 2
    path.getPoint(e, pos); look.getPoint(e, tgt)
    pos.z -= drive * 260; tgt.z -= drive * 260
    const intro = 1 - smooth(0, introEnd, t * 1000) // boot fly-in: start higher and further back
    pos.y += intro * 70; pos.z += intro * 120; pos.x -= intro * 30
    ptr.sx += (ptr.x - ptr.sx) * k * 0.6; ptr.sy += (ptr.y - ptr.sy) * k * 0.6
    pos.y += Math.sin(t * 0.4) * 0.6 * (1 - e)
    tgt.x += ptr.sx * 40; tgt.y += -ptr.sy * 18
    pos.x += ptr.sx * 3; pos.y += -ptr.sy * 1.5
    camera.position.copy(pos); camera.lookAt(tgt)
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.25 : 1.5)
    const w = canvas.clientWidth, h = canvas.clientHeight
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false)
    composer.setPixelRatio(dpr); composer.setSize(w, h)
    bloom.resolution.set(w / 2, h / 2)
    camera.aspect = w / h
    camera.fov = w / h < 1 ? 68 : 50 // portrait: widen so the skyline still fits
    camera.updateProjectionMatrix()
  }

  function draw(t) { uTime.value = t; sky.material.uniforms.uTime.value = t; place(t); composer.render() }

  const onMove = (e) => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1 }
  let raf = 0, t0 = performance.now(), running = false, active = true
  const frame = () => { draw((performance.now() - t0) / 1000); raf = requestAnimationFrame(frame) }
  const kick = () => { cancelAnimationFrame(raf); if (running && active && !document.hidden) raf = requestAnimationFrame(frame) }

  resize()
  return {
    start() { running = true; addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('visibilitychange', kick); kick() },
    // pause while the hero is scrolled far out of view; the last frame stays on the canvas
    setActive(on) { if (on !== active) { active = on; kick() } },
    renderAt(ms) { p = getProgress(); lastT = ms / 1000; draw(ms / 1000) },
    resize,
    destroy() {
      disposed = true
      running = false; cancelAnimationFrame(raf)
      removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', kick)
      renderer.dispose(); composer.dispose()
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
      roadTex.dispose()
    },
  }
}
