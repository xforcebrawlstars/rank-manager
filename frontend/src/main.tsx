import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fortawesome/fontawesome-free/css/fontawesome.min.css'
import '@fortawesome/fontawesome-free/css/solid.min.css'
import '@fortawesome/fontawesome-free/css/brands.min.css'
import './index.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Elemento #root não encontrado.')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
)
