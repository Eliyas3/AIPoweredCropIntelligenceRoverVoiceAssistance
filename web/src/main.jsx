import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import './styles/parts.css'
import './styles/leaf.css'
import './styles/field.css'
import './styles/crops.css'
import './styles/how.css'
import { App } from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)
