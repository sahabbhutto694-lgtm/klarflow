import { createRoot } from 'react-dom/client'
// Inter via system stack; no webfont download keeps the app fully offline and GDPR-clean.
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
}
