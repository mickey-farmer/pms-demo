import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AcademyProvider } from './store.tsx'
import { ToastProvider } from '@pms/components/Toast'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AcademyProvider>
        <App />
      </AcademyProvider>
    </ToastProvider>
  </StrictMode>,
)
