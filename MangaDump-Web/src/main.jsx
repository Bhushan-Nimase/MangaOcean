import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import ToastContainer from './components/ui/ToastContainer.jsx'
import { AuthProvider } from './lib/AuthContext.jsx'
import { ThemeProvider, initTheme } from './lib/ThemeContext.jsx'
import { ToastProvider } from './lib/ToastContext.jsx'
import { queryClient } from './lib/queryClient.js'
import './index.css'

initTheme() // apply the saved light/dark choice before the first paint

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BrowserRouter>
            <ThemeProvider>
              <AuthProvider>
                <App />
                <ToastContainer />
              </AuthProvider>
            </ThemeProvider>
          </BrowserRouter>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)
