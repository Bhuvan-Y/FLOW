import { useEffect, useRef } from 'preact/hooks'

// Utility: Request fullscreen
function requestFullscreen() {
  const el = document.documentElement;
  if (el.requestFullscreen) el.requestFullscreen();
  else if (el.mozRequestFullScreen) el.mozRequestFullScreen();
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  else if (el.msRequestFullscreen) el.msRequestFullscreen();
}

export function LandingPage({ onStartManagement, onLogin }) {
  const rootRef = useRef(null)

  useEffect(() => {
    const startManagementBtn = rootRef.current.querySelector('#start-management-btn')
    const navLoginBtn = rootRef.current.querySelector('#nav-login-btn')
    const navLoginBtn2 = rootRef.current.querySelector('#nav-login-btn2')
    if (startManagementBtn) startManagementBtn.onclick = (e) => { requestFullscreen(); onStartManagement(e); };
    if (navLoginBtn) navLoginBtn.onclick = (e) => { requestFullscreen(); onLogin(e); };
    if (navLoginBtn2) navLoginBtn2.onclick = (e) => { requestFullscreen(); onLogin(e); };
    // Cleanup
    return () => {
      if (startManagementBtn) startManagementBtn.onclick = null
      if (navLoginBtn) navLoginBtn.onclick = null
      if (navLoginBtn2) navLoginBtn2.onclick = null
    }
  }, [onStartManagement, onLogin])

  return (
    <div ref={rootRef}>
      {/* Navigation */}
      <nav class="fixed top-0 w-full z-50">
        <div class="max-w-7xl mx-auto px-6">
          <div class="flex justify-between h-20 items-center">
            <div class="flex-shrink-0">
              <h1 class="text-3xl font-extrabold bg-gradient-to-r from-white to-gray-400 bg-clip-text font-mono-display">Fl😎w</h1>
            </div>
            <div class="hidden md:flex items-center space-x-8">
              <button id="nav-login-btn" class="bg-white/10 backdrop-blur-xl text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-white/20 transition-all duration-300 border border-white/10">
                Login
              </button>
            </div>
            {/* Mobile menu button */}
            <button id="nav-login-btn2" class="md:hidden bg-white/10 backdrop-blur-xl text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-white/20 transition-all duration-300 border border-white/10">
              Login
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section class="bg-gradient-to-br from-gray-900 to-black min-h-screen flex items-center justify-center px-6 pt-20 relative overflow-hidden">
        {/* Background SVG Patterns */}
        <div class="absolute inset-0 z-0 opacity-10">
          <svg class="absolute top-0 left-0 w-96 h-96" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <path fill="currentColor" d="M42.8,-64.2C54.9,-56.7,63.7,-43.4,68.4,-29C73.1,-14.6,73.8,0.8,70.1,14.8C66.4,28.8,58.4,41.3,47.2,50.8C36,60.3,21.7,66.8,6.2,68.7C-9.3,70.6,-26,67.9,-40.9,60.4C-55.8,52.9,-68.9,40.6,-75.5,25.3C-82.1,10,-82.2,-8.3,-75.6,-23.1C-69,-37.9,-55.8,-49.2,-42.1,-56.3C-28.4,-63.4,-14.2,-66.3,0.8,-67.5C15.8,-68.7,31.7,-68.2,42.8,-64.2Z" transform="translate(100 100)" />
          </svg>
          <svg class="absolute bottom-0 right-0 w-96 h-96" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <path fill="currentColor" d="M39.5,-48.4C51.9,-40.8,63.2,-29.6,67.1,-15.8C71,-2,67.5,14.4,59.7,27.7C51.9,41,39.7,51.2,25.7,56.9C11.7,62.5,-4,63.6,-19.1,59.7C-34.2,55.8,-48.7,47,-57.5,33.7C-66.3,20.4,-69.4,2.7,-65.1,-12.5C-60.8,-27.7,-49.1,-40.3,-36.2,-47.8C-23.3,-55.3,-9.3,-57.7,3.2,-61.5C15.7,-65.2,31.3,-70.4,39.5,-48.4Z" transform="translate(100 100)" />
          </svg>
        </div>

        <div class="max-w-6xl mx-auto text-center relative z-10">
          <div class="space-y-6 fade-in">
            <h1 class="text-5xl md:text-7xl font-extrabold tracking-tight font-mono-display">
              <span class="bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent text-gradient">
                Simplify Tasks.<br class="block" />
                Amplify Results.
              </span>
            </h1>
            <p class="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto font-light">
              Your team's central hub for efficient task management and seamless collaboration.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
              <button id="start-management-btn" class="w-full sm:w-auto bg-white text-black px-8 py-4 rounded-2xl font-semibold hover:bg-gray-100 transition-all duration-300 shadow-lg shadow-white/10 group">
                <span class="flex items-center justify-center">
                  Start Management
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
} 