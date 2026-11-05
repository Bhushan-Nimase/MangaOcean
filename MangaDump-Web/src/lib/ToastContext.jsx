import { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(null)

let nextId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    ({ message, type = 'info', duration = 4000 }) => {
      const id = nextId++
      setToasts((prev) => [...prev, { id, message, type }])
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration)
      }
      return id
    },
    [removeToast],
  )

  const toast = {
    show: showToast,
    success: (msg, duration) => showToast({ message: msg, type: 'success', duration }),
    error: (msg, duration) => showToast({ message: msg, type: 'error', duration }),
    warning: (msg, duration) => showToast({ message: msg, type: 'warning', duration }),
    info: (msg, duration) => showToast({ message: msg, type: 'info', duration }),
    dismiss: removeToast,
  }

  return (
    <ToastContext.Provider value={{ toast, toasts, removeToast }}>
      {children}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context.toast
}

export function useToasts() {
  const context = useContext(ToastContext)
  return context || { toasts: [], removeToast: () => {} }
}

