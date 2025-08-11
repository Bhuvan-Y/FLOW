import { h } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';
import { db } from '../../../services/firebase.js';
import { collection, getDocs, query, where, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { sendMemberInvitation } from '../../../services/emailjs.js';
import { useToast } from '../../Toast.jsx';

const Team = () => {
    // State management
    const [teamMembers, setTeamMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showInvitePanel, setShowInvitePanel] = useState(false);
    const [inviteError, setInviteError] = useState('');
    const [inviteSuccess, setInviteSuccess] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { show: showToast } = useToast();
    const [openMenuId, setOpenMenuId] = useState(null);

    // Load team members on component mount
    useEffect(() => {
        loadTeamMembers();
    }, []);

    // Cleanup effect to ensure bottom nav is visible when component unmounts
    useEffect(() => {
        return () => {
            // Cleanup: ensure bottom nav is visible when component unmounts
            const bottomNav = document.querySelector('.bottom-nav');
            const bottomSpacing = document.querySelector('.lg\\:hidden.h-24');
            
            if (bottomNav) {
                bottomNav.style.transform = 'translateY(0)';
                bottomNav.style.opacity = '1';
                bottomNav.style.pointerEvents = 'auto';
                bottomNav.style.transition = '';
            }
            
            if (bottomSpacing) {
                bottomSpacing.style.transform = 'translateY(0)';
                bottomSpacing.style.opacity = '1';
                bottomSpacing.style.transition = '';
            }
        };
    }, []);

    // Data fetching functions
    const loadTeamMembers = async () => {
        try {
            setLoading(true);

            // Fetch all users from Firestore
            const usersRef = collection(db, 'users');
            const querySnapshot = await getDocs(usersRef);

            const memberPromises = [];

            querySnapshot.forEach((doc) => {
                const userData = doc.data();
                if (userData.email && userData.role) {
                    // Create a promise to fetch user's project and task data
                    const memberPromise = fetchUserStats(doc.id, userData).then(stats => ({
                        id: doc.id,
                        name: userData.displayName || userData.email.split('@')[0],
                        role: userData.role,
                        avatar: generateAvatar(userData.displayName || userData.email),
                        status: 'online',
                        email: userData.email,
                        createdAt: userData.createdAt || new Date().toISOString(),
                        skills: userData.skills || ['Collaboration', 'Communication'],
                        projects: stats.projectCount,
                        completion: stats.completionRate,
                        totalTasks: stats.totalTasks,
                        completedTasks: stats.completedTasks,
                        inProgressTasks: stats.inProgressTasks,
                        pendingTasks: stats.pendingTasks
                    }));
                    
                    memberPromises.push(memberPromise);
                }
            });

            // Wait for all member stats to be fetched
            const members = await Promise.all(memberPromises);

            // Sort by creation date (newest first)
            members.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            setTeamMembers(members);
            setLoading(false);
        } catch (error) {
            console.error('Error loading team members:', error);
            setLoading(false);
        }
    };

    const fetchUserStats = async (userId, userData) => {
        try {
            // Fetch projects where user is a member
            const projectsRef = collection(db, 'projects');
            const projectsQuery = query(projectsRef, where('members', 'array-contains', userId));
            const projectsSnapshot = await getDocs(projectsQuery);
            const projectCount = projectsSnapshot.size;

            // Calculate completion rate from tasks
            let totalTasks = 0;
            let completedTasks = 0;
            let inProgressTasks = 0;
            let pendingTasks = 0;

            // Fetch all tasks and filter by user assignment (check multiple possible field names)
            const tasksRef = collection(db, 'tasks');
            const tasksSnapshot = await getDocs(tasksRef);

            tasksSnapshot.forEach((taskDoc) => {
                const taskData = taskDoc.data();
                
                // Check if task is assigned to this user using multiple possible field names
                const isAssignedToUser = 
                    taskData.assignedTo === userId ||
                    taskData.assignedTo === userData.email ||
                    taskData.assignee === userId ||
                    taskData.assignee === userData.email ||
                    taskData.assignedToName === userData.email ||
                    taskData.assignedToName === userData.displayName;
                
                if (isAssignedToUser) {
                    totalTasks++;
                    
                    // Check task status using multiple possible values
                    const status = taskData.status?.toLowerCase();
                    if (status === 'done' || status === 'completed' || status === 'finished') {
                        completedTasks++;
                    } else if (status === 'in_progress' || status === 'in-progress' || status === 'progress') {
                        inProgressTasks++;
                    } else {
                        pendingTasks++;
                    }
                }
            });

            // Calculate completion rate
            const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

            return {
                projectCount,
                completionRate,
                totalTasks,
                completedTasks,
                inProgressTasks,
                pendingTasks
            };
        } catch (error) {
            console.error(`Error fetching stats for user ${userId}:`, error);
            return {
                projectCount: 0,
                completionRate: 0,
                totalTasks: 0,
                completedTasks: 0,
                inProgressTasks: 0,
                pendingTasks: 0
            };
        }
    };

    const generateAvatar = (name) => {
        if (!name) return 'U';
        const words = name.split(' ');
        if (words.length >= 2) {
            return (words[0][0] + words[1][0]).toUpperCase();
        }
        return name[0].toUpperCase();
    };

    const calculateTeamStats = () => {
        if (teamMembers.length === 0) {
            return {
                totalMembers: 0,
                avgCompletion: 0,
                totalProjects: 0,
                administrators: 0
            };
        }

        const totalMembers = teamMembers.length;
        const avgCompletion = Math.round(
            teamMembers.reduce((sum, member) => sum + member.completion, 0) / totalMembers
        );
        const totalProjects = teamMembers.reduce((sum, member) => sum + member.projects, 0);
        const administrators = teamMembers.filter(member => member.role === 'admin').length;

        return {
            totalMembers,
            avgCompletion,
            totalProjects,
            administrators
        };
    };

    const handleSearch = (event) => {
        setSearchQuery(event.target.value.toLowerCase());
    };

    const filteredMembers = teamMembers.filter(member =>
        member.name.toLowerCase().includes(searchQuery) ||
        member.role.toLowerCase().includes(searchQuery) ||
        member.email.toLowerCase().includes(searchQuery) ||
        member.skills.some(skill => skill.toLowerCase().includes(searchQuery))
    );

    const refreshTeamStats = async () => {
        try {
            showToast('Refreshing team statistics...', 'info');
            await loadTeamMembers();
            showToast('Team statistics updated successfully!', 'success');
        } catch (error) {
            console.error('Error refreshing team stats:', error);
            showToast('Failed to refresh team statistics', 'error');
        }
    };

    // Function to hide/show bottom navigation
    const toggleBottomNav = (hide) => {
        const bottomNav = document.querySelector('.bottom-nav');
        const bottomSpacing = document.querySelector('.lg\\:hidden.h-24');
        
        if (bottomNav) {
            if (hide) {
                bottomNav.style.transform = 'translateY(100px)';
                bottomNav.style.opacity = '0';
                bottomNav.style.pointerEvents = 'none';
            } else {
                bottomNav.style.transform = 'translateY(0)';
                bottomNav.style.opacity = '1';
                bottomNav.style.pointerEvents = 'auto';
            }
        }
        
        if (bottomSpacing) {
            if (hide) {
                bottomSpacing.style.transform = 'translateY(100px)';
                bottomSpacing.style.opacity = '0';
            } else {
                bottomSpacing.style.transform = 'translateY(0)';
                bottomSpacing.style.opacity = '1';
            }
        }
    };

    const toggleInvitePanel = () => {
        const newState = !showInvitePanel;
        setShowInvitePanel(newState);
        toggleBottomNav(newState);
    };

    const handleInviteMember = async (email) => {
        try {
            setIsSubmitting(true);
            setInviteError('');
            setInviteSuccess(false);

            // Check if email already exists in team members
            const existingMember = teamMembers.find(member => 
                member.email && member.email.toLowerCase() === email.toLowerCase()
            );
            
            if (existingMember) {
                throw new Error(`A team member with email "${email}" already exists.`);
            }

            // Get admin email from userData in localStorage
            const userData = JSON.parse(localStorage.getItem('userData'));
            if (!userData || !userData.email) {
                throw new Error('Admin email not found. Please log in again.');
            }

            // Check if trying to invite yourself
            if (userData.email.toLowerCase() === email.toLowerCase()) {
                throw new Error('You cannot invite yourself to the team.');
            }

            const result = await sendMemberInvitation(email, userData.email);
            if (result.success) {
                setInviteSuccess(true);
                setInviteError('');
                
                // Close panel after 3 seconds
                setTimeout(() => {
                    setInviteSuccess(false);
                    setShowInvitePanel(false);
                }, 3000);
            } else {
                throw new Error(result.error || 'Failed to send invitation');
            }
        } catch (error) {
            console.error('Error inviting member:', error);
            setInviteError(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const removeTeamMember = async (memberId) => {
        // Check if user is admin
        const userData = JSON.parse(localStorage.getItem('userData'));
        if (!userData || userData.role !== 'admin') {
            showToast('Only administrators can remove team members', 'error');
            return;
        }

        if (!confirm('Are you sure you want to remove this team member?')) {
            return;
        }

        try {
            // Remove from Firestore
            await deleteDoc(doc(db, 'users', memberId));
            
            // Update local state
            setTeamMembers(prev => prev.filter(member => member.id !== memberId));
            
            // Show success message
            showToast('Team member removed successfully', 'success');
            
            // Trigger data change event for usage updates
            window.dispatchEvent(new CustomEvent('dataChanged'));
        } catch (error) {
            console.error('Error removing team member:', error);
            if (error.code === 'permission-denied') {
                showToast('Permission denied. Only administrators can remove team members.', 'error');
            } else {
                showToast('Failed to remove team member', 'error');
            }
        }
    };

    const toggleMemberMenu = (memberId) => {
        setOpenMenuId(openMenuId === memberId ? null : memberId);
    };

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (openMenuId && !event.target.closest(`[data-menu="${openMenuId}"]`)) {
                setOpenMenuId(null);
            }
        };

        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [openMenuId]);

    // Calculate stats
    const stats = calculateTeamStats();

    return (
        <div class="px-4 space-y-6 pb-20 lg:pb-6">
            {/* Header Section */}
            <div class="bg-white/[0.02] rounded-xl border border-white/[0.05] p-4 lg:p-6">
                {/* Main Header */}
                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6 mb-4 lg:mb-0">
                    {/* Left Section */}
                    <div class="flex items-start lg:items-center gap-4">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                                <svg class="w-5 h-5 lg:w-6 lg:h-6 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <div class="flex flex-col">
                                <div class="flex items-center gap-3">
                                    <h1 class="text-xl lg:text-2xl font-bold text-white">Team Members</h1>
                                    <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                                        {teamMembers.length} {teamMembers.length === 1 ? 'Member' : 'Members'}
                                    </span>
                                </div>
                                <p class="text-gray-400 mt-1 text-sm">Manage your team members and their roles</p>
                            </div>
                        </div>
                    </div>

                    {/* Right Section */}
                    <div class="flex items-center gap-3">
                        {/* Search - Mobile Only */}
                        <div class="lg:hidden relative flex-1 max-w-xs">
                            <input 
                                type="text" 
                                placeholder="Search members..." 
                                value={searchQuery}
                                onInput={handleSearch}
                                class="w-full h-10 px-4 pl-10 rounded-xl bg-white/[0.05] border border-white/[0.08] focus:border-indigo-500 text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
                            />
                            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>

                        {/* Action Buttons */}
                        <div class="flex items-center gap-2">
                            {/* Refresh Button */}
                            <button 
                                onClick={refreshTeamStats}
                                class="h-10 w-10 lg:w-auto lg:px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] transition-all duration-200 flex items-center justify-center gap-2 group"
                                title="Refresh team statistics"
                            >
                                <svg class="w-4 h-4 text-gray-400 group-hover:text-white transition-colors" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                <span class="hidden lg:inline text-sm font-medium text-gray-400 group-hover:text-white transition-colors">Refresh</span>
                            </button>

                            {/* Invite Member Button */}
                            <button 
                                onClick={toggleInvitePanel}
                                class="h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 transition-all duration-200 text-white text-sm font-medium flex items-center gap-2 shadow-lg hover:shadow-indigo-500/25"
                            >
                                <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                </svg>
                                <span class="hidden sm:inline">Invite Member</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Team Count - Only show on mobile */}
                <div class="lg:hidden flex items-center justify-between pt-3 border-t border-white/[0.05]">
                    <div class="flex items-center gap-2">
                        <div class="w-2 h-2 rounded-full bg-indigo-500"></div>
                        <span class="text-sm text-gray-400">Team members</span>
                    </div>
                    <span class="text-sm font-semibold text-white">{teamMembers.length} total</span>
                </div>
            </div>

            {/* Team Stats */}
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div class="p-4 rounded-xl bg-white/[0.05] border border-white/[0.05] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl font-semibold text-white group-hover:text-indigo-400 transition-colors">{stats.totalMembers}</div>
                            <div class="text-xs text-gray-400">Total Members</div>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-xl bg-white/[0.05] border border-white/[0.05] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl font-semibold text-white group-hover:text-emerald-400 transition-colors">{stats.avgCompletion}%</div>
                            <div class="text-xs text-gray-400">Avg Completion</div>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-xl bg-white/[0.05] border border-white/[0.05] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl font-semibold text-white group-hover:text-purple-400 transition-colors">{stats.totalProjects}</div>
                            <div class="text-xs text-gray-400">Total Projects</div>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-xl bg-white/[0.05] border border-white/[0.05] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl font-semibold text-white group-hover:text-blue-400 transition-colors">{stats.administrators}</div>
                            <div class="text-xs text-gray-400">Administrators</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Team Grid */}
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {loading ? (
                    <div class="col-span-full flex items-center justify-center py-12">
                        <div class="text-center">
                            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto mb-4"></div>
                            <p class="text-gray-400">Loading team members...</p>
                        </div>
                    </div>
                ) : filteredMembers.length === 0 && searchQuery ? (
                    <div class="col-span-full flex items-center justify-center py-12">
                        <div class="text-center">
                            <div class="w-16 h-16 rounded-full bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
                                <svg class="w-8 h-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <h3 class="text-lg font-medium text-white mb-2">No results found</h3>
                            <p class="text-gray-400">Try adjusting your search terms</p>
                        </div>
                    </div>
                ) : filteredMembers.length === 0 ? (
                    <div class="col-span-full flex items-center justify-center py-12">
                        <div class="text-center">
                            <div class="w-16 h-16 rounded-full bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
                                <svg class="w-8 h-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <h3 class="text-lg font-medium text-white mb-2">No team members yet</h3>
                            <p class="text-gray-400 mb-4">Start building your team by inviting members</p>
                            <button 
                                onClick={toggleInvitePanel}
                                class="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors">
                                Invite First Member
                            </button>
                        </div>
                    </div>
                ) : (
                    filteredMembers.map(member => (
                        <div key={member.id} class="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/[0.08] to-white/[0.03] border border-white/[0.08] hover:border-white/[0.12] transition-all duration-500 hover:shadow-2xl hover:shadow-indigo-500/10">
                            {/* Background Pattern */}
                            <div class="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                            
                            {/* Content */}
                            <div class="relative p-6">
                                {/* Header Section */}
                                <div class="flex items-start justify-between mb-6">
                                    <div class="flex items-center gap-4">
                                        <div class="relative">
                                            <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-purple-500/30 border-2 border-white/[0.12] flex items-center justify-center shadow-lg group-hover:shadow-indigo-500/20 transition-all duration-300">
                                                <span class="text-lg font-bold text-white">{member.avatar}</span>
                                            </div>
                                            <div class="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-gray-900 shadow-lg">
                                                <div class="w-full h-full bg-emerald-400 rounded-full animate-pulse"></div>
                                            </div>
                                        </div>
                                        <div class="flex-1 min-w-0">
                                            <h3 class="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors duration-300 truncate">{member.name}</h3>
                                            <p class="text-sm text-gray-300 font-medium">{member.role}</p>
                                            <p class="text-xs text-gray-400 mt-1 truncate">{member.email}</p>
                                        </div>
                                    </div>
                                    
                                    {/* Action Menu */}
                                    <div class="relative" data-menu={member.id}>
                                        <button 
                                            onClick={() => toggleMemberMenu(member.id)}
                                            class="w-8 h-8 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] transition-all duration-200 flex items-center justify-center text-gray-400 hover:text-white group-hover:shadow-lg"
                                            title="More options"
                                        >
                                            <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                            </svg>
                                        </button>
                                        
                                        {/* Dropdown Menu */}
                                        {openMenuId === member.id && (
                                            <div class="absolute right-0 top-full mt-2 w-48 bg-gray-900/95 backdrop-blur-xl border border-white/[0.12] rounded-xl shadow-2xl z-50 overflow-hidden">
                                                <div class="p-2">
                                                    <button 
                                                        onClick={() => removeTeamMember(member.id)}
                                                        class="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all duration-200"
                                                    >
                                                        <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                        Remove Member
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Performance Stats */}
                                <div class="grid grid-cols-3 gap-4 mb-6">
                                    <div class="text-center p-3 rounded-xl bg-white/[0.05] border border-white/[0.08] group-hover:bg-white/[0.08] transition-all duration-300">
                                        <div class="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors">{member.projects}</div>
                                        <div class="text-xs text-gray-400 font-medium">Projects</div>
                                    </div>
                                    <div class="text-center p-3 rounded-xl bg-white/[0.05] border border-white/[0.08] group-hover:bg-white/[0.08] transition-all duration-300">
                                        <div class="text-xl font-bold text-white group-hover:text-blue-300 transition-colors">{member.totalTasks}</div>
                                        <div class="text-xs text-gray-400 font-medium">Tasks</div>
                                    </div>
                                    <div class="text-center p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 border border-emerald-500/30 group-hover:from-emerald-500/30 group-hover:to-emerald-600/30 transition-all duration-300">
                                        <div class="text-xl font-bold text-emerald-400 group-hover:text-emerald-300 transition-colors">{member.completion}%</div>
                                        <div class="text-xs text-emerald-300/70 font-medium">Done</div>
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div class="mb-6">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-xs font-medium text-gray-400">Task Progress</span>
                                        <span class="text-xs font-bold text-white">{member.completedTasks}/{member.totalTasks}</span>
                                    </div>
                                    <div class="w-full h-2 bg-white/[0.05] rounded-full overflow-hidden">
                                        <div 
                                            class="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500 ease-out"
                                            style={`width: ${member.totalTasks > 0 ? (member.completedTasks / member.totalTasks) * 100 : 0}%`}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Invite Member Offcanvas */}
            {showInvitePanel && (
                <div class="fixed inset-0 z-50 overflow-hidden">
                    {/* Backdrop */}
                    <div 
                        class="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity"
                        onClick={() => setShowInvitePanel(false)}
                    ></div>
                    
                    {/* Offcanvas */}
                    <div class="absolute right-0 top-10 h-[calc(100vh-4rem)] w-full max-w-md bg-gray-900/95 backdrop-blur-xl border-l border-white/[0.08] shadow-2xl transform transition-transform duration-300 ease-out z-50">
                        <div class="h-full flex flex-col">
                            {/* Header */}
                            <div class="flex items-center justify-between p-6 border-b border-white/[0.08] flex-shrink-0 bg-gradient-to-r from-gray-900/50 to-gray-800/30">
                                <div class="flex items-center gap-4">
                                    <div class="p-3 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/[0.08] shadow-lg">
                                        <svg class="w-6 h-6 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 class="text-xl font-semibold text-white">Invite Team Member</h2>
                                        <p class="text-sm text-gray-400 mt-1">Send invitation to join your team</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowInvitePanel(false)}
                                    class="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors flex items-center justify-center text-gray-400 hover:text-white"
                                >
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            {/* Form */}
                            <div class="flex-1 p-6 overflow-y-auto bg-gradient-to-b from-gray-900/50 to-gray-800/30">
                                {/* Info Section */}
                                <div class="p-4 rounded-xl bg-gradient-to-r from-blue-500/5 to-indigo-500/5 border border-blue-500/10 mb-6">
                                    <div class="flex items-start gap-3">
                                        <div class="p-2 rounded-lg bg-blue-500/10">
                                            <svg class="w-4 h-4 text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h4 class="text-sm font-medium text-white">What happens next?</h4>
                                            <p class="text-xs text-gray-400 mt-1">The person will receive an email invitation to join your team. They can accept and set up their account.</p>
                                        </div>
                                    </div>
                                </div>

                                <form onSubmit={(e) => {
                                    e.preventDefault();
                                    const emailInput = e.target.querySelector('input[type="email"]');
                                    if (emailInput) {
                                        handleInviteMember(emailInput.value);
                                    }
                                }} class="space-y-6">
                                    {/* Email Input */}
                                    <div class="space-y-2">
                                        <label class="block text-sm font-medium text-white">Email Address *</label>
                                        <div class="relative group">
                                            <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                <svg class="h-5 w-5 text-gray-400 group-focus-within:text-indigo-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                                                </svg>
                                            </div>
                                            <input 
                                                type="email" 
                                                required
                                                placeholder="colleague@company.com"
                                                class="block w-full pl-12 pr-4 py-4 border border-gray-700/50 rounded-xl bg-gray-800/30 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all duration-200 backdrop-blur-sm hover:border-gray-600/50 hover:bg-gray-800/40 group-hover:border-gray-600/50"
                                            />
                                        </div>
                                        <p class="text-xs text-gray-500">We'll send a secure invitation link to this email address.</p>
                                    </div>

                                    {/* Error/Success Messages */}
                                    {inviteError && (
                                        <div class="p-4 rounded-xl bg-red-500/10 border border-red-500/20">
                                            <div class="flex items-center gap-3">
                                                <div class="p-1.5 rounded-lg bg-red-500/20">
                                                    <svg class="w-4 h-4 text-red-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p class="text-sm font-medium text-red-400">Error</p>
                                                    <p class="text-xs text-red-300 mt-0.5">{inviteError}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {inviteSuccess && (
                                        <div class="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                                            <div class="flex items-center gap-3">
                                                <div class="p-1.5 rounded-lg bg-emerald-500/20">
                                                    <svg class="w-4 h-4 text-emerald-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p class="text-sm font-medium text-emerald-400">Success!</p>
                                                    <p class="text-xs text-emerald-300 mt-0.5">Invitation sent successfully!</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Security Info */}
                                    <div class="p-4 rounded-xl bg-gray-800/30 border border-white/[0.05]">
                                        <div class="flex items-start gap-3">
                                            <div class="p-2 rounded-lg bg-gray-700/50">
                                                <svg class="w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <h4 class="text-sm font-medium text-white">Security & Privacy</h4>
                                                <p class="text-xs text-gray-400 mt-1">Invitations are secure and expire after 7 days. We never share email addresses with third parties.</p>
                                            </div>
                                        </div>
                                    </div>
                                </form>
                            </div>

                            {/* Footer */}
                            <div class="p-6 border-t border-white/[0.08] flex-shrink-0 bg-gradient-to-r from-gray-900/50 to-gray-800/30">
                                <div class="flex gap-3">
                                    <button
                                        onClick={() => setShowInvitePanel(false)}
                                        class="flex-1 px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] text-white transition-colors font-medium backdrop-blur-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.preventDefault();
                                            const emailInput = document.querySelector('input[type="email"]');
                                            if (emailInput) {
                                                handleInviteMember(emailInput.value);
                                            }
                                        }}
                                        disabled={isSubmitting}
                                        class="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white transition-all font-medium shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                    >
                                        {isSubmitting ? (
                                            <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        ) : (
                                            <>
                                                <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                </svg>
                                                <span>Send</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Team; 