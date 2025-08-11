import { h } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { db } from '../../services/firebase.js';
import { collection, getDocs } from 'firebase/firestore';

const SideNav = ({ currentSection, onSectionChange }) => {
    const [isOpen, setIsOpen] = useState(window.innerWidth >= 1024);
    const [userCount, setUserCount] = useState(null);
    const [projectCount, setProjectCount] = useState(null);
    const [loadingUsage, setLoadingUsage] = useState(true);
    const [collectionData, setCollectionData] = useState(null);
    const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
    const [lastUsageFetch, setLastUsageFetch] = useState(null);
    
    const usageRefreshIntervalRef = useRef(null);
    const isDestroyedRef = useRef(false);

    // Static instance tracking
    useEffect(() => {
        if (SideNav.instance) {
            console.log('Destroying existing SideNav instance');
            SideNav.instance.destroy();
        }
        SideNav.instance = { destroy: () => { isDestroyedRef.current = true; } };
        
        return () => {
            if (SideNav.instance) {
                SideNav.instance.destroy();
                SideNav.instance = null;
            }
        };
    }, []);

    useEffect(() => {
        fetchFirestoreUsage();
        setupPeriodicRefresh();
        
        const handleResize = () => {
            if (!isDestroyedRef.current && window.innerWidth >= 1024) {
                setIsOpen(true);
            }
        };

        const handleDataChanged = () => {
            if (!isDestroyedRef.current) {
                refreshUsageData();
            }
        };

        const handleMobileMenuToggle = (event) => {
            if (!isDestroyedRef.current) {
                setIsOpen(event.detail);
            }
        };

        window.addEventListener('resize', handleResize);
        document.addEventListener('dataChanged', handleDataChanged);
        document.addEventListener('toggleMobileMenu', handleMobileMenuToggle);

        return () => {
            window.removeEventListener('resize', handleResize);
            document.removeEventListener('dataChanged', handleDataChanged);
            document.removeEventListener('toggleMobileMenu', handleMobileMenuToggle);
            
            if (usageRefreshIntervalRef.current) {
                clearInterval(usageRefreshIntervalRef.current);
                usageRefreshIntervalRef.current = null;
            }
        };
    }, []);

    const setupPeriodicRefresh = () => {
        if (isDestroyedRef.current) return;
        
        if (usageRefreshIntervalRef.current) {
            clearInterval(usageRefreshIntervalRef.current);
            usageRefreshIntervalRef.current = null;
        }
        
        usageRefreshIntervalRef.current = setInterval(() => {
            if (!isDestroyedRef.current) {
                refreshUsageData();
            }
        }, 30 * 60 * 1000); // 30 minutes
        
        console.log('SideNav periodic refresh set up');
    };

    const refreshUsageData = async () => {
        if (isDestroyedRef.current) return;
        
        if (isOpen && (!lastUsageFetch || Date.now() - lastUsageFetch > 5 * 60 * 1000)) {
            await fetchFirestoreUsage();
        }
    };

    const fetchFirestoreUsage = async () => {
        if (isDestroyedRef.current) return;
        
        setLoadingUsage(true);
        try {
            const collections = ['users', 'projects', 'tasks'];
            const collectionDataObj = {};
            
            for (const collectionName of collections) {
                try {
                    const collectionRef = collection(db, collectionName);
                    const snapshot = await getDocs(collectionRef);
                    collectionDataObj[collectionName] = {
                        count: snapshot.size,
                        documents: snapshot.docs.map(doc => ({
                            id: doc.id,
                            ...(doc.data().email && { email: doc.data().email }),
                            ...(doc.data().title && { title: doc.data().title }),
                            ...(doc.data().name && { name: doc.data().name })
                        }))
                    };
                } catch (error) {
                    console.warn(`Failed to fetch ${collectionName}:`, error);
                    collectionDataObj[collectionName] = { count: 0, documents: [] };
                }
            }
            
            setUserCount(collectionDataObj.users.count);
            setProjectCount(collectionDataObj.projects.count);
            setCollectionData(collectionDataObj);
            
        } catch (e) {
            console.error('Error fetching Firestore usage:', e);
            setUserCount(0);
            setProjectCount(0);
            setCollectionData({});
        }
        
        if (!isDestroyedRef.current) {
            setLoadingUsage(false);
            setLastUsageFetch(Date.now());
        }
    };

    const getEstimatedFirestoreUsage = () => {
        if (!collectionData) {
            return { percent: 0, totalBytes: 0, quota: 1073741824 };
        }

        let totalBytes = 0;
        
        Object.entries(collectionData).forEach(([collectionName, data]) => {
            data.documents.forEach(doc => {
                const docString = JSON.stringify(doc);
                const docSize = new Blob([docString]).size;
                totalBytes += docSize;
                totalBytes += Math.round(docSize * 0.2);
            });
        });

        totalBytes += Math.round(totalBytes * 0.1);
        
        const quota = 1073741824; // 1 GiB in bytes
        const percent = Math.min(100, Math.round((totalBytes / quota) * 100));
        
        return {
            percent,
            totalBytes,
            quota,
            breakdown: getUsageBreakdown()
        };
    };

    const getUsageBreakdown = () => {
        if (!collectionData) return {};
        
        const breakdown = {};
        Object.entries(collectionData).forEach(([collectionName, data]) => {
            let collectionBytes = 0;
            data.documents.forEach(doc => {
                const docString = JSON.stringify(doc);
                const docSize = new Blob([docString]).size;
                collectionBytes += docSize + Math.round(docSize * 0.2);
            });
            breakdown[collectionName] = {
                count: data.count,
                bytes: collectionBytes,
                percentage: 0
            };
        });
        
        const totalBytes = Object.values(breakdown).reduce((sum, item) => sum + item.bytes, 0);
        
        Object.values(breakdown).forEach(item => {
            item.percentage = totalBytes > 0 ? Math.round((item.bytes / totalBytes) * 100) : 0;
        });
        
        return breakdown;
    };

    const formatBytes = (bytes) => {
        if (bytes < 1024) return `${bytes} bytes`;
        const kb = bytes / 1024;
        if (kb < 1024) return `${kb.toFixed(2)} KB`;
        const mb = kb / 1024;
        if (mb < 1024) return `${mb.toFixed(2)} MB`;
        const gb = mb / 1024;
        return `${gb.toFixed(2)} GB`;
    };

    const getUserData = () => {
        const userData = JSON.parse(localStorage.getItem('userData') || '{}');
        return {
            displayName: userData.displayName || 'User',
            role: userData.role || 'user',
            email: userData.email || ''
        };
    };

    const toggleNav = () => {
        if (isDestroyedRef.current) return;
        setIsOpen(!isOpen);
    };

    const handleSectionClick = (section) => {
        if (onSectionChange) {
            onSectionChange(section);
        }
        if (window.innerWidth < 1024) {
            setIsOpen(false);
        }
    };

    const toggleSettingsMenu = () => {
        setSettingsMenuOpen(!settingsMenuOpen);
    };

    const handleSettingsAction = (action) => {
        setSettingsMenuOpen(false);
        if (action === 'fullscreen') {
            requestFullscreen()
                .then(() => showToast('Entered fullscreen mode', 'success'))
                .catch(() => showToast('Could not enter fullscreen (browser may block this action)', 'error'));
            return;
        }

        switch (action) {
            case 'profile':
            case 'edit-profile':
                onSectionChange('userprofile');
                showToast(action === 'profile' ? 'Viewing profile' : 'Editing profile', 'info');
                break;
            case 'notifications':
                showToast('Notifications settings clicked', 'info');
                break;
            case 'appearance':
                showToast('Appearance settings clicked', 'info');
                break;
            case 'language':
                showToast('Language settings clicked', 'info');
                break;
            case 'help':
                showToast('Help & Support clicked', 'info');
                break;
            case 'about':
                showAboutModal();
                break;
            case 'logout':
                handleLogout();
                break;
            default:
                console.log('Unknown settings action:', action);
        }
    };

    const showToast = (message, type = 'info') => {
        const event = new CustomEvent('showToast', {
            detail: { message, type }
        });
        document.dispatchEvent(event);
    };

    const showAboutModal = () => {
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="bg-gray-900/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6 max-w-md w-full">
                <div class="text-center">
                    <div class="text-3xl font-bold text-white mb-2">Fl😎w</div>
                    <div class="text-sm text-gray-400 mb-4">Task & Project Management Platform</div>
                    <div class="text-xs text-gray-500 mb-6">
                        Version 1.0.0<br>
                        Built with modern web technologies
                    </div>
                    <button class="close-about-modal px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                        Close
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const closeBtn = modal.querySelector('.close-about-modal');
        closeBtn.addEventListener('click', () => {
            document.body.removeChild(modal);
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });
    };

    const handleLogout = () => {
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="bg-gray-900/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6 max-w-md w-full">
                <div class="text-center">
                    <div class="text-xl font-semibold text-white mb-2">Sign Out</div>
                    <div class="text-sm text-gray-400 mb-6">
                        Are you sure you want to sign out? You'll need to log in again to access your account.
                    </div>
                    <div class="flex gap-3 justify-center">
                        <button class="cancel-logout px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors">
                            Cancel
                        </button>
                        <button class="confirm-logout px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors">
                            Sign Out
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const cancelBtn = modal.querySelector('.cancel-logout');
        const confirmBtn = modal.querySelector('.confirm-logout');

        cancelBtn.addEventListener('click', () => {
            document.body.removeChild(modal);
        });

        confirmBtn.addEventListener('click', () => {
            localStorage.removeItem('userData');
            localStorage.removeItem('authToken');
            window.location.href = '/';
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });
    };

    const userData = getUserData();
    let usageBar = '';
    
    if (!loadingUsage && userCount !== null && projectCount !== null) {
        const usage = getEstimatedFirestoreUsage();
        const breakdown = usage.breakdown || {};
        
        usageBar = `
            <div class="mt-2 mb-2 px-2">
                <div class="flex items-center justify-between mb-1">
                    <span class="text-xs text-gray-400">Firestore Usage</span>
                    <span class="text-xs text-gray-400">${formatBytes(usage.totalBytes)} of 1 GiB (${usage.percent}%)</span>
                </div>
                <div class="w-full h-2 bg-white/[0.08] rounded-full overflow-hidden">
                    <div class="h-full bg-gradient-to-r from-emerald-400 to-indigo-500" style="width: ${usage.percent}%; transition: width 0.3s;"></div>
                </div>
                <div class="text-[11px] text-gray-500 mt-1 flex items-center justify-between">
                    <span>Actual data size</span>
                    <a href='https://console.firebase.google.com/project/_/firestore/usage' target='_blank' class='underline text-indigo-400 hover:text-indigo-300'>Details</a>
                </div>
            </div>
        `;
    }

    // Utility: Request fullscreen
    function requestFullscreen() {
        const el = document.documentElement;
        if (el.requestFullscreen) return el.requestFullscreen();
        if (el.mozRequestFullScreen) return el.mozRequestFullScreen();
        if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen();
        if (el.msRequestFullscreen) return el.msRequestFullscreen();
    }

    return (
        <>
            {/* Backdrop overlay for mobile */}
            <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'} transition-all duration-300 ease-in-out`} onClick={toggleNav}></div>
            
            {/* Mobile Close Button - Outside Nav */}
            <button className={`fixed top-3 right-4 z-[51] lg:hidden ${isOpen ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'} transition-all duration-300 ease-in-out w-10 h-10 flex items-center justify-center rounded-xl bg-gray-900/90 text-gray-400 hover:text-white border border-white/[0.08] backdrop-blur-xl`} onClick={toggleNav}>
                <svg className="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>

            {/* Side Navigation */}
            <nav className={`fixed top-0 left-0 bottom-0 w-[280px] h-[100dvh] bg-gray-900/98 backdrop-blur-xl border-r border-white/[0.08] transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-all duration-300 ease-in-out z-50 flex flex-col overflow-hidden`}>
                {/* Profile Section */}
                <div className="px-4 py-2 border-b border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-transparent">
                    <div className="flex flex-col gap-4">
                        {/* User Profile Card */}
                        <div className="relative">
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] transition-all duration-200 cursor-pointer group ring-1 ring-white/[0.06] hover:ring-white/[0.1]">
                                {/* Avatar */}
                                <div className="relative">
                                    <div className="flex-shrink-0 w-11 h-11 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/[0.08] flex items-center justify-center text-base font-semibold text-white shadow-lg">
                                        {userData.displayName.charAt(0)}{userData.displayName.charAt(1) || ''}
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-gray-900 shadow-sm"></div>
                                </div>
                                
                                {/* User Info */}
                                <div className="min-w-0 flex-1">
                                    <div className="text-sm font-medium text-white truncate group-hover:text-indigo-400 transition-colors user-name">
                                        {userData.displayName}
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <div className="text-xs text-gray-400 truncate user-role capitalize">
                                            {userData.role}
                                        </div>
                                        <div className="w-1 h-1 rounded-full bg-gray-700"></div>
                                        <div className="text-xs text-emerald-400/90">Online</div>
                                    </div>
                                </div>

                                {/* Settings Button */}
                                <div className="flex items-center">
                                    <button className="settings-btn w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] transition-colors flex items-center justify-center text-gray-400 hover:text-white" onClick={toggleSettingsMenu}>
                                        <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {/* Settings Dropdown Menu - Professional Design */}
                            <div className={`settings-dropdown absolute top-full left-0 right-0 mt-3 bg-black/90 backdrop-blur-2xl border border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden z-50 ${settingsMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'} transition-all duration-300`}>
                                {/* Header */}
                                <div className="px-4 py-3 border-b border-white/[0.08] bg-gradient-to-r from-white/[0.09] to-transparent">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/[0.08] flex items-center justify-center">
                                            <svg className="w-4 h-4 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <div className="text-sm font-semibold text-white">Settings</div>
                                            <div className="text-xs text-gray-400">Manage your preferences</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="py-3">
                                    {/* Account Section */}
                                    <div className="px-3 py-2">
                                        <div className="space-y-1">
                                            <button className="settings-nav-item w-full flex items-center gap-3.5 px-3 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 rounded-lg cursor-pointer" onClick={() => handleSettingsAction('profile')}>
                                                <div className="w-[18px] h-[18px] flex items-center justify-center">
                                                    <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                    </svg>
                                                </div>
                                                <span className="text-sm font-medium">View Profile</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* System Section */}
                                    <div className="px-3 py-2 border-t border-white/[0.05]">
                                        <div className="space-y-1">
                                            <button className="settings-nav-item w-full flex items-center gap-3.5 px-3 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 rounded-lg cursor-pointer" onClick={() => handleSettingsAction('fullscreen')}>
                                                <div className="w-[18px] h-[18px] flex items-center justify-center">
                                                    <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" />
                                                    </svg>
                                                </div>
                                                <span className="text-sm font-medium">Fullscreen</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Logout Section */}
                                    <div className="px-3 py-2 border-t border-white/[0.05]">
                                        <button className="settings-nav-item w-full flex items-center gap-3.5 px-3 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200 rounded-lg cursor-pointer" onClick={() => handleSettingsAction('logout')}>
                                            <div className="w-[18px] h-[18px] flex items-center justify-center">
                                                <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                                </svg>
                                            </div>
                                            <span className="text-sm font-medium">Sign Out</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div dangerouslySetInnerHTML={{ __html: usageBar }} />
                    </div>
                </div>

                {/* Navigation Sections */}
                <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
                    {/* Main Section */}
                    <div className="space-y-3">
                        <div className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Main</div>
                        <div className={`nav-item ${currentSection === 'dashboard' ? 'active' : ''}`} onClick={() => handleSectionClick('dashboard')}>
                            <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                            <span className="text-sm font-medium">Dashboard</span>
                        </div>
                    </div>

                    {/* Work Section */}
                    <div className="space-y-3">
                        <div className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Work</div>
                        <div className="space-y-1">
                            <div className={`nav-item ${currentSection === 'projects' ? 'active' : ''}`} onClick={() => handleSectionClick('projects')}>
                                <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                </svg>
                                <span className="text-sm font-medium">Projects</span>
                            </div>

                            <div className={`nav-item ${currentSection === 'my-work' ? 'active' : ''}`} onClick={() => handleSectionClick('my-work')}>
                                <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                <span className="text-sm font-medium">My Work</span>
                            </div>

                            <div className={`nav-item ${currentSection === 'calendar' ? 'active' : ''}`} onClick={() => handleSectionClick('calendar')}>
                                <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span className="text-sm font-medium">Calendar</span>
                            </div>
                        </div>
                    </div>

                    {/* Collaboration Section */}
                    <div className="space-y-3">
                        <div className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Collaboration</div>
                        <div className="space-y-1">
                            <div className={`nav-item ${currentSection === 'team' ? 'active' : ''}`} onClick={() => handleSectionClick('team')}>
                                <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                <span className="text-sm font-medium">Team</span>
                            </div>

                            <div className={`nav-item ${currentSection === 'communications' ? 'active' : ''}`} onClick={() => handleSectionClick('communications')}>
                                <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                <span className="text-sm font-medium">Communications</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Logo Section */}
                <div className="p-4 border-t border-white/[0.08]">
                    <div className="relative group cursor-pointer">
                        {/* Logo Container */}
                        <div className="flex items-center justify-center p-2 rounded-xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/[0.05] hover:border-white/[0.08] transition-all duration-300">
                            {/* Logo Text */}
                            <div className="relative">
                                <span className="text-2xl font-bold font-mono-display bg-gradient-to-r from-white via-indigo-300 to-purple-300 bg-clip-text transform transition-all duration-300 group-hover:scale-105">
                                    Fl😎w
                                </span>
                                {/* Glow Effect */}
                                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-full blur opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                            </div>
                        </div>
                        
                        {/* Version Tag */}
                        <div className="absolute -top-2 -right-2">
                            <span className="px-2 py-1 text-[10px] font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                v1.0
                            </span>
                        </div>
                    </div>
                </div>

                <style jsx>{`
                    .nav-item {
                        display: flex;
                        align-items: center;
                        gap: 0.875rem;
                        padding: 0.625rem 0.875rem;
                        border-radius: 0.5rem;
                        color: rgb(156 163 175);
                        cursor: pointer;
                        transition: all 0.2s ease-in-out;
                        position: relative;
                        user-select: none;
                    }

                    .nav-item:hover {
                        color: rgb(229 231 235);
                        background: rgb(255 255 255 / 0.04);
                        transform: translateX(4px);
                    }

                    .nav-item.active {
                        color: white;
                        background: rgb(255 255 255 / 0.08);
                    }

                    .nav-item.active::before {
                        content: '';
                        position: absolute;
                        left: 0;
                        top: 50%;
                        transform: translateY(-50%);
                        width: 2px;
                        height: 16px;
                        background: linear-gradient(to bottom, white, rgb(156 163 175));
                        border-radius: 0 1px 1px 0;
                        transition: all 0.2s ease-in-out;
                    }

                    ::-webkit-scrollbar {
                        width: 2px;
                    }

                    ::-webkit-scrollbar-track {
                        background: transparent;
                    }

                    ::-webkit-scrollbar-thumb {
                        background: rgb(255 255 255 / 0.1);
                        border-radius: 1px;
                    }

                    ::-webkit-scrollbar-thumb:hover {
                        background: rgb(255 255 255 / 0.15);
                    }

                    .settings-nav-item {
                        display: flex;
                        align-items: center;
                        gap: 0.875rem;
                        padding: 0.625rem 0.875rem;
                        border-radius: 0.5rem;
                        color: rgb(156 163 175);
                        cursor: pointer;
                        transition: all 0.2s ease-in-out;
                        position: relative;
                        user-select: none;
                    }

                    .settings-nav-item:hover {
                        color: rgb(229 231 235);
                        background: rgb(255 255 255 / 0.04);
                        transform: translateX(4px);
                    }

                    @media (max-width: 1023px) {
                        .nav-item {
                            padding: 0.75rem 1rem;
                        }
                        .settings-nav-item {
                            padding: 0.75rem 1rem;
                        }
                    }
                `}</style>
            </nav>
        </>
    );
};

// Static instance tracking
SideNav.instance = null;

export default SideNav; 