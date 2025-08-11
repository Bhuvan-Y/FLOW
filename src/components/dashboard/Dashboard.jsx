import { h } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import SideNav from './SideNav.jsx';
import TopNav from './TopNav.jsx';
import Overview from './sections/Overview.jsx';
import Projects from './sections/Projects.jsx';
import Tasks from './sections/Tasks.jsx';
import Team from './sections/Team.jsx';
import Calendar from './sections/Calendar.jsx';
import Communications from './sections/Communications.jsx';
import UserProfile from './sections/UserProfile.jsx';
import { auth, db } from '../../services/firebase.js';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useToast } from '../Toast.jsx';

const Dashboard = ({ currentSection: appCurrentSection, onSectionChange: appOnSectionChange }) => {
    const [currentSection, setCurrentSection] = useState('dashboard');
    const [showNamePopup, setShowNamePopup] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { showToast } = useToast();
    
    const sections = {
        dashboard: Overview,
        projects: Projects,
        tasks: Tasks,
        team: Team,
        calendar: Calendar,
        communications: Communications,
        userprofile: UserProfile,
        'my-work': Tasks
    };

    // Use app-level currentSection if provided, otherwise use local state
    const activeSection = appCurrentSection || currentSection;

    useEffect(() => {
        // Check for user name after a short delay to ensure auth is initialized
        const timer = setTimeout(() => {
            init();
        }, 1000);

        // Listen for custom navigation events from Overview component
        const handleCustomNavigation = (event) => {
            const section = event.detail;
            if (sections[section]) {
                handleSectionChange(section);
            }
        };

        window.addEventListener('changeDashboardSection', handleCustomNavigation);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('changeDashboardSection', handleCustomNavigation);
        };
    }, []);

    const init = async () => {
        const user = auth.currentUser;
        if (user) {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            const userData = userDoc.data() || {};
            
            // Check if displayName exists in either Firestore or localStorage
            const localData = JSON.parse(localStorage.getItem('userData') || '{}');
            if (!userData.displayName && !localData.displayName) {
                setShowNamePopup(true);
            }
        }
    };

    const handleSectionChange = (sectionName) => {
        if (sections[sectionName]) {
            // Use app-level onSectionChange if provided, otherwise use local state
            if (appOnSectionChange) {
                appOnSectionChange(sectionName);
            } else {
                setCurrentSection(sectionName);
            }
        }
    };

    const handleNameSubmit = async (e) => {
        e.preventDefault();
        if (!displayName.trim()) return;

        setIsSubmitting(true);
        
        try {
            const user = auth.currentUser;
            if (user) {
                // Update Firestore
                await updateDoc(doc(db, 'users', user.uid), {
                    displayName: displayName.trim()
                });

                // Update localStorage
                const userData = JSON.parse(localStorage.getItem('userData') || '{}');
                userData.displayName = displayName.trim();
                localStorage.setItem('userData', JSON.stringify(userData));

                // Show success message
                showToast('Profile updated successfully!', 'success');
                
                // Close popup
                setShowNamePopup(false);
                setDisplayName('');
            }
        } catch (error) {
            showToast('Error updating profile. Please try again.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const CurrentSectionComponent = sections[activeSection];

    return (
        <div className="dashboard">
            {/* Name Popup */}
            {showNamePopup && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-gray-900/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl max-w-md w-full mx-4 border border-gray-700/50">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-xl border border-white/[0.08]">
                                <svg className="h-6 w-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="text-2xl font-semibold text-white">Complete Your Profile</h2>
                                <p className="text-gray-400 text-sm mt-1">Please enter your name to continue</p>
                            </div>
                        </div>

                        <form onSubmit={handleNameSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label htmlFor="displayName" className="block text-sm font-medium text-gray-300">Full Name</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <input 
                                        type="text" 
                                        id="displayName" 
                                        required
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        className="block w-full pl-10 pr-3 py-3 border border-gray-700 rounded-xl
                                        bg-gray-800/50 text-white placeholder-gray-400
                                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                                        transition-all duration-200 backdrop-blur-sm
                                        hover:border-gray-600"
                                        placeholder="Enter your full name"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end space-x-3">
                                <button 
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex items-center justify-center px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700
                                    hover:from-blue-500 hover:to-blue-600
                                    text-white font-medium rounded-xl
                                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-900
                                    transition-all duration-200 shadow-lg shadow-blue-500/25
                                    disabled:opacity-50 disabled:cursor-not-allowed
                                    group"
                                >
                                    {isSubmitting ? (
                                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                    ) : (
                                        <>
                                            <span>Continue</span>
                                            <svg className="ml-2 h-5 w-5 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                            </svg>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Dashboard Layout */}
            <div className="dashboard-layout">
                {/* SideNav Container */}
                <div id="sidenav-container">
                    <SideNav 
                        currentSection={activeSection}
                        onSectionChange={handleSectionChange}
                    />
                </div>
                
                {/* Main Content */}
                <div className="main-content">
                    {/* TopNav Container */}
                    <div id="topnav-container">
                        <TopNav currentSection={activeSection} />
                    </div>
                    
                    {/* Content Wrapper */}
                    <div className="content-wrapper">
                        <div className="section-container section-fade-in">
                            {activeSection === 'my-work' ? (
                                <Tasks section="my-work" />
                            ) : activeSection === 'tasks' ? (
                                <Tasks section="tasks" />
                            ) : (
                            <CurrentSectionComponent />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .dashboard {
                    min-height: 100vh;
                    width: 100%;
                    background: linear-gradient(to bottom right, rgb(17, 24, 39), rgb(0, 0, 0));
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    overflow: hidden;
                    color: #f3f4f6;
                }

                /* Background SVG Patterns */
                .dashboard::before,
                .dashboard::after {
                    content: '';
                    position: absolute;
                    width: 400px;
                    height: 400px;
                    background-color: currentColor;
                    opacity: 0.1;
                    z-index: 0;
                    pointer-events: none;
                }

                .dashboard::before {
                    top: -200px;
                    left: -200px;
                    border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%;
                    transform: rotate(-45deg);
                    animation: morph 15s linear infinite;
                }

                .dashboard::after {
                    bottom: -200px;
                    right: -200px;
                    border-radius: 58% 42% 30% 70% / 55% 55% 45% 45%;
                    transform: rotate(45deg);
                    animation: morph 15s linear infinite reverse;
                }

                @keyframes morph {
                    0% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; }
                    50% { border-radius: 58% 42% 30% 70% / 55% 55% 45% 45%; }
                    100% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; }
                }

                .dashboard-layout {
                    position: relative;
                    z-index: 1;
                    height: 100vh;
                    display: flex;
                }

                #sidenav-container {
                    position: fixed;
                    top: 0;
                    left: 0;
                    bottom: 0;
                    z-index: 50;
                }
                
                .main-content {
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    position: relative;
                    transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    height: 100vh;
                    z-index: 1;
                }

                #topnav-container {
                    position: fixed;
                    top: 0;
                    right: 0;
                    left: 0;
                    z-index: 40;
                    transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                
                @media (min-width: 1024px) {
                    .main-content {
                        margin-left: 280px;
                    }
                    #topnav-container {
                        left: 280px;
                    }
                }
                
                .content-wrapper {
                    position: fixed;
                    top: 72px;
                    right: 0;
                    bottom: 0;
                    left: 0;
                    overflow-y: scroll;
                    overflow-x: hidden;
                    transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    padding: 2rem;
                    height: calc(100vh - 72px);
                }

                @media (min-width: 1024px) {
                    .content-wrapper {
                        left: 280px;
                    }
                }

                .section-container {
                    max-width: 1920px;
                    width: 100%;
                    margin: 0 auto;
                    min-height: calc(100vh - 72px - 4rem);
                    display: flex;
                    flex-direction: column;
                    gap: 2rem;
                    position: relative;
                    z-index: 1;
                }

                .section-fade-in {
                    animation: fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1);
                }
                
                @keyframes fadeIn {
                    from { 
                        opacity: 0; 
                        transform: translateY(10px); 
                    }
                    to { 
                        opacity: 1; 
                        transform: translateY(0); 
                    }
                }
                
                .glass-card {
                    background: rgba(255, 255, 255, 0.03);
                    backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    border-radius: 1rem;
                    box-shadow: 
                        0 4px 6px -1px rgba(0, 0, 0, 0.1),
                        0 2px 4px -1px rgba(0, 0, 0, 0.06),
                        inset 0 1px 0 rgba(255, 255, 255, 0.1);
                    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1),
                                box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                }

                .glass-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 
                        0 10px 25px -5px rgba(0, 0, 0, 0.1),
                        0 8px 10px -6px rgba(0, 0, 0, 0.1),
                        inset 0 1px 0 rgba(255, 255, 255, 0.1);
                }
                
                .content-wrapper::-webkit-scrollbar {
                    width: 6px;
                }

                .content-wrapper::-webkit-scrollbar-track {
                    background: rgba(255, 255, 255, 0.05);
                }

                .content-wrapper::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 3px;
                }

                .content-wrapper::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.2);
                }
                
                @media (max-width: 768px) {
                    .content-wrapper {
                        top: 64px;
                        padding: 1rem;
                        height: calc(100vh - 64px);
                    }
                    
                    .section-container {
                        min-height: calc(100vh - 64px - 2rem);
                        gap: 1rem;
                    }
                }

                @supports (-webkit-touch-callout: none) {
                    .dashboard {
                        min-height: -webkit-fill-available;
                    }
                    .content-wrapper {
                        height: calc(100vh - 72px - env(safe-area-inset-bottom));
                    }
                    .section-container {
                        min-height: calc(100vh - 72px - 4rem - env(safe-area-inset-bottom));
                    }
                    @media (max-width: 768px) {
                        .content-wrapper {
                            height: calc(100vh - 64px - env(safe-area-inset-bottom));
                        }
                        .section-container {
                            min-height: calc(100vh - 64px - 2rem - env(safe-area-inset-bottom));
                        }
                    }
                }

                /* Grid Layouts */
                .grid-container {
                    display: grid;
                    gap: 1.5rem;
                    width: 100%;
                }

                .grid-cols-1 {
                    grid-template-columns: 1fr;
                }

                @media (min-width: 640px) {
                    .sm\\:grid-cols-2 {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (min-width: 1024px) {
                    .lg\\:grid-cols-3 {
                        grid-template-columns: repeat(3, 1fr);
                    }
                }

                @media (min-width: 1280px) {
                    .xl\\:grid-cols-4 {
                        grid-template-columns: repeat(4, 1fr);
                    }
                }

                /* Typography */
                .section-title {
                    font-size: 1.875rem;
                    font-weight: 700;
                    background: linear-gradient(to right, white, #a3a3a3);
                    -webkit-background-clip: text;
                    background-clip: text;
                    color: transparent;
                    margin-bottom: 0.5rem;
                    line-height: 1.2;
                    font-family: 'Major Mono Display', monospace;
                }

                .section-subtitle {
                    font-size: 1rem;
                    color: #9ca3af;
                    margin-bottom: 2rem;
                }

                /* Animations */
                .hover-scale {
                    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                }

                .hover-scale:hover {
                    transform: scale(1.02);
                }

                /* Status Indicators */
                .status-dot {
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    display: inline-block;
                    margin-right: 0.5rem;
                }

                .status-dot.success { background-color: #10b981; }
                .status-dot.warning { background-color: #f59e0b; }
                .status-dot.error { background-color: #ef4444; }
                .status-dot.neutral { background-color: #9ca3af; }

                /* Progress Bars */
                .progress-bar {
                    width: 100%;
                    height: 6px;
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 3px;
                    overflow: hidden;
                }

                .progress-bar-fill {
                    height: 100%;
                    border-radius: 3px;
                    transition: width 0.3s ease;
                }

                /* Badges */
                .badge {
                    display: inline-flex;
                    align-items: center;
                    padding: 0.25rem 0.75rem;
                    border-radius: 9999px;
                    font-size: 0.75rem;
                    font-weight: 500;
                    line-height: 1;
                }

                .badge-white {
                    background: rgba(255, 255, 255, 0.1);
                    color: #fff;
                }

                .badge-gray {
                    background: rgba(156, 163, 175, 0.1);
                    color: #9ca3af;
                }

                .badge-success {
                    background: rgba(16, 185, 129, 0.1);
                    color: #10b981;
                }

                .badge-warning {
                    background: rgba(245, 158, 11, 0.1);
                    color: #f59e0b;
                }
            `}</style>
        </div>
    );
};

export default Dashboard; 