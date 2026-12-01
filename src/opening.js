import { isFrozen, markIntroSeen, reducedMotion, shouldPlayIntro } from './lib/clock.js'

if (!isFrozen && !reducedMotion && shouldPlayIntro()) {
  const page = document.getElementById('root')
  document.documentElement.classList.add('nexo-loading')
  page.inert = true
  const reveal = () => {
    page.inert = false
    document.documentElement.classList.remove('nexo-loading')
  }
  document.addEventListener('nexora:ready', () => {
    markIntroSeen()
    reveal()
  }, { once: true })
  import('../nexora-loading/opening.js').catch(() => {
    document.getElementById('nexo-loader')?.remove()
    reveal()
  })
}
