import { h } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { auth, db } from '../../services/firebase.js';
import { collection, getDocs, query, where, addDoc, deleteDoc, doc, updateDoc, onSnapshot } from 'firebase/firestore';

const TopNav = ({ currentSection, onSectionChange }) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
    const [showNotesModal, setShowNotesModal] = useState(false);
    const [notes, setNotes] = useState([]);
    const [globalNotes, setGlobalNotes] = useState([]);
    const [todos, setTodos] = useState([]);
    const [newNote, setNewNote] = useState('');
    const [newGlobalNote, setNewGlobalNote] = useState('');
    const [newTodo, setNewTodo] = useState('');
    const [activeTab, setActiveTab] = useState('notes'); // 'notes', 'global-notes', or 'todos'
    const [loading, setLoading] = useState(false);
    const [editingNote, setEditingNote] = useState(null);
    const [editingGlobalNote, setEditingGlobalNote] = useState(null);
    const [editingTodo, setEditingTodo] = useState(null);
    const [editNoteContent, setEditNoteContent] = useState('');
    const [editGlobalNoteContent, setEditGlobalNoteContent] = useState('');
    const [editTodoContent, setEditTodoContent] = useState('');
    const [projects, setProjects] = useState([]);
    const [selectedProjectForNote, setSelectedProjectForNote] = useState('');
    const [showProjectSelector, setShowProjectSelector] = useState(false);

    // Get user data for initials
    const getUserData = () => {
        const userData = JSON.parse(localStorage.getItem('userData') || '{}');
        return userData;
    };

    const userData = getUserData();

    // Section info mapping (icon as function returning JSX)
    const sectionInfo = {
        dashboard: {
            title: 'Dashboard',
            description: 'Overview and analytics',
            icon: () => (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            )
        },
        userprofile: {
            title: 'User Profile',
            description: 'Manage your account settings',
            icon: () => (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            )
        },
        projects: {
            title: 'Projects',
            description: 'Manage your projects',
            icon: () => (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            )
        },
        'my-work': {
            title: 'My Work',
            description: 'Your assigned tasks',
            icon: () => (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            )
        },
        calendar: {
            title: 'Calendar',
            description: 'Schedule and events',
            icon: () => (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            )
        },
        team: {
            title: 'Team',
            description: 'Team management',
            icon: () => (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            )
        },
        communications: {
            title: 'Communications',
            description: 'Messages and chat',
            icon: () => (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            )
        }
    };

    const toggleMobileMenu = () => {
        const newState = !mobileMenuOpen;
        setMobileMenuOpen(newState);
        // Dispatch custom event to toggle side nav
        const event = new CustomEvent('toggleMobileMenu', { detail: newState });
        document.dispatchEvent(event);
    };

    const toggleSearchOverlay = () => {
        setSearchOverlayOpen(!searchOverlayOpen);
    };

    // Notes and Todos Functions
    const loadNotesAndTodos = async () => {
        console.log('Loading notes and todos...', { user: auth.currentUser });
        if (!auth.currentUser) {
            console.log('No authenticated user, skipping load');
            return;
        }
        
        setLoading(true);
        try {
            // Set up real-time listeners for notes and todos
            setupNotesAndTodosListeners();
        } catch (error) {
            console.error('Error setting up notes and todos listeners:', error);
            alert('Error loading data: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const setupNotesAndTodosListeners = () => {
        if (!auth.currentUser) return;

        // Real-time listener for personal notes
        const notesQuery = query(collection(db, 'notes'), where('userId', '==', auth.currentUser.uid));
        const notesUnsubscribe = onSnapshot(notesQuery, (snapshot) => {
            const notesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            console.log('Personal notes updated:', notesData);
            setNotes(notesData);
        }, (error) => {
            console.error('Error listening to notes:', error);
        });

        // Real-time listener for global notes
        const globalNotesQuery = query(collection(db, 'globalNotes'));
        const globalNotesUnsubscribe = onSnapshot(globalNotesQuery, (snapshot) => {
            const globalNotesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            console.log('Global notes updated:', globalNotesData);
            setGlobalNotes(globalNotesData);
        }, (error) => {
            console.error('Error listening to global notes:', error);
        });

        // Real-time listener for todos
        const todosQuery = query(collection(db, 'todos'), where('userId', '==', auth.currentUser.uid));
        const todosUnsubscribe = onSnapshot(todosQuery, (snapshot) => {
            const todosData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            console.log('Todos updated:', todosData);
            setTodos(todosData);
        }, (error) => {
            console.error('Error listening to todos:', error);
        });

        // Store unsubscribe functions for cleanup
        return () => {
            notesUnsubscribe();
            globalNotesUnsubscribe();
            todosUnsubscribe();
        };
    };

    const addNote = async () => {
        console.log('Adding note...', { newNote: newNote.trim(), user: auth.currentUser });
        if (!newNote.trim()) {
            console.log('Note is empty');
            return;
        }
        if (!auth.currentUser) {
            console.log('No authenticated user');
            return;
        }
        
        try {
            const noteData = {
                content: newNote.trim(),
                userId: auth.currentUser.uid,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            console.log('Note data:', noteData);
            const docRef = await addDoc(collection(db, 'notes'), noteData);
            console.log('Note added successfully with ID:', docRef.id);
            setNewNote('');
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error adding note:', error);
            alert('Error adding note: ' + error.message);
        }
    };

    const deleteNote = async (noteId) => {
        try {
            await deleteDoc(doc(db, 'notes', noteId));
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error deleting note:', error);
        }
    };

    const addGlobalNote = async () => {
        console.log('Adding global note...', { newGlobalNote: newGlobalNote.trim(), user: auth.currentUser });
        if (!newGlobalNote.trim()) {
            console.log('Global note is empty');
            return;
        }
        if (!auth.currentUser) {
            console.log('No authenticated user');
            return;
        }
        
        try {
            const globalNoteData = {
                content: newGlobalNote.trim(),
                createdBy: auth.currentUser.uid,
                createdByName: userData.displayName || userData.email || 'Anonymous',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                projectId: selectedProjectForNote || null,
                projectName: selectedProjectForNote ? projects.find(p => p.id === selectedProjectForNote)?.name : null
            };
            
            console.log('Global note data:', globalNoteData);
            const docRef = await addDoc(collection(db, 'globalNotes'), globalNoteData);
            console.log('Global note added successfully with ID:', docRef.id);
            setNewGlobalNote('');
            setSelectedProjectForNote('');
            setShowProjectSelector(false);
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error adding global note:', error);
            alert('Error adding global note: ' + error.message);
        }
    };

    const deleteGlobalNote = async (noteId) => {
        try {
            await deleteDoc(doc(db, 'globalNotes', noteId));
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error deleting global note:', error);
        }
    };

    // Edit functions
    const startEditNote = (note) => {
        setEditingNote(note.id);
        setEditNoteContent(note.content);
    };

    const startEditGlobalNote = (note) => {
        setEditingGlobalNote(note.id);
        setEditGlobalNoteContent(note.content);
    };

    const startEditTodo = (todo) => {
        setEditingTodo(todo.id);
        setEditTodoContent(todo.content);
    };

    const saveEditNote = async () => {
        if (!editNoteContent.trim()) return;
        
        try {
            await updateDoc(doc(db, 'notes', editingNote), {
                content: editNoteContent.trim(),
                updatedAt: new Date().toISOString()
            });
            setEditingNote(null);
            setEditNoteContent('');
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error updating note:', error);
            alert('Error updating note: ' + error.message);
        }
    };

    const saveEditGlobalNote = async () => {
        if (!editGlobalNoteContent.trim()) return;
        
        try {
            await updateDoc(doc(db, 'globalNotes', editingGlobalNote), {
                content: editGlobalNoteContent.trim(),
                updatedAt: new Date().toISOString()
            });
            setEditingGlobalNote(null);
            setEditGlobalNoteContent('');
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error updating global note:', error);
            alert('Error updating global note: ' + error.message);
        }
    };

    const saveEditTodo = async () => {
        if (!editTodoContent.trim()) return;
        
        try {
            await updateDoc(doc(db, 'todos', editingTodo), {
                content: editTodoContent.trim(),
                updatedAt: new Date().toISOString()
            });
            setEditingTodo(null);
            setEditTodoContent('');
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error updating todo:', error);
            alert('Error updating todo: ' + error.message);
        }
    };

    const cancelEdit = () => {
        setEditingNote(null);
        setEditingGlobalNote(null);
        setEditingTodo(null);
        setEditNoteContent('');
        setEditGlobalNoteContent('');
        setEditTodoContent('');
    };

    const addTodo = async () => {
        console.log('Adding todo...', { newTodo: newTodo.trim(), user: auth.currentUser });
        if (!newTodo.trim()) {
            console.log('Todo is empty');
            return;
        }
        if (!auth.currentUser) {
            console.log('No authenticated user');
            return;
        }
        
        try {
            const todoData = {
                content: newTodo.trim(),
                userId: auth.currentUser.uid,
                completed: false,
                createdAt: new Date().toISOString()
            };
            
            console.log('Todo data:', todoData);
            const docRef = await addDoc(collection(db, 'todos'), todoData);
            console.log('Todo added successfully with ID:', docRef.id);
            setNewTodo('');
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error adding todo:', error);
            alert('Error adding todo: ' + error.message);
        }
    };

    const toggleTodo = async (todoId, completed) => {
        try {
            if (completed) {
                // If already completed, uncheck it
                await updateDoc(doc(db, 'todos', todoId), { completed: false });
            } else {
                // If not completed, mark as completed and delete after a short delay
                await updateDoc(doc(db, 'todos', todoId), { completed: true });
                // Delete the todo after 1 second
                setTimeout(async () => {
                    try {
                        await deleteDoc(doc(db, 'todos', todoId));
                        loadNotesAndTodos();
                    } catch (error) {
                        console.error('Error deleting completed todo:', error);
                    }
                }, 1000);
            }
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error updating todo:', error);
        }
    };

    const deleteTodo = async (todoId) => {
        try {
            await deleteDoc(doc(db, 'todos', todoId));
            loadNotesAndTodos();
        } catch (error) {
            console.error('Error deleting todo:', error);
        }
    };

    // Load notes and todos when modal opens
    useEffect(() => {
        let unsubscribe = null;
        
        if (showNotesModal) {
            loadNotesAndTodos();
            loadProjects();
            unsubscribe = setupNotesAndTodosListeners();
        }
        
        return () => {
            if (unsubscribe) {
                unsubscribe();
            }
        };
    }, [showNotesModal]);

    const loadProjects = async () => {
        try {
            const projectsRef = collection(db, 'projects');
            const querySnapshot = await getDocs(projectsRef);
            const projectsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setProjects(projectsData);
        } catch (error) {
            console.error('Error loading projects:', error);
        }
    };

    return (
        <>
            {/* Mobile Search Overlay */}
            <div className={`lg:hidden fixed inset-0 bg-gray-900/95 backdrop-blur-xl z-50 ${searchOverlayOpen ? 'block' : 'hidden'}`}>
                <div className="flex flex-col h-full">
                    <div className="flex items-center gap-3 p-4 border-b border-white/[0.08]">
                        <div className="relative flex-1">
                            <input 
                                type="text" 
                                placeholder="Search anything..." 
                                className="w-full h-10 bg-white/[0.05] border border-white/[0.08] rounded-xl pl-10 pr-4 text-sm text-gray-300 placeholder-gray-500 focus:outline-none focus:bg-white/[0.08] focus:border-white/[0.12] focus:ring-1 focus:ring-white/[0.12] transition-all"
                            />
                            <svg className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <button className="close-search-overlay w-10 h-10 flex items-center justify-center rounded-xl bg-white/[0.05] text-gray-400" onClick={toggleSearchOverlay}>
                            <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">Recent Searches</div>
                                <div className="space-y-1">
                                    <button className="w-full p-3 text-sm text-left text-gray-300 bg-white/[0.03] hover:bg-white/[0.06] rounded-xl flex items-center gap-3 transition-colors">
                                        <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center flex-shrink-0">
                                            <svg className="w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-medium text-gray-200">Project Dashboard</div>
                                            <div className="text-xs text-gray-500">Last searched 2 hours ago</div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">Quick Actions</div>
                                <div className="grid grid-cols-2 gap-2">
                                    <button className="p-3 text-sm text-center text-gray-300 bg-white/[0.03] hover:bg-white/[0.06] rounded-xl flex flex-col items-center gap-2 transition-colors">
                                        <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center">
                                            <svg className="w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                            </svg>
                                        </div>
                                        <span>New Project</span>
                                    </button>
                                    <button className="p-3 text-sm text-center text-gray-300 bg-white/[0.03] hover:bg-white/[0.06] rounded-xl flex flex-col items-center gap-2 transition-colors">
                                        <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center">
                                            <svg className="w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                            </svg>
                                        </div>
                                        <span>Add Member</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Navigation Bar */}
            <div className="fixed top-0 right-0 h-16 flex items-center justify-between lg:px-6 px-4 lg:ml-[280px] ml-0 lg:w-[calc(100%-280px)] w-full bg-gray-900/98 backdrop-blur-xl border-b border-white/[0.08] z-40">
                {/* Mobile: Professional layout matching side nav design */}
                <div className="flex items-center w-full lg:hidden justify-between">
                    {/* Logo Section - Matching side nav styling */}
                    <div className="flex items-center">
                        <div className="relative group cursor-pointer">
                            {/* Logo Container - Same styling as side nav */}
                            <div className="flex items-center justify-center p-2 rounded-xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/[0.05] hover:border-white/[0.08] transition-all duration-300">
                                {/* Logo Text - Same gradient and styling */}
                                <div className="relative">
                                    <span className="text-2xl font-bold font-mono-display bg-gradient-to-r from-white via-indigo-300 to-purple-300 bg-clip-text transform transition-all duration-300 group-hover:scale-105">
                                        Fl😎w
                                    </span>
                                    {/* Glow Effect - Same as side nav */}
                                    <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-full blur opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                                </div>
                            </div>
                            {/* Version Tag - Same styling as side nav */}
                            <div className="absolute -top-2 -right-2">
                                <span className="px-2 py-1 text-[10px] font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                    v1.0
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons Section - Matching side nav button styling */}
                    <div className="flex items-center gap-2">
                        {/* Menu Button - Same styling as nav items */}
                        <button 
                            className="flex items-center gap-3.5 px-3 py-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.05] hover:border-white/[0.08] transition-all duration-200 text-gray-300 hover:text-white active:scale-95 cursor-pointer" 
                            onClick={toggleMobileMenu}
                        >
                            <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>

                        {/* Notes Button - Same styling as nav items */}
                        <button 
                            onClick={() => setShowNotesModal(true)}
                            className="relative flex items-center gap-3.5 px-3 py-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.05] hover:border-white/[0.08] transition-all duration-200 text-gray-300 hover:text-white active:scale-95 cursor-pointer"
                        >
                            <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            {/* Notes badge - Show count of active todos */}
                            {todos.filter(todo => !todo.completed).length > 0 && (
                                <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-500 rounded-full ring-2 ring-gray-900 text-[8px] font-bold text-white flex items-center justify-center">
                                    {todos.filter(todo => !todo.completed).length}
                                </div>
                            )}
                        </button>

                        {/* User Initial Button - Professional and distinct design */}
                        <button className="relative group flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 via-purple-500/15 to-indigo-500/20 hover:from-indigo-500/30 hover:via-purple-500/25 hover:to-indigo-500/30 border border-white/[0.08] hover:border-indigo-500/30 transition-all duration-300 text-white font-semibold active:scale-95 cursor-pointer shadow-lg hover:shadow-xl">
                            <div className="relative">
                                <span className="text-sm font-bold">
                                    {userData.displayName ? userData.displayName.charAt(0).toUpperCase() : 'U'}
                                </span>
                                {/* Subtle glow effect on hover */}
                                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-full blur opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                            </div>
                            {/* Online status indicator */}
                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-gray-900 shadow-sm"></div>
                        </button>
                    </div>
                </div>

                {/* Desktop: Original layout */}
                <div className="hidden lg:flex items-center gap-3 w-full justify-between">
                    {/* Section Info - Desktop only */}
                    <div className="flex items-center gap-3 py-1.5 px-3 rounded-xl bg-white/[0.03] max-w-full">
                        <div className="w-8 h-8 flex-shrink-0 rounded-lg bg-white/[0.05] flex items-center justify-center text-white">
                            <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                {sectionInfo[currentSection]?.icon()}
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">{sectionInfo[currentSection]?.title}</div>
                            <div className="text-xs text-gray-400 truncate">{sectionInfo[currentSection]?.description}</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* Search Bar - Desktop only */}
                        <div className="relative group">
                            <input 
                                type="text" 
                                placeholder="Search anything..." 
                                className="w-64 h-9 bg-white/[0.05] border border-white/[0.08] rounded-lg pl-9 pr-4 text-sm text-gray-300 placeholder-gray-500 focus:outline-none focus:bg-white/[0.08] focus:border-white/[0.12] focus:ring-1 focus:ring-white/[0.12] transition-all"
                            />
                            <svg className="w-4 h-4 text-gray-500 group-focus-within:text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        {/* Notes Button - Desktop */}
                        <button 
                            onClick={() => setShowNotesModal(true)}
                            className="relative w-10 h-10 flex items-center justify-center rounded-xl bg-white/[0.05] hover:bg-white/[0.08] transition-colors text-gray-400 hover:text-white group active:scale-95 transform duration-200"
                        >
                            <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            {todos.filter(todo => !todo.completed).length > 0 && (
                                <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-amber-500 rounded-full ring-2 ring-gray-900 group-hover:ring-gray-800 text-[8px] font-bold text-white flex items-center justify-center">
                                    {todos.filter(todo => !todo.completed).length}
                                </div>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Notes and Todos Modal */}
            {showNotesModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4">
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowNotesModal(false)}></div>
                    <div className="relative bg-gray-900/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-2xl w-full max-w-2xl h-[85vh] sm:h-[80vh] flex flex-col overflow-hidden">
                        {/* Header */}
                        <div className="bg-white/[0.03] border-b border-white/[0.08] px-4 sm:px-6 py-4 flex-shrink-0">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/20 flex items-center justify-center">
                                        <svg className="w-4 h-4 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-white">Quick Notes & Tasks</h3>
                                </div>
                                <button 
                                    onClick={() => setShowNotesModal(false)}
                                    className="p-2 rounded-lg hover:bg-white/[0.05] text-gray-400 hover:text-white transition-colors"
                                >
                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        
                        {/* Tab Navigation */}
                        <div className="bg-white/[0.02] border-b border-white/[0.08] px-4 sm:px-6 py-3 flex-shrink-0">
                            <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                                <button 
                                    onClick={() => setActiveTab('notes')}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap flex-shrink-0 ${
                                        activeTab === 'notes' 
                                            ? 'bg-amber-500/20 text-amber-400' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
                                    }`}
                                >
                                    Personal ({notes.length})
                                </button>
                                <button 
                                    onClick={() => setActiveTab('global-notes')}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap flex-shrink-0 ${
                                        activeTab === 'global-notes' 
                                            ? 'bg-amber-500/20 text-amber-400' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
                                    }`}
                                >
                                    Global ({globalNotes.length})
                                </button>
                                <button 
                                    onClick={() => setActiveTab('todos')}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap flex-shrink-0 ${
                                        activeTab === 'todos' 
                                            ? 'bg-amber-500/20 text-amber-400' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
                                    }`}
                                >
                                    Tasks ({todos.filter(t => !t.completed).length})
                                </button>
                            </div>
                        </div>
                        
                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                            {loading ? (
                                <div className="flex items-center justify-center h-32">
                                    <div className="flex items-center gap-2">
                                        <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                                        <span className="text-gray-400 text-sm">Loading...</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Personal Notes Tab */}
                                    {activeTab === 'notes' && (
                                        <>
                                            {/* Add Note Form */}
                                            <div className="space-y-4 bg-white/[0.02] rounded-xl p-4 border border-white/[0.05]">
                                                <div className="space-y-3">
                                                    <textarea 
                                                        value={newNote}
                                                        onChange={(e) => setNewNote(e.target.value)}
                                                        placeholder="Write a personal note..."
                                                        className="w-full h-20 px-4 py-3 bg-white/[0.05] border border-white/[0.08] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 resize-none text-sm"
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' && e.ctrlKey) {
                                                                addNote();
                                                            }
                                                        }}
                                                    />
                                                    <div className="flex items-center justify-between">
                                                        <button 
                                                            onClick={addNote}
                                                            disabled={!newNote.trim()}
                                                            className="px-4 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 disabled:bg-white/[0.05] disabled:text-gray-500 text-amber-400 hover:text-amber-300 disabled:hover:text-gray-500 rounded-lg font-medium transition-all duration-200 border border-amber-500/30 disabled:border-white/[0.08] text-sm"
                                                        >
                                                            Add Note
                                                        </button>
                                                        <span className="text-xs text-gray-500">Ctrl+Enter</span>
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            {/* Notes List */}
                                            <div className="space-y-3">
                                                {notes.length === 0 ? (
                                                    <div className="text-center py-8">
                                                        <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                            <svg className="w-6 h-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </div>
                                                        <p className="text-gray-400 text-sm">No personal notes yet</p>
                                                    </div>
                                                ) : (
                                                    notes.map(note => (
                                                        <div key={note.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.05] hover:border-white/[0.08] transition-all duration-200 group">
                                                            {editingNote === note.id ? (
                                                                <div className="space-y-3">
                                                                    <textarea 
                                                                        value={editNoteContent}
                                                                        onChange={(e) => setEditNoteContent(e.target.value)}
                                                                        className="w-full h-16 px-3 py-2 bg-white/[0.05] border border-white/[0.08] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 resize-none text-sm"
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === 'Enter' && e.ctrlKey) {
                                                                                saveEditNote();
                                                                            }
                                                                            if (e.key === 'Escape') {
                                                                                cancelEdit();
                                                                            }
                                                                        }}
                                                                    />
                                                                    <div className="flex items-center gap-2">
                                                                        <button 
                                                                            onClick={saveEditNote}
                                                                            disabled={!editNoteContent.trim()}
                                                                            className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 disabled:bg-white/[0.05] disabled:text-gray-500 text-amber-400 hover:text-amber-300 disabled:hover:text-gray-500 rounded-lg font-medium transition-all duration-200 border border-amber-500/30 disabled:border-white/[0.08] text-sm"
                                                                        >
                                                                            Save
                                                                        </button>
                                                                        <button 
                                                                            onClick={cancelEdit}
                                                                            className="px-3 py-1.5 bg-white/[0.05] hover:bg-white/[0.08] text-gray-400 hover:text-white rounded-lg font-medium transition-all duration-200 border border-white/[0.08] text-sm"
                                                                        >
                                                                            Cancel
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-start justify-between gap-2">
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-white text-sm leading-relaxed whitespace-pre-wrap">{note.content}</p>
                                                                        <p className="text-xs text-gray-500 mt-1">
                                                                            {new Date(note.createdAt).toLocaleDateString()}
                                                                        </p>
                                                                    </div>
                                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200">
                                                                        <button 
                                                                            onClick={() => startEditNote(note)}
                                                                            className="p-1.5 rounded bg-white/[0.05] hover:bg-amber-500/20 text-gray-400 hover:text-amber-400 transition-all duration-200 flex-shrink-0"
                                                                        >
                                                                            <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                            </svg>
                                                                        </button>
                                                                        <button 
                                                                            onClick={() => deleteNote(note.id)}
                                                                            className="p-1.5 rounded bg-white/[0.05] hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all duration-200 flex-shrink-0"
                                                                        >
                                                                            <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                            </svg>
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </>
                                    )}

                                    {/* Global Notes Tab */}
                                    {activeTab === 'global-notes' && (
                                        <>
                                            {/* Add Global Note Form */}
                                            <div className="space-y-4 bg-white/[0.02] rounded-xl p-4 border border-white/[0.05]">
                                                <div className="space-y-4">
                                                    <textarea 
                                                        value={newGlobalNote}
                                                        onChange={(e) => setNewGlobalNote(e.target.value)}
                                                        placeholder="Write a note for everyone..."
                                                        className="w-full h-20 px-4 py-3 bg-white/[0.05] border border-white/[0.08] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 resize-none text-sm"
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' && e.ctrlKey) {
                                                                addGlobalNote();
                                                            }
                                                        }}
                                                    />
                                                    
                                                    {/* Project Tagging Section */}
                                                    <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs text-gray-400">Tag to Project (Optional)</span>
                                                        <button 
                                                            type="button"
                                                            onClick={() => setShowProjectSelector(!showProjectSelector)}
                                                            className="text-xs text-amber-400 hover:text-amber-300 transition-colors"
                                                        >
                                                            {showProjectSelector ? 'Hide' : 'Add Tag'}
                                                        </button>
                                                    </div>
                                                    
                                                    {showProjectSelector && (
                                                        <div className="space-y-2">
                                                            <select 
                                                                value={selectedProjectForNote}
                                                                onChange={(e) => setSelectedProjectForNote(e.target.value)}
                                                                className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.08] rounded-lg text-white focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm"
                                                            >
                                                                <option value="">No project tag</option>
                                                                {projects.map(project => (
                                                                    <option key={project.id} value={project.id}>
                                                                        {project.name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                            {selectedProjectForNote && (
                                                                <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                                                                    <svg className="w-4 h-4 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                                    </svg>
                                                                    <span className="text-xs text-amber-400">
                                                                        Tagged to: {projects.find(p => p.id === selectedProjectForNote)?.name}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                                
                                                <div className="flex items-center justify-between">
                                                    <button 
                                                        onClick={addGlobalNote}
                                                        disabled={!newGlobalNote.trim()}
                                                        className="px-4 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 disabled:bg-white/[0.05] disabled:text-gray-500 text-amber-400 hover:text-amber-300 disabled:hover:text-gray-500 rounded-lg font-medium transition-all duration-200 border border-amber-500/30 disabled:border-white/[0.08] text-sm"
                                                    >
                                                        Share Note
                                                    </button>
                                                    <span className="text-xs text-gray-500">Ctrl+Enter</span>
                                                </div>
                                            </div>
                                        </div>
                                            
                                            {/* Global Notes List */}
                                            <div className="space-y-3">
                                                {globalNotes.length === 0 ? (
                                                    <div className="text-center py-8">
                                                        <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                            <svg className="w-6 h-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                                            </svg>
                                                        </div>
                                                        <p className="text-gray-400 text-sm">No global notes yet</p>
                                                    </div>
                                                ) : (
                                                    globalNotes.map(note => (
                                                        <div key={note.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.05] hover:border-white/[0.08] transition-all duration-200 group">
                                                            {editingGlobalNote === note.id ? (
                                                                <div className="space-y-3">
                                                                    <textarea 
                                                                        value={editGlobalNoteContent}
                                                                        onChange={(e) => setEditGlobalNoteContent(e.target.value)}
                                                                        className="w-full h-16 px-3 py-2 bg-white/[0.05] border border-white/[0.08] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 resize-none text-sm"
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === 'Enter' && e.ctrlKey) {
                                                                                saveEditGlobalNote();
                                                                            }
                                                                            if (e.key === 'Escape') {
                                                                                cancelEdit();
                                                                            }
                                                                        }}
                                                                    />
                                                                    <div className="flex items-center gap-2">
                                                                        <button 
                                                                            onClick={saveEditGlobalNote}
                                                                            disabled={!editGlobalNoteContent.trim()}
                                                                            className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 disabled:bg-white/[0.05] disabled:text-gray-500 text-amber-400 hover:text-amber-300 disabled:hover:text-gray-500 rounded-lg font-medium transition-all duration-200 border border-amber-500/30 disabled:border-white/[0.08] text-sm"
                                                                        >
                                                                            Save
                                                                        </button>
                                                                        <button 
                                                                            onClick={cancelEdit}
                                                                            className="px-3 py-1.5 bg-white/[0.05] hover:bg-white/[0.08] text-gray-400 hover:text-white rounded-lg font-medium transition-all duration-200 border border-white/[0.08] text-sm"
                                                                        >
                                                                            Cancel
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div className="space-y-3">
                                                                    {/* Note Content */}
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-white text-sm leading-relaxed whitespace-pre-wrap break-words">{note.content}</p>
                                                                    </div>
                                                                    
                                                                    {/* Metadata Section */}
                                                                    <div className="space-y-2">
                                                                        {/* First row: Date and Author */}
                                                                        <div className="flex items-center justify-between gap-2">
                                                                            <div className="flex items-center gap-3 text-xs text-gray-400">
                                                                                <span className="flex items-center gap-1">
                                                                                    <svg className="w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                                                    </svg>
                                                                                    {new Date(note.createdAt).toLocaleDateString()}
                                                                                </span>
                                                                                <span className="flex items-center gap-1 text-amber-400 font-medium">
                                                                                    <svg className="w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                                                    </svg>
                                                                                    by {note.createdByName}
                                                                                </span>
                                                                            </div>
                                                                            
                                                                            {/* Action Buttons */}
                                                                            {(note.createdBy === auth.currentUser?.uid) && (
                                                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200">
                                                                                    <button 
                                                                                        onClick={() => startEditGlobalNote(note)}
                                                                                        className="p-1.5 rounded bg-white/[0.05] hover:bg-amber-500/20 text-gray-400 hover:text-amber-400 transition-all duration-200 flex-shrink-0"
                                                                                    >
                                                                                        <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                                        </svg>
                                                                                    </button>
                                                                                    <button 
                                                                                        onClick={() => deleteGlobalNote(note.id)}
                                                                                        className="p-1.5 rounded bg-white/[0.05] hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all duration-200 flex-shrink-0"
                                                                                    >
                                                                                        <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                                        </svg>
                                                                                    </button>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        
                                                                        {/* Second row: Project Tag (if exists) */}
                                                                        {note.projectName && (
                                                                            <div className="flex items-center gap-1 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg w-fit">
                                                                                <svg className="w-3 h-3 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                                                </svg>
                                                                                <span className="text-xs text-indigo-400 font-medium">
                                                                                    {note.projectName}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </>
                                    )}
                                    
                                    {/* Todos Tab */}
                                    {activeTab === 'todos' && (
                                        <>
                                            {/* Add Todo Form */}
                                            <div className="space-y-4 bg-white/[0.02] rounded-xl p-4 border border-white/[0.05]">
                                                <div className="flex gap-3">
                                                    <input 
                                                        type="text"
                                                        value={newTodo}
                                                        onChange={(e) => setNewTodo(e.target.value)}
                                                        placeholder="Add a new task..."
                                                        className="flex-1 px-4 py-3 bg-white/[0.05] border border-white/[0.08] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm"
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') {
                                                                addTodo();
                                                            }
                                                        }}
                                                    />
                                                    <button 
                                                        onClick={addTodo}
                                                        disabled={!newTodo.trim()}
                                                        className="px-4 py-3 bg-amber-500/20 hover:bg-amber-500/30 disabled:bg-white/[0.05] disabled:text-gray-500 text-amber-400 hover:text-amber-300 disabled:hover:text-gray-500 rounded-lg font-medium transition-all duration-200 border border-amber-500/30 disabled:border-white/[0.08] text-sm"
                                                    >
                                                        Add
                                                    </button>
                                                </div>
                                            </div>
                                            
                                            {/* Todos List */}
                                            <div className="space-y-3">
                                                {todos.length === 0 ? (
                                                    <div className="text-center py-8">
                                                        <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                            <svg className="w-6 h-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                                            </svg>
                                                        </div>
                                                        <p className="text-gray-400 text-sm">No tasks yet</p>
                                                    </div>
                                                ) : (
                                                    todos.map(todo => (
                                                        <div key={todo.id} className={`p-4 rounded-xl border transition-all duration-200 group ${
                                                            todo.completed 
                                                                ? 'bg-green-500/10 border-green-500/20' 
                                                                : 'bg-white/[0.03] border-white/[0.05] hover:border-white/[0.08]'
                                                        }`}>
                                                            {editingTodo === todo.id ? (
                                                                <div className="space-y-3">
                                                                    <div className="flex gap-2">
                                                                        <input 
                                                                            type="text"
                                                                            value={editTodoContent}
                                                                            onChange={(e) => setEditTodoContent(e.target.value)}
                                                                            className="flex-1 px-3 py-2 bg-white/[0.05] border border-white/[0.08] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm"
                                                                            onKeyDown={(e) => {
                                                                                if (e.key === 'Enter') {
                                                                                    saveEditTodo();
                                                                                }
                                                                                if (e.key === 'Escape') {
                                                                                    cancelEdit();
                                                                                }
                                                                            }}
                                                                        />
                                                                        <button 
                                                                            onClick={() => toggleTodo(todo.id, todo.completed)}
                                                                            className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all duration-200 flex-shrink-0 mt-0.5 ${
                                                                                todo.completed 
                                                                                    ? 'bg-green-500 border-green-500' 
                                                                                    : 'border-white/[0.2] hover:border-amber-500/50'
                                                                            }`}
                                                                        >
                                                                            {todo.completed && (
                                                                                <svg className="w-2.5 h-2.5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                                                                </svg>
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                    <div className="flex items-center gap-2">
                                                                        <button 
                                                                            onClick={saveEditTodo}
                                                                            disabled={!editTodoContent.trim()}
                                                                            className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 disabled:bg-white/[0.05] disabled:text-gray-500 text-amber-400 hover:text-amber-300 disabled:hover:text-gray-500 rounded-lg font-medium transition-all duration-200 border border-amber-500/30 disabled:border-white/[0.08] text-sm"
                                                                        >
                                                                            Save
                                                                        </button>
                                                                        <button 
                                                                            onClick={cancelEdit}
                                                                            className="px-3 py-1.5 bg-white/[0.05] hover:bg-white/[0.08] text-gray-400 hover:text-white rounded-lg font-medium transition-all duration-200 border border-white/[0.08] text-sm"
                                                                        >
                                                                            Cancel
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-start gap-2">
                                                                    <button 
                                                                        onClick={() => toggleTodo(todo.id, todo.completed)}
                                                                        className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all duration-200 flex-shrink-0 mt-0.5 ${
                                                                            todo.completed 
                                                                                ? 'bg-green-500 border-green-500' 
                                                                                : 'border-white/[0.2] hover:border-amber-500/50'
                                                                        }`}
                                                                    >
                                                                        {todo.completed && (
                                                                            <svg className="w-2.5 h-2.5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                                                            </svg>
                                                                        )}
                                                                    </button>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className={`text-sm leading-relaxed ${
                                                                            todo.completed 
                                                                                ? 'text-green-400 line-through' 
                                                                                : 'text-white'
                                                                        }`}>
                                                                            {todo.content}
                                                                        </p>
                                                                        {todo.completed && (
                                                                            <p className="text-xs text-green-400 font-medium mt-1 animate-pulse">
                                                                                ✓ Completed
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200">
                                                                        <button 
                                                                            onClick={() => startEditTodo(todo)}
                                                                            className="p-1.5 rounded bg-white/[0.05] hover:bg-amber-500/20 text-gray-400 hover:text-amber-400 transition-all duration-200 flex-shrink-0"
                                                                        >
                                                                            <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                            </svg>
                                                                        </button>
                                                                        <button 
                                                                            onClick={() => deleteTodo(todo.id)}
                                                                            className="p-1.5 rounded bg-white/[0.05] hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all duration-200 flex-shrink-0"
                                                                        >
                                                                            <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                            </svg>
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default TopNav; 