import { createRoot } from 'react-dom/client'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import '../src/index.css'
import './trailer.css'
import { Trailer } from './Trailer'

createRoot(document.getElementById('root')!).render(<Trailer />)
