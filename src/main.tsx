import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/sedgwick-ave-display/latin-400.css'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './index.css'
import App from './App'
import { Rescue } from './components/brand/Rescue'

const root = document.getElementById('root')!
const rescue = root.innerHTML
createRoot(root).render(
  <StrictMode>
    <Rescue html={rescue}>
      <App />
    </Rescue>
  </StrictMode>,
)
