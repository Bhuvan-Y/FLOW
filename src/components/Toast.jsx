import { createContext, useContext, useState, useCallback } from 'preact/compat'

const ToastContext = createContext()

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const show = useCallback((message, type = 'success') => {
    const id = Date.now()
    const newToast = { id, message, type, visible: true }
    
    setToasts(prev => [...prev, newToast])

    // Auto hide after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id))
    }, 5000)
  }, [])

  const hide = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id))
  }, [])

  const configs = {
    success: {
      bgColor: 'bg-gradient-to-r from-green-900/80 to-emerald-900/80',
      borderColor: 'border-green-500/30',
      iconColor: 'text-emerald-400',
      icon: (
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    error: {
      bgColor: 'bg-gradient-to-r from-red-900/80 to-rose-900/80',
      borderColor: 'border-red-500/30',
      iconColor: 'text-rose-400',
      icon: (
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    info: {
      bgColor: 'bg-gradient-to-r from-blue-900/80 to-indigo-900/80',
      borderColor: 'border-blue-500/30',
      iconColor: 'text-blue-400',
      icon: (
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    }
  }

  return (
    <ToastContext.Provider value={{ show, hide }}>
      {children}
      <div class="fixed bottom-8 right-8 z-50 flex flex-col gap-3">
        {toasts.map(toast => {
          const config = configs[toast.type]
          return (
            <div
              key={toast.id}
              class={`
                flex items-center gap-3 px-6 py-4 rounded-2xl 
                ${config.bgColor} border ${config.borderColor} 
                backdrop-blur-md shadow-xl 
                min-w-[360px] max-w-[420px]
                transition-all duration-400 ease-out
                animate-fade-in
              `}
              style={{
                opacity: toast.visible ? 1 : 0,
                transform: toast.visible ? 'translateY(0)' : 'translateY(20px)'
              }}
            >
              <div class={`${config.iconColor} bg-white/10 p-2 rounded-xl`}>
                {config.icon}
              </div>
              <p class="text-white/90 font-medium flex-1 text-sm">{toast.message}</p>
              <button 
                onClick={() => hide(toast.id)}
                class="text-white/50 hover:text-white/90 transition-colors duration-200 p-1 hover:bg-white/10 rounded-lg"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

// Toast class for backward compatibility
export class Toast {
  constructor() {
    this.show = (message, type = 'success') => {
      // For components that use the class-based approach
      // We'll use a simple console.log for now
      console.log(`Toast [${type}]: ${message}`);
      
      // Try to use the context if available
      try {
        const { show } = useToast();
        show(message, type);
      } catch (error) {
        // Fallback to console if context is not available
        console.log(`Toast [${type}]: ${message}`);
      }
    };
  }
} 