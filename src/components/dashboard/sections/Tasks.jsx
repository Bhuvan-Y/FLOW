import { h } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { auth, db } from '../../../services/firebase.js';
import { collection, getDocs, query, where, getDoc, doc, updateDoc, deleteDoc, addDoc, onSnapshot } from 'firebase/firestore';
import { Toast } from '../../Toast.jsx';

const Tasks = ({ section = 'tasks' }) => {
    const [tasks, setTasks] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState('list'); // 'list' or 'kanban'
    const [draggedTaskId, setDraggedTaskId] = useState(null);
    const [toast] = useState(() => new Toast());
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);
    const [sortBy, setSortBy] = useState('dueDate');
    const [sortMenuOpen, setSortMenuOpen] = useState(false);
    const [showExtendedKanban, setShowExtendedKanban] = useState(false);
    const [expandedDescriptions, setExpandedDescriptions] = useState(new Set());
    const [showProjectDetails, setShowProjectDetails] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);

    // Refs to store current data for real-time updates
    const tasksRef = useRef([]);
    const currentUserRef = useRef(null);

    const sortOptions = [
        { value: 'dueDate', label: 'Due Date' },
        { value: 'priority', label: 'Priority' },
        { value: 'status', label: 'Status' },
        { value: 'projectName', label: 'Project Name' },
    ];

    const getPriorityValue = (priority) => {
        if (priority === 'high') return 3;
        if (priority === 'medium') return 2;
        if (priority === 'low') return 1;
        return 0;
    };

    const getStatusValue = (status) => {
        if (status === 'todo') return 1;
        if (status === 'in_progress') return 2;
        if (status === 'done') return 3;
        return 0;
    };

    // Initialize component
    useEffect(() => {
        let tasksUnsubscribe = null;
        
        // Get current user
        const user = auth.currentUser;
        setCurrentUser(user);
        currentUserRef.current = user;
        
        // Listen for auth state changes
        const unsubscribe = auth.onAuthStateChanged((user) => {
            setCurrentUser(user);
            currentUserRef.current = user;
            if (user) {
                // Set up real-time listener for user tasks
                tasksUnsubscribe = setupTasksListener(user);
            } else {
                setTasks([]);
                tasksRef.current = [];
                setLoading(false);
            }
        });

        // Initial load if user is already logged in
        if (user) {
            tasksUnsubscribe = setupTasksListener(user);
        }

        return () => {
            unsubscribe();
            if (tasksUnsubscribe) {
                tasksUnsubscribe();
            }
        };
    }, []);

    const setupTasksListener = (user) => {
        if (!user) return null;

        console.log('Setting up real-time tasks listener for user:', user.uid, user.email);
        setLoading(true);

        // Real-time listener for user tasks
        const tasksCollectionRef = collection(db, 'tasks');
        const unsubscribe = onSnapshot(tasksCollectionRef, (snapshot) => {
            const allTasks = [];
            
            console.log('Tasks collection updated, total tasks:', snapshot.size);
            
            snapshot.forEach((doc) => {
                const taskData = { id: doc.id, ...doc.data() };
                
                // Check multiple possible field names for assigned user
                const isAssignedToUser = 
                    taskData.assignedTo === user.uid ||
                    taskData.assignedTo === user.email ||
                    taskData.assignee === user.uid ||
                    taskData.assignee === user.email ||
                    taskData.assignedToName === user.email ||
                    taskData.assignedToName === user.displayName;
                
                if (isAssignedToUser) {
                    allTasks.push(taskData);
                }
            });

            console.log('Tasks assigned to current user:', allTasks.length);

            // If any tasks don't have project names, fetch them
            Promise.all(
                allTasks.map(async (task) => {
                    if (!task.projectName && task.projectId) {
                        try {
                            const projectDoc = await getDoc(doc(db, 'projects', task.projectId));
                            if (projectDoc.exists()) {
                                task.projectName = projectDoc.data().name;
                            } else {
                                task.projectName = 'Unknown Project';
                            }
                        } catch (error) {
                            console.error('Error fetching project name:', error);
                            task.projectName = 'Unknown Project';
                        }
                    }
                    return task;
                })
            ).then(tasksWithProjectNames => {
                console.log('Final tasks to display:', tasksWithProjectNames);
                setTasks(tasksWithProjectNames);
                tasksRef.current = tasksWithProjectNames;
                setLoading(false);
            });
        }, (error) => {
            console.error('Error listening to tasks:', error);
            toast.show('Failed to load tasks', 'error');
            setLoading(false);
        });

        return unsubscribe;
    };



    // Helper functions
    const getTaskCountByStatus = (status) => {
        return tasks.filter(task => task.status === status).length;
    };

    const getCompletedTasksCount = () => {
        return getTaskCountByStatus('done');
    };

    const getInProgressTasksCount = () => {
        return getTaskCountByStatus('in_progress');
    };

    const getDueSoonTasksCount = () => {
        const threeDaysFromNow = new Date();
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
        return tasks.filter(task => {
            const dueDate = new Date(task.dueDate);
            return dueDate <= threeDaysFromNow && task.status !== 'done';
        }).length;
    };

    const getOverdueTasksCount = () => {
        const today = new Date();
        return tasks.filter(task => {
            const dueDate = new Date(task.dueDate);
            return dueDate < today && task.status !== 'done';
        }).length;
    };

    const getPriorityClass = (priority) => {
        return {
            high: 'bg-red-500/20 text-red-400',
            medium: 'bg-amber-500/20 text-amber-400',
            low: 'bg-emerald-500/20 text-emerald-400'
        }[priority] || 'bg-gray-500/20 text-gray-400';
    };

    const getStatusColor = (status) => {
        return {
            todo: 'bg-gray-400',
            in_progress: 'bg-blue-500',
            review: 'bg-amber-500',
            done: 'bg-emerald-500'
        }[status] || 'bg-gray-400';
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const today = new Date();
        const diffTime = date - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return 'Overdue';
        if (diffDays === 0) return 'Due today';
        if (diffDays === 1) return 'Due tomorrow';
        if (diffDays <= 7) return `Due in ${diffDays}d`;
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const getStatusClass = (status) => {
        return {
            todo: 'bg-gray-500/20 text-gray-400',
            in_progress: 'bg-blue-500/20 text-blue-400',
            review: 'bg-amber-500/20 text-amber-400',
            done: 'bg-emerald-500/20 text-emerald-400'
        }[status] || 'bg-gray-500/20 text-gray-400';
    };

    const formatStatus = (status) => {
        return {
            todo: 'To Do',
            in_progress: 'In Progress',
            review: 'In Review',
            done: 'Completed'
        }[status] || status;
    };

    const toggleDescriptionExpansion = (taskId) => {
        const newExpanded = new Set(expandedDescriptions);
        if (newExpanded.has(taskId)) {
            newExpanded.delete(taskId);
        } else {
            newExpanded.add(taskId);
        }
        setExpandedDescriptions(newExpanded);
    };

    const showProjectDetailsModal = (projectName) => {
        setSelectedProject(projectName);
        setShowProjectDetails(true);
    };

    const getPriorityColor = (priority) => {
        return {
            high: 'bg-red-400',
            medium: 'bg-amber-400',
            low: 'bg-emerald-400'
        }[priority] || 'bg-gray-400';
    };

    // Task status change functionality
    const changeTaskStatus = async (taskId, newStatus) => {
        try {
            const taskRef = doc(db, 'tasks', taskId);
            let updateFields = { status: newStatus };
            if (newStatus === 'done' || newStatus === 'completed' || newStatus === 'DONE' || newStatus === 'Done') {
                updateFields.completedAt = new Date().toISOString();
            } else {
                updateFields.completedAt = null;
            }
            await updateDoc(taskRef, updateFields);
            toast.show(`Task status updated to ${formatStatus(newStatus)}`, 'success');
            
            // Trigger custom event to notify other components about task status change
            const task = tasksRef.current.find(t => t.id === taskId);
            if (task && task.projectId) {
                window.dispatchEvent(new CustomEvent('taskStatusChanged', {
                    detail: {
                        taskId: taskId,
                        projectId: task.projectId,
                        newStatus: newStatus,
                        taskTitle: task.title
                    }
                }));
            }
            
            // No need to manually refresh - real-time listener will handle updates
        } catch (error) {
            console.error('Error updating task status:', error);
            toast.show('Failed to update task status', 'error');
        }
    };

    // Show status change modal
    const showStatusChangeModal = (task) => {
        setSelectedTask(task);
        setShowStatusModal(true);
    };

    // Handle status change from modal
    const handleStatusChange = async (newStatus) => {
        if (selectedTask) {
            await changeTaskStatus(selectedTask.id, newStatus);
            setShowStatusModal(false);
            setSelectedTask(null);
        }
    };

    const sortedTasks = [...tasks].sort((a, b) => {
        if (sortBy === 'dueDate') {
            return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
        } else if (sortBy === 'priority') {
            return getPriorityValue(b.priority) - getPriorityValue(a.priority);
        } else if (sortBy === 'status') {
            return getStatusValue(a.status) - getStatusValue(b.status);
        } else if (sortBy === 'projectName') {
            return (a.projectName || '').localeCompare(b.projectName || '');
        }
        return 0;
    });

    // Basic render for now
    return (
        <div className="px-4 space-y-6 pb-20 lg:pb-6">
            {/* Header Section */}
            <div className="bg-white/[0.02] rounded-xl border border-white/[0.05] p-4 lg:p-6">
                {/* Main Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6 mb-4 lg:mb-0">
                    {/* Left Section */}
                    <div className="flex items-start lg:items-center gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                                <svg className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                            </div>
                            <div className="flex flex-col">
                                <div className="flex items-center gap-3">
                                    <h1 className="text-xl lg:text-2xl font-bold text-white">My Work</h1>
                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                                        {tasks.length} {tasks.length === 1 ? 'Task' : 'Tasks'}
                                    </span>
                                </div>
                                <p className="text-gray-400 mt-1 text-sm">Manage and track your assigned tasks</p>
                            </div>
                        </div>
                    </div>

                    {/* Right Section */}
                    <div className="flex items-center gap-3">
                        {/* Search - Mobile Only */}
                        <div className="lg:hidden relative flex-1 max-w-xs">
                            <input 
                                type="text" 
                                placeholder="Search tasks..." 
                                className="w-full h-10 px-4 pl-10 rounded-xl bg-white/[0.05] border border-white/[0.08] focus:border-indigo-500 text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
                            />
                            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2">
                            {/* Sort Button */}
                            <div className="relative">
                                <button 
                                    onClick={() => setSortMenuOpen((open) => !open)}
                                    className="h-10 w-10 lg:w-auto lg:px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] transition-all duration-200 flex items-center justify-center gap-2 group">
                                    <svg className="w-4 h-4 text-gray-400 group-hover:text-white transition-colors" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                                    </svg>
                                    <span className="hidden lg:inline text-sm font-medium text-gray-400 group-hover:text-white transition-colors">Sort</span>
                                </button>
                                {sortMenuOpen && (
                                    <div className="absolute right-0 mt-2 w-44 bg-black/90 border border-white/10 rounded-xl overflow-hidden shadow-xl z-50">
                                        {sortOptions.map(option => (
                                            <button
                                                key={option.value}
                                                className={`w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/10 ${sortBy === option.value ? 'bg-white/10 text-white font-semibold' : ''}`}
                                                onClick={() => { setSortBy(option.value); setSortMenuOpen(false); }}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* View Toggle */}
                            <div className="flex items-center gap-2">
                                <div className="flex items-center rounded-xl bg-white/[0.05] p-1 border border-white/[0.08]">
                                    <button 
                                        onClick={() => setView('list')}
                                        className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${view === 'list' ? 'bg-white/[0.1] text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-white/[0.05]'}`}
                                    >
                                        <span className="hidden sm:inline">List</span>
                                        <svg className="sm:hidden w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                                        </svg>
                                    </button>
                                    <button 
                                        onClick={() => setView('kanban')}
                                        className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${view === 'kanban' ? 'bg-white/[0.1] text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-white/[0.05]'}`}
                                    >
                                        <span className="hidden sm:inline">Kanban</span>
                                        <svg className="sm:hidden w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                        </svg>
                                    </button>
                                </div>
                                {view === 'kanban' && section !== 'my-work' && (
                                    <button 
                                        onClick={() => setShowExtendedKanban(true)}
                                        className="px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 hover:text-indigo-300 border border-indigo-500/30 flex items-center gap-2"
                                    >
                                        <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                                        </svg>
                                        <span className="hidden sm:inline">Extend</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Mobile Task Count - Only show on mobile */}
                <div className="lg:hidden flex items-center justify-between pt-3 border-t border-white/[0.05]">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                        <span className="text-sm text-gray-400">Active tasks</span>
                    </div>
                    <span className="text-sm font-semibold text-white">{tasks.filter(task => task.status !== 'done').length} remaining</span>
                </div>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                            <svg className="w-6 h-6 text-indigo-400 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        </div>
                        <p className="text-sm text-gray-400">Loading your tasks...</p>
                    </div>
                </div>
            )}

            {/* Content */}
            {!loading && (
                <>
                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                        <div className="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="text-xl sm:text-2xl font-semibold text-white group-hover:text-emerald-400 transition-colors">{getCompletedTasksCount()}</div>
                                    <div className="text-xs text-gray-400">Completed</div>
                                </div>
                            </div>
                        </div>
                        <div className="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-500">
                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="text-xl sm:text-2xl font-semibold text-white group-hover:text-blue-400 transition-colors">{getInProgressTasksCount()}</div>
                                    <div className="text-xs text-gray-400">In Progress</div>
                                </div>
                            </div>
                        </div>
                        <div className="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500">
                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="text-xl sm:text-2xl font-semibold text-white group-hover:text-amber-400 transition-colors">{getDueSoonTasksCount()}</div>
                                    <div className="text-xs text-gray-400">Due Soon</div>
                                </div>
                            </div>
                        </div>
                        <div className="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center text-red-500">
                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="text-xl sm:text-2xl font-semibold text-white group-hover:text-red-400 transition-colors">{getOverdueTasksCount()}</div>
                                    <div className="text-xs text-gray-400">Overdue</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Content Area */}
                    {!currentUser ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-center">
                                <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                    <svg className="w-8 h-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-medium text-white mb-2">Authentication Required</h3>
                                <p className="text-gray-400 text-sm">Please log in to view your tasks</p>
                            </div>
                        </div>
                    ) : tasks.length === 0 ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-center">
                                <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                    <svg className="w-8 h-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-medium text-white mb-2">No tasks assigned</h3>
                                <p className="text-gray-400 text-sm">You don't have any tasks assigned to you yet</p>
                                
                                {/* Debug Information */}
                                <div className="mt-6 p-4 bg-white/[0.05] rounded-lg border border-white/[0.08] text-left">
                                    <h4 className="text-sm font-medium text-white mb-2">Debug Information:</h4>
                                    <div className="text-xs text-gray-400 space-y-1">
                                        <p>User ID: {currentUser.uid}</p>
                                        <p>User Email: {currentUser.email}</p>
                                        <p>Loading State: {loading ? 'Loading...' : 'Loaded'}</p>
                                        <p>Tasks Count: {tasks.length}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* List View */}
                            {view === 'list' && (
                                <div className="w-full rounded-xl bg-white/[0.02] border border-white/[0.05] overflow-hidden">
                                    <div className="p-4 lg:p-6 border-b border-white/[0.05]">
                                        <div className="flex items-center justify-between">
                                            <h2 className="text-lg font-semibold text-white">Task List</h2>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-gray-400">{tasks.length} tasks</span>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* Desktop Table View */}
                                    <div className="hidden lg:block overflow-x-auto">
                                        <table className="w-full">
                                            <thead className="bg-white/[0.02] border-b border-white/[0.05]">
                                                <tr>
                                                    <th className="p-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider w-[25%]">Task</th>
                                                    <th className="p-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider w-[20%]">Project</th>
                                                    <th className="p-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider w-[12%]">Priority</th>
                                                    <th className="p-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider w-[15%]">Status</th>
                                                    <th className="p-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider w-[15%]">Due Date</th>
                                                    <th className="p-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider w-[13%]">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/[0.05]">
                                                {sortedTasks.map(task => (
                                                    <tr key={task.id} className="group hover:bg-white/[0.02]">
                                                        <td className="p-4">
                                                            <div className="flex items-center gap-3">
                                                                <input 
                                                                    type="checkbox" 
                                                                    className="w-4 h-4 rounded border-white/20 bg-white/[0.05] text-indigo-500 focus:ring-indigo-500" 
                                                                    checked={task.status === 'done'}
                                                                    onChange={() => changeTaskStatus(task.id, task.status === 'done' ? 'todo' : 'done')}
                                                                />
                                                                <div className="flex-1 min-w-0">
                                                                    <h3 className="text-sm font-medium text-white group-hover:text-indigo-400 transition-colors">{task.title}</h3>
                                                                    <div className="mt-0.5">
                                                                        <p className={`text-xs text-gray-400 ${expandedDescriptions.has(task.id) ? '' : 'line-clamp-1'}`}>
                                                                            {task.description || 'No description'}
                                                                        </p>
                                                                        {task.description && task.description.length > 50 && (
                                                                            <button 
                                                                                onClick={() => toggleDescriptionExpansion(task.id)}
                                                                                className="text-xs text-indigo-400 hover:text-indigo-300 mt-1 transition-colors"
                                                                            >
                                                                                {expandedDescriptions.has(task.id) ? 'Show less' : 'Show more'}
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                                                                <span className="text-sm text-gray-300">{task.projectName || 'Unknown Project'}</span>
                                                            </div>
                                                        </td>
                                                        <td className="p-4">
                                                            <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getPriorityClass(task.priority)}`}>
                                                                {task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : 'Medium'}
                                                            </span>
                                                        </td>
                                                        <td className="p-4">
                                                            <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${getStatusClass(task.status)}`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${getStatusColor(task.status)}`}></span>
                                                                {formatStatus(task.status)}
                                                            </span>
                                                        </td>
                                                        <td className="p-4">
                                                            <span className="text-sm text-gray-300">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex items-center gap-2">
                                                                <button 
                                                                    onClick={() => showStatusChangeModal(task)}
                                                                    className="p-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 hover:text-indigo-300 transition-colors" 
                                                                    title="Change Status"
                                                                >
                                                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Mobile Table View */}
                                    <div className="lg:hidden">
                                        <div className="bg-white/[0.02] rounded-b-xl border border-white/[0.05] overflow-hidden">
                                            
                                            {/* Scrollable Table Container */}
                                            <div className="overflow-x-auto">
                                                <div className="min-w-[1100px]">
                                                    <table className="w-full">
                                                        <thead className="bg-white/[0.02] border-b border-white/[0.05]">
                                                            <tr>
                                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-r border-white/[0.05] w-[300px]">Task</th>
                                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-r border-white/[0.05] w-[180px]">Project</th>
                                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-r border-white/[0.05] w-[120px]">Priority</th>
                                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-r border-white/[0.05] w-[140px]">Status</th>
                                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-r border-white/[0.05] w-[140px]">Due Date</th>
                                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider w-[120px]">Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-white/[0.05]">
                                                            {sortedTasks.map((task, index) => (
                                                                <tr key={task.id} className={`group hover:bg-white/[0.03] transition-colors duration-200 ${index % 2 === 0 ? 'bg-white/[0.01]' : 'bg-white/[0.005]'}`}>
                                                                    <td className="px-6 py-5 border-r border-white/[0.05]">
                                                                        <div className="flex items-start gap-4">
                                                                            <input 
                                                                                type="checkbox" 
                                                                                className="w-4 h-4 rounded border-white/20 bg-white/[0.05] text-indigo-500 focus:ring-indigo-500 mt-1 flex-shrink-0" 
                                                                                checked={task.status === 'done'}
                                                                                onChange={() => changeTaskStatus(task.id, task.status === 'done' ? 'todo' : 'done')}
                                                                            />
                                                                            <div className="min-w-0 flex-1">
                                                                                <h3 className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors leading-tight mb-2">{task.title}</h3>
                                                                                <div>
                                                                                    <p className={`text-xs text-gray-400 leading-relaxed ${expandedDescriptions.has(task.id) ? '' : 'line-clamp-2'}`}>
                                                                                        {task.description || 'No description'}
                                                                                    </p>
                                                                                    {task.description && task.description.length > 80 && (
                                                                                        <button 
                                                                                            onClick={() => toggleDescriptionExpansion(task.id)}
                                                                                            className="text-xs text-indigo-400 hover:text-indigo-300 mt-1 transition-colors"
                                                                                        >
                                                                                            {expandedDescriptions.has(task.id) ? 'Show less' : 'Show more'}
                                                                                        </button>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-5 border-r border-white/[0.05]">
                                                                        <div className="flex items-center gap-3">
                                                                            <div className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0"></div>
                                                                            <span className="text-sm text-gray-300 font-medium">{task.projectName || 'Unknown Project'}</span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-5 border-r border-white/[0.05]">
                                                                        <span className={`inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold ${getPriorityClass(task.priority)}`}>
                                                                            {task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : 'Medium'}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-6 py-5 border-r border-white/[0.05]">
                                                                        <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${getStatusClass(task.status)}`}>
                                                                            <span className={`w-2 h-2 rounded-full ${getStatusColor(task.status)}`}></span>
                                                                            {formatStatus(task.status)}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-6 py-5 border-r border-white/[0.05]">
                                                                        <span className="text-sm text-gray-300 font-medium">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                                    </td>
                                                                    <td className="px-6 py-5">
                                                                        <div className="flex items-center gap-3">
                                                                            <button 
                                                                                onClick={() => showStatusChangeModal(task)}
                                                                                className="p-2.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 hover:text-indigo-300 transition-all duration-200" 
                                                                                title="Change Status"
                                                                            >
                                                                                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                                                </svg>
                                                                            </button>   
                                                                            <button className="p-2.5 rounded-lg bg-white/[0.05] hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all duration-200" title="Delete task">
                                                                                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                                </svg>
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Kanban View - Coming Next */}
                            {view === 'kanban' && (
                                <div className="flex gap-4 overflow-x-auto pb-4 snap-x min-h-[calc(100vh-24rem)]">
                                    {[
                                        { id: 'todo', title: 'To Do', status: 'todo' },
                                        { id: 'in_progress', title: 'In Progress', status: 'in_progress' },
                                        { id: 'done', title: 'Done', status: 'done' }
                                    ].map(column => {
                                        const columnTasks = tasks.filter(task => task.status === column.status);
                                        return (
                                            <div key={column.id} className="flex-shrink-0 w-[320px] snap-start">
                                                <div className="bg-white/[0.05] rounded-xl border border-white/[0.08] h-full">
                                                    <div className="p-4 border-b border-white/[0.08]">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <span className={`w-2 h-2 rounded-full ${getStatusColor(column.status)}`}></span>
                                                                <h3 className="text-sm font-medium text-white">{column.title}</h3>
                                                            </div>
                                                            <span className="px-2 py-0.5 rounded-full text-xs bg-white/[0.05] text-gray-400">
                                                                {columnTasks.length}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="p-4 space-y-3 overflow-y-auto max-h-[calc(100vh-28rem)]">
                                                        {columnTasks.length === 0 ? (
                                                            <div 
                                                                className="text-center py-8 drop-zone"
                                                                data-status={column.status}
                                                                onDragOver={(e) => {
                                                                    e.preventDefault();
                                                                    e.dataTransfer.dropEffect = 'move';
                                                                }}
                                                                onDrop={(e) => {
                                                                    e.preventDefault();
                                                                    const taskId = e.dataTransfer.getData('text/plain');
                                                                    if (taskId && draggedTaskId) {
                                                                        const task = tasks.find(t => t.id === taskId);
                                                                        if (task && task.status !== column.status) {
                                                                            changeTaskStatus(taskId, column.status);
                                                                        }
                                                                    }
                                                                }}
                                                            >
                                                                <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                                    <svg className="w-6 h-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                                                    </svg>
                                                                </div>
                                                                <p className="text-xs text-gray-400">No tasks</p>
                                                            </div>
                                                        ) : (
                                                            columnTasks.map(task => (
                                                                <div 
                                                                    key={task.id}
                                                                    className="p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.05] transition-colors border border-white/[0.05] cursor-pointer group drop-zone"
                                                                    data-status={column.status}
                                                                    draggable="true"
                                                                    onDragStart={(e) => {
                                                                        e.dataTransfer.setData('text/plain', task.id);
                                                                        setDraggedTaskId(task.id);
                                                                        e.target.classList.add('opacity-50');
                                                                    }}
                                                                    onDragEnd={(e) => {
                                                                        setDraggedTaskId(null);
                                                                        e.target.classList.remove('opacity-50');
                                                                    }}
                                                                    onDragOver={(e) => {
                                                                        e.preventDefault();
                                                                        e.dataTransfer.dropEffect = 'move';
                                                                    }}
                                                                    onDrop={(e) => {
                                                                        e.preventDefault();
                                                                        const taskId = e.dataTransfer.getData('text/plain');
                                                                        if (taskId && draggedTaskId && taskId !== task.id) {
                                                                            const droppedTask = tasks.find(t => t.id === taskId);
                                                                            if (droppedTask && droppedTask.status !== column.status) {
                                                                                changeTaskStatus(taskId, column.status);
                                                                            }
                                                                        }
                                                                    }}
                                                                >
                                                                    <div className="flex items-start justify-between gap-2 mb-2">
                                                                        <h4 className="text-sm font-medium text-white group-hover:text-indigo-400 transition-colors line-clamp-2">{task.title}</h4>
                                                                        <span className={`flex-shrink-0 w-1.5 h-1.5 rounded-full ${getPriorityColor(task.priority)} mt-1.5`}></span>
                                                                    </div>
                                                                    <div className="mb-3">
                                                                        <p className={`text-xs text-gray-400 ${expandedDescriptions.has(task.id) ? '' : 'line-clamp-2'}`}>
                                                                            {task.description || 'No description'}
                                                                        </p>
                                                                        {task.description && task.description.length > 60 && (
                                                                            <button 
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    toggleDescriptionExpansion(task.id);
                                                                                }}
                                                                                className="text-xs text-indigo-400 hover:text-indigo-300 mt-1 transition-colors"
                                                                            >
                                                                                {expandedDescriptions.has(task.id) ? 'Show less' : 'Show more'}
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex items-center justify-between">
                                                                        <div className="flex items-center gap-2">
                                                                            <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                                                                            <button 
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    showProjectDetailsModal(task.projectName || 'Unknown Project');
                                                                                }}
                                                                                className="text-xs text-gray-300 hover:text-indigo-400 transition-colors"
                                                                                title="View project details"
                                                                            >
                                                                                {task.projectName || 'Unknown Project'}
                                                                            </button>
                                                                        </div>
                                                                        <span className="text-xs text-gray-400">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                                    </div>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </>
            )}

            {/* Project Details Modal */}
            {showProjectDetails && selectedProject && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowProjectDetails(false)}></div>
                    <div className="relative bg-white/[0.02] backdrop-blur-xl border border-white/[0.08] rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden">
                        {/* Header */}
                        <div className="bg-white/[0.03] border-b border-white/[0.08] px-6 py-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/20 flex items-center justify-center">
                                        <svg className="w-5 h-5 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-white">Project Details</h3>
                                        <p className="text-sm text-gray-400">{selectedProject}</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setShowProjectDetails(false)}
                                    className="p-2 rounded-lg hover:bg-white/[0.05] text-gray-400 hover:text-white transition-colors"
                                >
                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        
                        {/* Content */}
                        <div className="p-6">
                            <div className="space-y-6">
                                {/* Project Tasks */}
                                <div>
                                    <h4 className="text-sm font-semibold text-white mb-3">Tasks in this Project</h4>
                                    <div className="space-y-2">
                                        {tasks.filter(task => task.projectName === selectedProject).map(task => (
                                            <div key={task.id} className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex-1 min-w-0">
                                                        <h5 className="text-sm font-medium text-white">{task.title}</h5>
                                                        <p className="text-xs text-gray-400 mt-1 line-clamp-2">{task.description || 'No description'}</p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusClass(task.status)}`}>
                                                            {formatStatus(task.status)}
                                                        </span>
                                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityClass(task.priority)}`}>
                                                            {task.priority || 'medium'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Project Statistics */}
                                <div>
                                    <h4 className="text-sm font-semibold text-white mb-3">Project Statistics</h4>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05] text-center">
                                            <div className="text-lg font-semibold text-white">
                                                {tasks.filter(task => task.projectName === selectedProject).length}
                                            </div>
                                            <div className="text-xs text-gray-400">Total Tasks</div>
                                        </div>
                                        <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05] text-center">
                                            <div className="text-lg font-semibold text-emerald-400">
                                                {tasks.filter(task => task.projectName === selectedProject && task.status === 'done').length}
                                            </div>
                                            <div className="text-xs text-gray-400">Completed</div>
                                        </div>
                                        <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05] text-center">
                                            <div className="text-lg font-semibold text-blue-400">
                                                {tasks.filter(task => task.projectName === selectedProject && task.status === 'in_progress').length}
                                            </div>
                                            <div className="text-xs text-gray-400">In Progress</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Extended Kanban Modal */}
            {showExtendedKanban && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ top: '80px', left: '280px', right: '20px', bottom: '20px' }}>
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowExtendedKanban(false)} style={{ top: '80px', left: '280px', right: '20px', bottom: '20px' }}></div>
                    <div className="relative bg-white/[0.02] backdrop-blur-xl border border-white/[0.08] rounded-xl shadow-2xl w-full h-full overflow-hidden">
                        {/* Header */}
                        <div className="bg-white/[0.03] border-b border-white/[0.08] px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <h3 className="text-xl font-semibold text-white">Extended Kanban Board</h3>
                                <span className="px-3 py-1 rounded-full text-sm bg-white/[0.05] text-gray-400">{tasks.length} total tasks</span>
                            </div>
                            <button 
                                onClick={() => setShowExtendedKanban(false)}
                                className="p-2 rounded-lg hover:bg-white/[0.05] text-gray-400 hover:text-white transition-colors"
                            >
                                <svg className="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        
                        {/* Extended Kanban Content */}
                        <div className="p-6 h-full overflow-hidden">
                            <div className="flex gap-6 h-full overflow-x-auto pb-6 snap-x">
                                {[
                                    { id: 'todo', title: 'To Do', status: 'todo', color: 'gray-500' },
                                    { id: 'in_progress', title: 'In Progress', status: 'in_progress', color: 'blue-500' },
                                    { id: 'done', title: 'Done', status: 'done', color: 'emerald-500' }
                                ].map(column => {
                                    const columnTasks = tasks.filter(task => task.status === column.status);
                                    return (
                                        <div key={column.id} className="flex-shrink-0 w-[350px] snap-start h-full">
                                            <div className="bg-white/[0.05] rounded-xl border border-white/[0.08] h-full flex flex-col">
                                                <div className="p-4 border-b border-white/[0.08] flex-shrink-0">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <span className={`w-3 h-3 rounded-full bg-${column.color}`}></span>
                                                            <h3 className="text-lg font-semibold text-white">{column.title}</h3>
                                                        </div>
                                                        <span className="px-3 py-1 rounded-full text-sm bg-white/[0.05] text-gray-400 font-medium">
                                                            {columnTasks.length}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="p-4 space-y-4 overflow-y-auto flex-1">
                                                    {columnTasks.length === 0 ? (
                                                        <div 
                                                            className="text-center py-12 drop-zone"
                                                            data-status={column.status}
                                                            onDragOver={(e) => {
                                                                e.preventDefault();
                                                                e.dataTransfer.dropEffect = 'move';
                                                            }}
                                                            onDrop={(e) => {
                                                                e.preventDefault();
                                                                const taskId = e.dataTransfer.getData('text/plain');
                                                                if (taskId && draggedTaskId) {
                                                                    const task = tasks.find(t => t.id === taskId);
                                                                    if (task && task.status !== column.status) {
                                                                        changeTaskStatus(taskId, column.status);
                                                                    }
                                                                }
                                                            }}
                                                        >
                                                            <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                                <svg className="w-8 h-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                                                </svg>
                                                            </div>
                                                            <p className="text-sm text-gray-400">No tasks in this column</p>
                                                            <p className="text-xs text-gray-500 mt-1">Drag tasks here to move them</p>
                                                        </div>
                                                    ) : (
                                                        columnTasks.map(task => (
                                                            <div 
                                                                key={task.id}
                                                                className="p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.05] transition-all duration-200 border border-white/[0.05] cursor-pointer group drop-zone shadow-sm hover:shadow-md"
                                                                data-status={column.status}
                                                                draggable="true"
                                                                onDragStart={(e) => {
                                                                    e.dataTransfer.setData('text/plain', task.id);
                                                                    setDraggedTaskId(task.id);
                                                                    e.target.classList.add('opacity-50');
                                                                }}
                                                                onDragEnd={(e) => {
                                                                    setDraggedTaskId(null);
                                                                    e.target.classList.remove('opacity-50');
                                                                }}
                                                                onDragOver={(e) => {
                                                                    e.preventDefault();
                                                                    e.dataTransfer.dropEffect = 'move';
                                                                }}
                                                                onDrop={(e) => {
                                                                    e.preventDefault();
                                                                    const taskId = e.dataTransfer.getData('text/plain');
                                                                    if (taskId && draggedTaskId && taskId !== task.id) {
                                                                        const droppedTask = tasks.find(t => t.id === taskId);
                                                                        if (droppedTask && droppedTask.status !== column.status) {
                                                                            changeTaskStatus(taskId, column.status);
                                                                        }
                                                                    }
                                                                }}
                                                            >
                                                                <div className="flex items-start justify-between gap-3 mb-3">
                                                                    <h4 className="text-base font-semibold text-white group-hover:text-indigo-400 transition-colors line-clamp-2">{task.title}</h4>
                                                                    <span className={`flex-shrink-0 w-2 h-2 rounded-full ${getPriorityColor(task.priority)} mt-1`}></span>
                                                                </div>
                                                                <p className="text-sm text-gray-400 mb-4 line-clamp-3">{task.description || 'No description provided'}</p>
                                                                
                                                                <div className="space-y-3">
                                                                    <div className="flex items-center justify-between">
                                                                        <div className="flex items-center gap-2">
                                                                            <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                                                                            <span className="text-sm text-gray-300 font-medium">{task.projectName || 'Unknown Project'}</span>
                                                                        </div>
                                                                        <span className="text-sm text-gray-400 font-medium">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                                    </div>
                                                                    
                                                                    <div className="flex items-center justify-between">
                                                                        <div className="flex items-center gap-2">
                                                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusClass(task.status)}`}>
                                                                                {formatStatus(task.status)}
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex items-center gap-1">
                                                                            <span className="text-xs text-gray-500">Priority:</span>
                                                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityClass(task.priority)}`}>
                                                                                {task.priority || 'medium'}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Status Change Modal */}
            {showStatusModal && selectedTask && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowStatusModal(false)}></div>
                    <div className="relative bg-white/[0.02] backdrop-blur-xl border border-white/[0.08] rounded-xl shadow-2xl max-w-sm w-full overflow-hidden">
                        {/* Header */}
                        <div className="bg-white/[0.03] border-b border-white/[0.08] px-4 py-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-semibold text-white">Change Status</h3>
                                <button 
                                    onClick={() => setShowStatusModal(false)}
                                    className="p-1 rounded-lg hover:bg-white/[0.05] text-gray-400 hover:text-white transition-colors"
                                >
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        
                        {/* Content */}
                        <div className="p-4">
                            <div className="mb-4">
                                <p className="text-xs text-gray-400 mb-1">Task</p>
                                <p className="text-sm font-medium text-white truncate">{selectedTask.title}</p>
                            </div>

                            <div className="space-y-1">
                                {[
                                    { value: 'todo', label: 'To Do', color: 'gray', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
                                    { value: 'in_progress', label: 'In Progress', color: 'blue', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
                                    { value: 'done', label: 'Done', color: 'emerald', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' }
                                ].map(option => (
                                    <button 
                                        key={option.value}
                                        onClick={() => handleStatusChange(option.value)}
                                        className={`w-full flex items-center gap-3 p-2.5 rounded-lg transition-all duration-200 ${
                                            option.value === selectedTask.status 
                                                ? 'bg-indigo-500/20 text-indigo-400' 
                                                : 'text-gray-300 hover:bg-white/[0.05] hover:text-white'
                                        }`}
                                    >
                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                                            option.value === selectedTask.status 
                                                ? 'bg-indigo-500/30' 
                                                : 'bg-white/[0.05]'
                                        }`}>
                                            <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={option.icon} />
                                            </svg>
                                        </div>
                                        <span className="text-sm font-medium">{option.label}</span>
                                        {option.value === selectedTask.status && (
                                            <span className="ml-auto text-xs text-indigo-400 font-medium">Current</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tasks; 