import { h } from 'preact';

const BottomNav = ({ currentSection, onSectionChange }) => {
    const navItems = [
        {
            id: 'dashboard',
            label: 'Dashboard',
            icon: (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            )
        },
        {
            id: 'projects',
            label: 'Projects',
            icon: (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            )
        },
        {
            id: 'my-work',
            label: 'My Work',
            icon: (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            )
        },
        {
            id: 'calendar',
            label: 'Calendar',
            icon: (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            )
        },
        {
            id: 'team',
            label: 'Team',
            icon: (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            )
        },
        {
            id: 'communications',
            label: 'Communications',
            icon: (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            )
        }
    ];

    const handleNavClick = (sectionId) => {
        if (onSectionChange) {
            onSectionChange(sectionId);
        }
    };

    return (
        <>
            {/* Bottom Navigation Bar - Mobile Only */}
            <div className="lg:hidden fixed bottom-2 left-2 right-2 z-30 bottom-nav transition-all duration-300 ease-in-out">
                {/* Floating Navigation Container */}
                <div className="bg-gray-900/98 backdrop-blur-xl border-2 border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden">
                    {/* Navigation Items */}
                    <div className="flex items-center justify-around px-2 py-3">
                        {navItems.map((item) => {
                            const isActive = currentSection === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => handleNavClick(item.id)}
                                    className={`bottom-nav-item ${isActive ? 'active' : ''}`}
                                    title={item.label}
                                >
                                    <svg 
                                        className="w-6 h-6" 
                                        xmlns="http://www.w3.org/2000/svg" 
                                        fill="none" 
                                        viewBox="0 0 24 24" 
                                        stroke="currentColor"
                                    >
                                        {item.icon}
                                    </svg>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Bottom Spacing for Mobile */}
            <div className="lg:hidden h-24 transition-all duration-300 ease-in-out"></div>

            <style jsx>{`
                .bottom-nav-item {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 0.875rem;
                    border-radius: 1rem;
                    color: rgb(156 163 175);
                    cursor: pointer;
                    transition: all 0.2s ease-in-out;
                    position: relative;
                    user-select: none;
                    min-width: 3.5rem;
                    min-height: 3.5rem;
                }

                .bottom-nav-item:hover {
                    color: rgb(229 231 235);
                    background: rgb(255 255 255 / 0.04);
                    transform: translateY(-2px);
                }

                .bottom-nav-item.active {
                    color: white;
                    background: rgb(255 255 255 / 0.08);
                }

                .bottom-nav-item.active::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 24px;
                    height: 3px;
                    background: linear-gradient(to right, white, rgb(156 163 175));
                    border-radius: 1.5px 1.5px 0 0;
                    transition: all 0.2s ease-in-out;
                }

                /* Smooth transitions */
                .bottom-nav-item {
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                }
                
                /* Hide scrollbar */
                ::-webkit-scrollbar {
                    display: none;
                }
                
                /* For Firefox */
                * {
                    scrollbar-width: none;
                }
                
                /* For IE and Edge */
                * {
                    -ms-overflow-style: none;
                }
                
                /* Floating shadow effect */
                .floating-shadow {
                    box-shadow: 
                        0 20px 25px -5px rgba(0, 0, 0, 0.4),
                        0 10px 10px -5px rgba(0, 0, 0, 0.2),
                        0 0 0 1px rgba(255, 255, 255, 0.05);
                }
            `}</style>
        </>
    );
};

export default BottomNav; 