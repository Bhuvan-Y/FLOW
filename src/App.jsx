import { useState, useEffect } from 'preact/hooks'
import { checkMasterEmail } from './services/firebase.js'
import { testSupabaseConnection } from './services/supabase.js'
import CreateMasterEmail from './components/sections/CreateMasterEmail.jsx'
import { LandingPage } from './components/sections/LandingPage.jsx'
import Login from './components/sections/Login.jsx'
import CreateAdmin from './components/sections/CreateAdmin.jsx'
import Dashboard from './components/dashboard/Dashboard.jsx'
import BottomNav from './components/dashboard/BottomNav.jsx'
import InvitedUserRegistration from './components/sections/InvitedUserRegistration.jsx'
import { LoadingSpinner } from './components/LoadingSpinner.jsx'
import { ToastProvider } from './components/Toast.jsx'
import { performanceMonitor } from './utils/performance.js'
import firestoreUsageTriggers from './utils/firestoreTriggers.js'

export function App() {
  const [currentSection, setCurrentSection] = useState('landing')
  const [sectionHistory, setSectionHistory] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [userData, setUserData] = useState(null)
  const [dashboardSection, setDashboardSection] = useState('dashboard')

  useEffect(() => {
    initializeApp()
    
    // Listen for URL changes
    const handleUrlChange = () => {
      if (window.location.pathname === '/join') {
        setCurrentSection('invitedUserRegistration')
      }
    }
    
    window.addEventListener('popstate', handleUrlChange)
    
    return () => {
      window.removeEventListener('popstate', handleUrlChange)
    }
  }, [])

  const initializeApp = async () => {
    try {
      // Test Supabase connection
      try {
        await testSupabaseConnection()
      } catch (error) {
        console.warn('Supabase connection test failed:', error)
      }

      // Check for existing user data
      const storedUserData = localStorage.getItem('userData')
      
      // Check for invited user registration route first
      if (window.location.pathname === '/join') {
        setCurrentSection('invitedUserRegistration')
      } else if (storedUserData) {
        const parsedUserData = JSON.parse(storedUserData)
        setUserData(parsedUserData)
        setCurrentSection('dashboard')
      } else {
        setCurrentSection('landing')
      }

      setIsLoading(false)
    } catch (error) {
      console.error('Error initializing app:', error)
      setIsLoading(false)
    }
  }

  const showSectionWithTransition = (sectionName, pushHistory = true) => {
    if (currentSection === sectionName) return

    if (pushHistory && currentSection) {
      setSectionHistory(prev => [...prev, currentSection])
    }
    setCurrentSection(sectionName)
  }

  const handleDashboardSectionChange = (sectionName) => {
    setDashboardSection(sectionName)
  }

  const goBack = () => {
    if (sectionHistory.length > 0) {
      const prev = sectionHistory[sectionHistory.length - 1]
      setSectionHistory(prev => prev.slice(0, -1))
      setCurrentSection(prev)
    }
  }

  const handleStartManagement = async () => {
    const masterEmail = await checkMasterEmail()
    if (!masterEmail) {
      showSectionWithTransition('createMasterEmail')
    } else {
      showSectionWithTransition('login')
    }
  }

  const handleLoginSuccess = () => {
    showSectionWithTransition('dashboard')
  }

  const handleCreateAdmin = () => {
    showSectionWithTransition('createAdmin')
  }

  const handleLogin = () => {
    showSectionWithTransition('login')
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      performanceMonitor.stop()
    }
  }, [])

  if (isLoading) {
    return <LoadingSpinner />
  }

  return (
    <ToastProvider>
      <div id="app">
        {currentSection === 'landing' && (
          <LandingPage 
            onStartManagement={handleStartManagement}
            onLogin={handleLogin}
          />
        )}
        
        {currentSection === 'createMasterEmail' && (
          <CreateMasterEmail 
            onBack={goBack}
          />
        )}
        
        {currentSection === 'login' && (
          <Login 
            onLoginSuccess={handleLoginSuccess}
            onCreateAdmin={handleCreateAdmin}
            onBack={goBack}
          />
        )}
        
        {currentSection === 'createAdmin' && (
          <CreateAdmin 
            onLogin={handleLogin}
            onBack={goBack}
          />
        )}
        
        {currentSection === 'dashboard' && (
          <Dashboard 
            currentSection={dashboardSection} 
            onSectionChange={handleDashboardSectionChange} 
          />
        )}
        
        {currentSection === 'invitedUserRegistration' && (
          <InvitedUserRegistration />
        )}

        {/* Bottom Navigation - Only show on dashboard */}
        {currentSection === 'dashboard' && (
          <BottomNav 
            currentSection={dashboardSection} 
            onSectionChange={handleDashboardSectionChange} 
          />
        )}
      </div>
    </ToastProvider>
  )
} 