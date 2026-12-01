import './css/loader.css'
import markup from './overlay.html?raw'
import logo from './assets/nexora-neon-logo.webp'
import partner from './assets/raiot-logo.png'

const template = document.createElement('template')
template.innerHTML = markup
template.content.querySelector('[data-logo]').src = logo
template.content.querySelector('[data-partner]').src = partner
document.body.prepend(template.content)
await import('./js/loader.js')
