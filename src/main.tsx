import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import { escucharAvisoInstalacion } from './aplicacion/instalacion'
import { vibrarAlGuardar } from './aplicacion/haptica'
// El worker guarda sólo la estructura pública. Las APIs y fotografías nunca se cachean.
if ('serviceWorker' in navigator && !location.pathname.startsWith('/demo')) {
  void navigator.serviceWorker.register('/sw.js').catch(() => {})
}

escucharAvisoInstalacion()
vibrarAlGuardar()
// Safari de iPhone sólo aplica `:active` (la respuesta al tocar) si hay algún
// `touchstart` escuchando. Pasivo y vacío: no frena el scroll.
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
