import { useEffect, useState } from 'preact/hooks'

export function LoadingSpinner() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Show the spinner when component mounts
    setIsVisible(true)
  }, [])

  return (
    <>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Major+Mono+Display&display=swap');
          
          .loading-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.92);
            backdrop-filter: blur(12px);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
          }

          .loading-container {
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            max-width: 240px;
            padding: 2rem;
            border-radius: 16px;
            background: rgba(255, 255, 255, 0.03);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
          }

          .logo-container {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            margin-bottom: 2rem;
            position: relative;
          }

          .logo-ghost {
            font-size: 3rem;
            opacity: 0;
            transform: translateY(20px) scale(0.8);
            filter: drop-shadow(0 0 12px rgba(255, 255, 255, 0.2));
          }

          .logo-ghost.animate {
            animation: ghostFloat 3s ease-in-out infinite,
                       fadeInScale 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }

          .logo-text {
            font-family: 'Major Mono Display', monospace;
            font-size: 2.5rem;
            color: white;
            opacity: 0;
            transform: translateY(10px);
            letter-spacing: 0.1em;
            text-shadow: 0 0 20px rgba(255, 255, 255, 0.2);
          }

          .logo-text.animate {
            animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards 0.2s;
          }

          .progress-container {
            width: 180px;
            height: 4px;
            background: rgba(255, 255, 255, 0.05);
            border-radius: 2px;
            overflow: hidden;
            margin: 1.5rem 0;
          }

          .progress-bar {
            height: 100%;
            width: 100%;
            background: linear-gradient(
              90deg,
              rgba(59, 130, 246, 0),
              rgba(163, 163, 163, 0.6),
              rgba(147, 51, 234, 0.8),
              rgba(133, 133, 133, 0.6),
              rgba(59, 130, 246, 0)
            );
            transform: translateX(-100%);
          }

          .progress-bar.animate {
            animation: progressFlow 2s cubic-bezier(0.37, 0, 0.63, 1) infinite;
          }

          .loading-text {
            font-family: 'Major Mono Display', monospace;
            font-size: 0.875rem;
            color: rgba(255, 255, 255, 0.4);
            letter-spacing: 0.2em;
            margin-top: 1rem;
            opacity: 0;
            animation: textPulse 2s ease-in-out infinite;
            animation-delay: 0.8s;
          }

          @keyframes ghostFloat {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(-10px) scale(1.05); }
          }

          @keyframes fadeInScale {
            0% { 
              opacity: 0;
              transform: translateY(20px) scale(0.8);
            }
            100% { 
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          @keyframes fadeInUp {
            0% {
              opacity: 0;
              transform: translateY(10px);
            }
            100% {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes progressFlow {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(0); }
            100% { transform: translateX(100%); }
          }

          @keyframes textPulse {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 0.7; }
          }
        `}
      </style>
      <div class="loading-overlay" style={{ display: isVisible ? 'flex' : 'none' }}>
        <div class="loading-container">
          <div class="logo-container">
            <div class={`logo-text ${isVisible ? 'animate' : ''}`}>Fl😎w</div>
          </div>
          <div class="progress-container">
            <div class={`progress-bar ${isVisible ? 'animate' : ''}`}></div>
          </div>
          <div class="loading-text">LOADING</div>
        </div>
      </div>
    </>
  )
} 