import { h } from 'preact';
import { useState, useEffect, useCallback, useRef } from 'preact/hooks';
import { db } from '../../../services/firebase.js';
import { collection, getDocs, doc, updateDoc, deleteDoc, addDoc, query, where, getDoc, onSnapshot } from 'firebase/firestore';
import { useToast } from '../../Toast.jsx';
import { getProjectFiles, uploadProjectFile, deleteProjectFile } from '../../../services/supabase.js';
import { deleteTask } from '../../../services/firebase.js';
import { renderTextWithLinks } from '../../../utils/linkRenderer.jsx';

// Project Creation Offcanvas Component
const ProjectOffcanvas = ({ onClose, showToast, teamMembers }) => {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        start_date: '',
        deadline: '',
        project_lead: '',
        team_members: []
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleTeamMembersChange = (e) => {
        const selectedOptions = Array.from(e.target.selectedOptions).map(option => option.value);
        console.log('Selected team members:', selectedOptions);
        setFormData(prev => ({ ...prev, team_members: selectedOptions }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        
        try {
            const projectData = {
                ...formData,
                status: 'active',
                createdAt: new Date().toISOString()
            };
            
            console.log('Submitting project data:', projectData);
            
            // Create project in Firestore
            const projectRef = await addDoc(collection(db, 'projects'), projectData);
            
            console.log('Project created with ID:', projectRef.id);
            
            showToast('Project created successfully!', 'success');
            onClose();
            
            // Trigger data refresh
            window.dispatchEvent(new CustomEvent('dataChanged'));
        } catch (error) {
            console.error('Error creating project:', error);
            showToast('Failed to create project. Please try again.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div class="fixed inset-0 z-50 overflow-hidden">
            {/* Backdrop */}
            <div 
                class="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity"
                onClick={onClose}
            ></div>
            
            {/* Offcanvas */}
            <div class="absolute right-0 top-10 h-[calc(100vh-4rem)] w-full max-w-md bg-gray-900/95 backdrop-blur-xl border-l border-white/[0.08] shadow-2xl transform transition-transform duration-300 ease-out z-50">
                <div class="h-full flex flex-col">
                    {/* Header */}
                    <div class="flex items-center justify-between p-6 border-b border-white/[0.08] flex-shrink-0 bg-gradient-to-r from-gray-900/50 to-gray-800/30">
                        <div>
                            <h2 class="text-xl font-semibold text-white">Create New Project</h2>
                            <p class="text-sm text-gray-400 mt-1">Add a new project to your workspace</p>
                        </div>
                        <button
                            onClick={onClose}
                            class="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors flex items-center justify-center text-gray-400 hover:text-white"
                        >
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Form */}
                    <div class="flex-1 p-6 overflow-y-auto bg-gradient-to-b from-gray-900/50 to-gray-800/30">
                        <form onSubmit={handleSubmit} class="space-y-6">
                            {/* Project Name */}
                            <div class="space-y-2">
                                <label class="block text-sm font-medium text-white">Project Name *</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => handleInputChange('name', e.target.value)}
                                    class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                    placeholder="Enter project name"
                                    required
                                />
                            </div>

                            {/* Description */}
                            <div class="space-y-2">
                                <label class="block text-sm font-medium text-white">Description</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => handleInputChange('description', e.target.value)}
                                    rows="3"
                                    class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all resize-none backdrop-blur-sm"
                                    placeholder="Enter project description"
                                />
                            </div>

                            {/* Start Date */}
                            <div class="space-y-2">
                                <label class="block text-sm font-medium text-white">Start Date</label>
                                <input
                                    type="date"
                                    value={formData.start_date}
                                    onChange={(e) => handleInputChange('start_date', e.target.value)}
                                    class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                />
                            </div>

                            {/* Due Date */}
                            <div class="space-y-2">
                                <label class="block text-sm font-medium text-white">Due Date</label>
                                <input
                                    type="date"
                                    value={formData.deadline}
                                    onChange={(e) => handleInputChange('deadline', e.target.value)}
                                    class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                />
                            </div>

                            {/* Project Lead */}
                            <div class="space-y-2">
                                <label class="block text-sm font-medium text-white">Project Lead</label>
                                <select
                                    value={formData.project_lead}
                                    onChange={(e) => handleInputChange('project_lead', e.target.value)}
                                    class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                >
                                    <option value="" class="bg-gray-800">Select project lead</option>
                                    {teamMembers.map(member => (
                                        <option key={member.id} value={member.id} class="bg-gray-800">
                                            {member.name} ({member.role})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Team Members */}
                            <div class="space-y-2">
                                <label class="block text-sm font-medium text-white">Team Members</label>
                                <select
                                    name="team_members"
                                    multiple
                                    size="3"
                                    onChange={handleTeamMembersChange}
                                    class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                >
                                    {teamMembers.map(member => (
                                        <option key={member.id} value={member.id} class="bg-gray-800">
                                            {member.name} • {member.role}
                                        </option>
                                    ))}
                                </select>
                                <p class="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple team members</p>
                            </div>
                        </form>
                    </div>

                    {/* Footer */}
                    <div class="p-6 border-t border-white/[0.08] flex-shrink-0 bg-gradient-to-r from-gray-900/50 to-gray-800/30">
                        <div class="flex gap-3">
                            <button
                                onClick={onClose}
                                class="flex-1 px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] text-white transition-colors font-medium backdrop-blur-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={isSubmitting}
                                class="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white transition-all font-medium shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mx-auto"></div>
                                ) : (
                                    'Create Project'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ProjectList Component
const ProjectList = ({ projects, teamMembers, onProjectClick, onShowProjectModal, showToast }) => {
    const [projectTaskCounts, setProjectTaskCounts] = useState({});
    const [projectCompletedCounts, setProjectCompletedCounts] = useState({});
    const [deletingProjects, setDeletingProjects] = useState(new Set());
    const [showSuccessAlert, setShowSuccessAlert] = useState(false);
    const [deletedProjectName, setDeletedProjectName] = useState('');

    // Fetch task counts for all projects
    useEffect(() => {
        const fetchTaskCounts = async () => {
            try {
                const taskCounts = {};
                const completedCounts = {};
                for (const project of projects) {
                    const tasksRef = collection(db, 'tasks');
                    const q = query(tasksRef, where('projectId', '==', project.id));
                    const querySnapshot = await getDocs(q);
                    taskCounts[project.id] = querySnapshot.docs.length;
                    completedCounts[project.id] = querySnapshot.docs.filter(docSnap => {
                        const status = docSnap.data().status;
                        return status === 'done' || status === 'completed' || status === 'DONE' || status === 'Done';
                    }).length;
                }
                setProjectTaskCounts(taskCounts);
                setProjectCompletedCounts(completedCounts);
            } catch (error) {
                console.error('Error fetching task counts:', error);
            }
        };

        if (projects.length > 0) {
            fetchTaskCounts();
        }
    }, [projects]);

    const getMemberById = (id) => {
        return teamMembers.find(m => m.id === id);
    };

    const getProjectStatusBadge = (status) => {
        const statusConfig = {
            completed: { bg: 'bg-gradient-to-r from-emerald-500/20 to-emerald-600/20', text: 'text-emerald-300', border: 'border-emerald-500/30', label: 'Completed' },
            active: { bg: 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20', text: 'text-indigo-300', border: 'border-indigo-500/30', label: 'Active' },
            in_progress: { bg: 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20', text: 'text-blue-300', border: 'border-blue-500/30', label: 'In Progress' },
            on_hold: { bg: 'bg-gradient-to-r from-amber-500/20 to-orange-500/20', text: 'text-amber-300', border: 'border-amber-500/30', label: 'On Hold' }
        };
        
        const config = statusConfig[status] || statusConfig.active;
        return (
            <span class={`px-3 py-1.5 rounded-xl text-xs font-bold ${config.bg} ${config.text} border ${config.border} backdrop-blur-sm shadow-sm`}>
                {config.label}
            </span>
        );
    };

    const getDaysLeft = (deadline) => {
        if (!deadline) return 'No deadline';
        const now = new Date();
        const due = new Date(deadline);
        const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
        if (diff < 0) return 'Overdue';
        if (diff === 0) return 'Today';
        if (diff === 1) return '1d left';
        return `${diff}d left`;
    };

    const calculateProjectProgress = (project) => {
        const total = projectTaskCounts[project.id] || 0;
        const completed = projectCompletedCounts[project.id] || 0;
        if (total === 0) return 0;
        return Math.round((completed / total) * 100);
    };

    const getTaskCount = (project) => {
        // Return actual task count from fetched data
        return projectTaskCounts[project.id] || 0;
    };

    const handleDeleteProject = async (e, projectId, projectName) => {
        e.stopPropagation();
        if (!confirm(`Are you sure you want to delete "${projectName}"? This will also delete all tasks and files associated with this project.`)) return;
        
        // Add project to deleting set
        setDeletingProjects(prev => new Set(prev).add(projectId));
        
        try {
            // Show loading state
            showToast('Deleting project and associated data...', 'info');
            
            // 1. Delete all tasks associated with this project
            const tasksRef = collection(db, 'tasks');
            const tasksQuery = query(tasksRef, where('projectId', '==', projectId));
            const tasksSnapshot = await getDocs(tasksQuery);
            
            const taskDeletionPromises = tasksSnapshot.docs.map(doc => deleteDoc(doc.ref));
            await Promise.all(taskDeletionPromises);
            
            // 2. Delete all files associated with this project from Supabase
            try {
                const projectFiles = await getProjectFiles(projectId);
                const fileDeletionPromises = projectFiles.map(file => 
                    deleteProjectFile(file.id, file.fileName, projectId, file.storagePath)
                );
                await Promise.all(fileDeletionPromises);
            } catch (fileError) {
                console.warn('Error deleting files:', fileError);
                // Continue with project deletion even if file deletion fails
            }
            
            // 3. Delete the project itself
            await deleteDoc(doc(db, 'projects', projectId));
            
            // Show success alert popup
            setDeletedProjectName(projectName);
            setShowSuccessAlert(true);
            
            // Trigger a refresh by dispatching a custom event
            window.dispatchEvent(new CustomEvent('dataChanged'));
        } catch (error) {
            console.error('Error deleting project:', error);
            showToast('Error deleting project. Please try again.', 'error');
        } finally {
            // Remove project from deleting set
            setDeletingProjects(prev => {
                const newSet = new Set(prev);
                newSet.delete(projectId);
                return newSet;
            });
        }
    };

    const renderTeamAvatars = (project) => {
        const teamMembers = (project.team_members || []).slice(0, 3);
        return teamMembers.map(memberId => {
            const member = getMemberById(memberId);
            if (!member) return null;
            
            const color = member.role === 'admin' ? 'indigo' : member.role === 'member' ? 'emerald' : 'purple';
            const initials = (member.name || '?').split(' ').map(n => n[0]).join('').toUpperCase();
            
            return (
                <div class={`w-6 h-6 rounded-lg bg-gradient-to-br from-${color}-500/20 to-${color}-600/20 border border-white/[0.1] flex items-center justify-center text-xs font-medium text-${color}-300`}>
                    {initials}
                </div>
            );
        });
    };

    return (
        <div class=" space-y-6">
            {/* Header Section */}
            <div class="bg-white/[0.02] rounded-xl border border-white/[0.05] p-4 lg:p-6">
                {/* Main Header */}
                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6 mb-4 lg:mb-0">
                    {/* Left Section */}
                    <div class="flex items-start lg:items-center gap-4">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                                <svg class="w-5 h-5 lg:w-6 lg:h-6 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                </svg>
                            </div>
                            <div class="flex flex-col">
                                <div class="flex items-center gap-3">
                                    <h1 class="text-xl lg:text-2xl font-bold text-white">Projects</h1>
                                    <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                                        {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
                                    </span>
                                </div>
                                <p class="text-gray-400 mt-1 text-sm">Manage your projects and track progress</p>
                            </div>
                        </div>
                    </div>

                    {/* Right Section */}
                    <div class="flex items-center gap-3">
                        {/* Search - Mobile Only */}
                        <div class="lg:hidden relative flex-1 max-w-xs">
                            <input 
                                type="text" 
                                placeholder="Search projects..." 
                                class="w-full h-10 px-4 pl-10 rounded-xl bg-white/[0.05] border border-white/[0.08] focus:border-indigo-500 text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
                            />
                            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>

                        {/* Action Buttons */}
                        <div class="flex items-center gap-2">
                            {/* Sort Button */}
                            <button class="h-10 w-10 lg:w-auto lg:px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] transition-all duration-200 flex items-center justify-center gap-2 group">
                                <svg class="w-4 h-4 text-gray-400 group-hover:text-white transition-colors" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                                </svg>
                                <span class="hidden lg:inline text-sm font-medium text-gray-400 group-hover:text-white transition-colors">Sort</span>
                            </button>

                            {/* New Project Button */}
                            <button
                                onClick={onShowProjectModal}
                                class="h-10 px-4 lg:px-6 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
                            >
                                <svg class="w-4 h-4 lg:w-5 lg:h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                <span class="hidden sm:inline">New Project</span>
                                <span class="sm:hidden">New</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Project Count - Only show on mobile */}
                <div class="lg:hidden flex items-center justify-between pt-3 border-t border-white/[0.05]">
                    <div class="flex items-center gap-2">
                        <div class="w-2 h-2 rounded-full bg-indigo-500"></div>
                        <span class="text-sm text-gray-400">Active projects</span>
                    </div>
                    <span class="text-sm font-semibold text-white">{projects.filter(project => project.status === 'active' || project.status === 'in_progress').length} active</span>
                </div>
            </div>

            {/* Projects Grid */}
            {projects.length === 0 ? (
                <div class="text-center py-16">
                    <div class="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-white/[0.08] flex items-center justify-center backdrop-blur-sm">
                        <svg class="w-10 h-10 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                    </div>
                    <h3 class="text-2xl font-semibold text-white mb-3">No projects yet</h3>
                    <p class="text-gray-400 mb-8 max-w-md mx-auto">Create your first project to get started with task management, team collaboration, and progress tracking.</p>
                    <button
                        onClick={onShowProjectModal}
                        class="px-8 py-4 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl font-medium transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-indigo-500/25 backdrop-blur-sm"
                    >
                        Create Your First Project
                    </button>
                </div>
            ) : (
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map((project) => {
                        const progress = calculateProjectProgress(project);
                        const projectLead = getMemberById(project.project_lead);
                        const taskCount = getTaskCount(project);
                        const daysLeft = getDaysLeft(project.deadline);
                        
                        return (
                            <div
                                key={project.id}
                                onClick={() => onProjectClick(project.id)}
                                class="group cursor-pointer"
                            >
                                <div class="relative bg-white/[0.03] border border-white/[0.08] rounded-xl p-5 hover:bg-white/[0.06] hover:border-white/[0.15] transition-all duration-300 h-full flex flex-col">
                                    {/* Header */}
                                    <div class="flex items-start justify-between mb-4">
                                        <div class="flex items-center gap-2">
                                            {getProjectStatusBadge(project.status)}
                                        </div>
                                        <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                            <button 
                                                onClick={(e) => handleDeleteProject(e, project.id, project.name)}
                                                disabled={deletingProjects.has(project.id)}
                                                class={`w-7 h-7 rounded-lg transition-all duration-200 flex items-center justify-center ${
                                                    deletingProjects.has(project.id)
                                                        ? 'bg-gray-500/20 cursor-not-allowed'
                                                        : 'bg-red-500/10 hover:bg-red-500/20'
                                                }`}
                                            >
                                                {deletingProjects.has(project.id) ? (
                                                    <div class="animate-spin rounded-full h-3 w-3 border-b-2 border-red-400"></div>
                                                ) : (
                                                    <svg class="w-3.5 h-3.5 text-red-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Project Title */}
                                    <h3 class="text-lg font-semibold text-white mb-2 group-hover:text-indigo-300 transition-colors duration-200">
                                        {project.name}
                                    </h3>

                                    {/* Description */}
                                    <p class="text-gray-400 text-sm leading-relaxed mb-4 flex-1">
                                        {project.description || 'No description provided'}
                                    </p>

                                    {/* Progress Bar */}
                                    <div class="mb-4">
                                        <div class="flex items-center justify-between mb-2">
                                            <span class="text-xs text-gray-400 font-medium">Progress</span>
                                            <span class="text-xs font-semibold text-white">{progress}%</span>
                                        </div>
                                        <div class="h-2 bg-white/[0.05] rounded-full overflow-hidden">
                                            <div 
                                                class="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500"
                                                style={{ width: `${progress}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Project Lead */}
                                    {projectLead && (
                                        <div class="flex items-center gap-3 mb-4 p-3 bg-white/[0.02] rounded-lg border border-white/[0.05]">
                                            <div class="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-xs font-semibold text-indigo-300">
                                                {projectLead.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                            </div>
                                            <div class="flex-1 min-w-0">
                                                <p class="text-sm font-medium text-white truncate">{projectLead.name}</p>
                                                <p class="text-xs text-gray-400">Project Lead</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Footer Stats */}
                                    <div class="flex items-center justify-between pt-3 border-t border-white/[0.05]">
                                        <div class="flex items-center gap-3">
                                            <div class="flex items-center gap-1.5 text-gray-400">
                                                <svg class="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                                </svg>
                                                <span class="text-xs font-medium">{taskCount}</span>
                                            </div>
                                            <div class="flex items-center gap-1.5 text-gray-400">
                                                <svg class="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span class="text-xs font-medium">{daysLeft}</span>
                                            </div>
                                        </div>
                                        
                                        {/* Team Avatars */}
                                        <div class="flex -space-x-2">
                                            {renderTeamAvatars(project)}
                                            {(project.team_members || []).length > 3 && (
                                                <div class="w-6 h-6 rounded-lg bg-gray-500/20 border border-white/[0.1] flex items-center justify-center">
                                                    <span class="text-xs font-medium text-gray-400">+{(project.team_members || []).length - 3}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Success Alert Popup */}
            {showSuccessAlert && (
                <div class="fixed inset-0 z-50 overflow-hidden">
                    {/* Backdrop */}
                    <div 
                        class="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity"
                        onClick={() => setShowSuccessAlert(false)}
                    ></div>
                    
                    {/* Alert Modal */}
                    <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-md">
                        <div class="bg-gradient-to-br from-emerald-500/10 to-emerald-600/10 backdrop-blur-xl border border-emerald-500/30 rounded-2xl p-6 shadow-2xl shadow-emerald-500/20">
                            {/* Success Icon */}
                            <div class="flex items-center justify-center mb-4">
                                <div class="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg">
                                    <svg class="w-8 h-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                            </div>
                            
                            {/* Alert Content */}
                            <div class="text-center">
                                <h3 class="text-xl font-bold text-white mb-2">Project Deleted Successfully!</h3>
                                <p class="text-gray-300 mb-6">
                                    <span class="font-semibold text-emerald-300">"{deletedProjectName}"</span> and all associated tasks and files have been permanently deleted.
                                </p>
                                
                                {/* Action Buttons */}
                                <div class="flex gap-3">
                                    <button
                                        onClick={() => setShowSuccessAlert(false)}
                                        class="flex-1 px-4 py-3 rounded-xl bg-white/[0.1] hover:bg-white/[0.15] text-white font-medium transition-all duration-200 backdrop-blur-sm border border-white/[0.2] hover:border-white/[0.3]"
                                    >
                                        Continue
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

// ProjectDetail Component
const ProjectDetail = ({ projectId, onBack, onShowTaskModal, onShowFileModal }) => {
    const [project, setProject] = useState(null);
    const [teamMembers, setTeamMembers] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('kanban');
    const { show: showToast } = useToast();
    const [files, setFiles] = useState([]);
    const [filesLoading, setFilesLoading] = useState(false);
    const [showTaskOffcanvas, setShowTaskOffcanvas] = useState(false);
    const [uploadingFiles, setUploadingFiles] = useState(new Set());
    const [recentlyUploadedFiles, setRecentlyUploadedFiles] = useState(new Set());
    const showToastRef = useRef();
    const [editingTask, setEditingTask] = useState(null);
    const [projectNotes, setProjectNotes] = useState([]);
    const [notesLoading, setNotesLoading] = useState(false);
    const [showExtendedKanban, setShowExtendedKanban] = useState(false);

    useEffect(() => {
        let projectUnsubscribe = null;
        let tasksUnsubscribe = null;
        let teamMembersUnsubscribe = null;

        const setupRealTimeListeners = () => {
            setLoading(true);
            
            // Real-time listener for project data
            const projectRef = doc(db, 'projects', projectId);
            projectUnsubscribe = onSnapshot(projectRef, (doc) => {
                if (doc.exists()) {
                    const projectData = { id: doc.id, ...doc.data() };
                    setProject(projectData);
                } else {
                    showToast('Project not found', 'error');
                }
            }, (error) => {
                console.error('Error listening to project:', error);
                showToast('Error loading project details', 'error');
            });

            // Real-time listener for project tasks
            const tasksRef = collection(db, 'tasks');
            const tasksQuery = query(tasksRef, where('projectId', '==', projectId));
            tasksUnsubscribe = onSnapshot(tasksQuery, (snapshot) => {
                const projectTasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setTasks(projectTasks);
            }, (error) => {
                console.error('Error listening to tasks:', error);
            });

            // Real-time listener for team members
            const usersRef = collection(db, 'users');
            teamMembersUnsubscribe = onSnapshot(usersRef, (snapshot) => {
                const members = snapshot.docs.map(doc => {
                    const d = doc.data();
                    return {
                        id: doc.id,
                        name: d.displayName || d.email?.split('@')[0] || 'User',
                        email: d.email,
                        role: d.role
                    };
                });
                setTeamMembers(members);
            }, (error) => {
                console.error('Error listening to team members:', error);
            });

            setLoading(false);
        };

        setupRealTimeListeners();

        return () => {
            if (projectUnsubscribe) projectUnsubscribe();
            if (tasksUnsubscribe) tasksUnsubscribe();
            if (teamMembersUnsubscribe) teamMembersUnsubscribe();
        };
    }, [projectId]);

    const fetchFiles = async () => {
        setFilesLoading(true);
        try {
            const projectFiles = await getProjectFiles(projectId);
            setFiles(projectFiles);
        } catch (error) {
            showToast('Error loading project files', 'error');
        } finally {
            setFilesLoading(false);
        }
    };

    const fetchProjectNotes = () => {
        setNotesLoading(true);
        
        // Real-time listener for project notes
        const globalNotesRef = collection(db, 'globalNotes');
        const notesQuery = query(globalNotesRef, where('projectId', '==', projectId));
        
        const notesUnsubscribe = onSnapshot(notesQuery, (snapshot) => {
            const projectTaggedNotes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setProjectNotes(projectTaggedNotes);
            setNotesLoading(false);
        }, (error) => {
            console.error('Error listening to project notes:', error);
            showToast('Error loading project notes', 'error');
            setNotesLoading(false);
        });

        return notesUnsubscribe;
    };

    useEffect(() => {
        let notesUnsubscribe = null;
        
        fetchFiles();
        notesUnsubscribe = fetchProjectNotes();
        
        return () => {
            if (notesUnsubscribe) {
                notesUnsubscribe();
            }
        };
    }, [projectId]);

    // Set the showToast ref
    useEffect(() => {
        showToastRef.current = showToast;
    }, [showToast]);



    const fetchProject = async (id) => {
        const projectRef = doc(db, 'projects', id);
        const projectSnap = await getDoc(projectRef);
        if (projectSnap.exists()) {
            return { id: projectSnap.id, ...projectSnap.data() };
        }
        throw new Error('Project not found');
    };

    const fetchTeamMembers = async () => {
        const usersRef = collection(db, 'users');
        const querySnapshot = await getDocs(usersRef);
        return querySnapshot.docs.map(doc => {
            const d = doc.data();
            return {
                id: doc.id,
                name: d.displayName || d.email?.split('@')[0] || 'User',
                email: d.email,
                role: d.role
            };
        });
    };

    const fetchTasks = async (projectId) => {
        try {
            const tasksRef = collection(db, 'tasks');
            const q = query(tasksRef, where('projectId', '==', projectId));
            const querySnapshot = await getDocs(q);
            return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error fetching tasks:', error);
            return [];
        }
    };

    const getMemberById = (id) => {
        return teamMembers.find(m => m.id === id);
    };

    const getDaysLeft = (deadline) => {
        if (!deadline) return 'No deadline';
        const now = new Date();
        const due = new Date(deadline);
        const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
        if (diff < 0) return 'Overdue';
        if (diff === 0) return 'Today';
        if (diff === 1) return '1d left';
        return `${diff}d left`;
    };

    const getTaskCounts = () => {
        const todoCount = tasks.filter(task => task.status === 'todo' || task.status === 'Todo').length;
        const inProgressCount = tasks.filter(task => task.status === 'in_progress' || task.status === 'In Progress').length;
        const completedCount = tasks.filter(task => task.status === 'done' || task.status === 'Done').length;
        return { todoCount, inProgressCount, completedCount };
    };

    const calculateDynamicProgress = () => {
        const totalTasks = tasks.length;
        if (totalTasks === 0) return 0;
        
        const completedTasks = tasks.filter(task => 
            task.status === 'done' || task.status === 'Done'
        ).length;
        
        return Math.round((completedTasks / totalTasks) * 100);
    };

    const getTasksByStatus = (status) => {
        return tasks.filter(task => {
            if (status === 'todo') return task.status === 'todo' || task.status === 'Todo';
            if (status === 'in_progress') return task.status === 'in_progress' || task.status === 'In Progress';
            if (status === 'done') return task.status === 'done' || task.status === 'Done';
            return false;
        });
    };

    const formatTaskStatus = (status) => {
        const statusMap = {
            'todo': 'To Do',
            'Todo': 'To Do',
            'in_progress': 'In Progress',
            'In Progress': 'In Progress',
            'done': 'Done',
            'Done': 'Done'
        };
        return statusMap[status] || status;
    };

    const getPriorityColor = (priority) => {
        const colors = {
            'high': 'bg-red-400',
            'medium': 'bg-amber-400',
            'low': 'bg-emerald-400'
        };
        return colors[priority] || 'bg-amber-400';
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

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const getFileTypeInfo = (fileName, fileType) => {
        const extension = fileName.split('.').pop()?.toLowerCase() || 'file';
        
        const fileTypes = {
            // Images
            'jpg': { color: 'emerald', extension: 'JPG', icon: '📷' },
            'jpeg': { color: 'emerald', extension: 'JPEG', icon: '📷' },
            'png': { color: 'emerald', extension: 'PNG', icon: '📷' },
            'gif': { color: 'emerald', extension: 'GIF', icon: '📷' },
            
            // Documents
            'pdf': { color: 'red', extension: 'PDF', icon: '📄' },
            'doc': { color: 'blue', extension: 'DOC', icon: '📝' },
            'docx': { color: 'blue', extension: 'DOCX', icon: '📝' },
            'xls': { color: 'green', extension: 'XLS', icon: '📊' },
            'xlsx': { color: 'green', extension: 'XLSX', icon: '📊' },
            'txt': { color: 'gray', extension: 'TXT', icon: '📄' },
        };
        
        return fileTypes[extension] || { 
            color: 'indigo', 
            extension: extension.toUpperCase(), 
            icon: '📄' 
        };
    };

    const formatUploadDate = (dateString) => {
        const date = new Date(dateString);
        const today = new Date();
        const diffTime = today - date;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays <= 7) return `${diffDays} days ago`;
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const handleFilePreview = (file) => {
        const fileExtension = file.fileName.split('.').pop()?.toLowerCase();
        
        // For images, open in a new tab
        if (['jpg', 'jpeg', 'png', 'gif'].includes(fileExtension)) {
            window.open(file.downloadURL, '_blank');
        }
        // For PDFs, open in a new tab
        else if (fileExtension === 'pdf') {
            window.open(file.downloadURL, '_blank');
        }
        // For other files, download them
        else {
            const link = document.createElement('a');
            link.href = file.downloadURL;
            link.download = file.fileName;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleCreateTask = async (taskData) => {
        try {
            const taskRef = collection(db, 'tasks');
            const newTask = {
                ...taskData,
                projectId,
                createdAt: new Date().toISOString(),
                status: taskData.status || 'todo'
            };
            await addDoc(taskRef, newTask);
            setTasks([...tasks, { id: taskRef.id, ...newTask }]);
            setShowTaskOffcanvas(false);
            showToast('Task created successfully!', 'success');
        } catch (error) {
            console.error('Error creating task:', error);
            showToast('Error creating task', 'error');
        }
    };

    const handleFileUpload = async () => {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.multiple = true;
        fileInput.accept = '.pdf,.jpg,.jpeg,.png,.gif,.doc,.docx,.xls,.xlsx,.txt';
        
        fileInput.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files);
            
            for (const file of files) {
                // Add file to uploading set
                setUploadingFiles(prev => new Set(prev).add(file.name));
                
                try {
                    await uploadProjectFile(file, projectId);
                    // Show success toast
                    if (showToastRef.current) {
                        showToastRef.current(`${file.name} uploaded successfully!`, 'success');
                    }
                    
                    // Add to recently uploaded files for a brief period
                    setRecentlyUploadedFiles(prev => new Set(prev).add(file.name));
                    setTimeout(() => {
                        setRecentlyUploadedFiles(prev => {
                            const newSet = new Set(prev);
                            newSet.delete(file.name);
                            return newSet;
                        });
                    }, 2000); // Show for 2 seconds after upload
                    
                } catch (error) {
                    console.error('Error uploading file:', error);
                    if (error.message.includes('Supabase client not initialized')) {
                        if (showToastRef.current) {
                            showToastRef.current('File upload not configured. Please set up Supabase credentials.', 'error');
                        }
                    } else {
                        if (showToastRef.current) {
                            showToastRef.current(`Failed to upload ${file.name}`, 'error');
                        }
                    }
                } finally {
                    // Remove file from uploading set
                    setUploadingFiles(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(file.name);
                        return newSet;
                    });
                }
            }
            
            // Refresh files after upload
            await fetchFiles();
        });
        
        fileInput.click();
    };

    // Handle bottom nav visibility on mobile when offcanvas is open
    useEffect(() => {
        const bottomNav = document.querySelector('.bottom-nav');
        
        if (showTaskOffcanvas && bottomNav) {
            // Hide bottom nav on mobile when offcanvas is open
            bottomNav.style.transform = 'translateY(100%)';
            bottomNav.style.opacity = '0';
            bottomNav.style.transition = 'transform 0.3s ease-out, opacity 0.3s ease-out';
        } else if (bottomNav) {
            // Show bottom nav when offcanvas is closed
            bottomNav.style.transform = 'translateY(0)';
            bottomNav.style.opacity = '1';
            bottomNav.style.transition = 'transform 0.3s ease-out, opacity 0.3s ease-out';
        }
        
        return () => {
            // Cleanup: ensure bottom nav is visible when component unmounts
            if (bottomNav) {
                bottomNav.style.transform = 'translateY(0)';
                bottomNav.style.opacity = '1';
                bottomNav.style.transition = '';
            }
        };
    }, [showTaskOffcanvas]);

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm('Are you sure you want to delete this task?')) return;
        try {
            await deleteTask(taskId); // import from services/firebase.js
            setTasks(tasks => tasks.filter(t => t.id !== taskId));
            showToast('Task deleted successfully', 'success');
        } catch (error) {
            console.error('Error deleting task:', error);
            showToast('Failed to delete task', 'error');
        }
    };

    const handleEditTask = (task) => {
      setEditingTask(task);
      setShowTaskOffcanvas(true);
    };

    const handleSaveTask = async (updatedTask) => {
      try {
        const taskRef = doc(db, 'tasks', updatedTask.id);
        await updateDoc(taskRef, updatedTask);
        setTasks(tasks => tasks.map(t => t.id === updatedTask.id ? { ...t, ...updatedTask } : t));
        setShowTaskOffcanvas(false);
        setEditingTask(null);
        showToast('Task updated successfully', 'success');
      } catch (error) {
        console.error('Error updating task:', error);
        showToast('Failed to update task', 'error');
      }
    };

    if (loading) {
        return <div class="flex items-center justify-center h-64"><div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div></div>;
    }

    if (!project) {
        return <div class="text-center py-12"><p class="text-gray-400">Project not found</p></div>;
    }

    const projectLead = getMemberById(project.project_lead);
    const teamMembersList = (project.team_members || []).map(id => getMemberById(id)).filter(Boolean);
    const { todoCount, inProgressCount, completedCount } = getTaskCounts();
    const totalTasks = tasks.length;

    // Add Task Offcanvas Modal
    const TaskOffcanvas = () => {
        const initialFormData = editingTask ? {
          title: editingTask.title || '',
          description: editingTask.description || '',
          priority: editingTask.priority || 'medium',
          dueDate: editingTask.dueDate ? editingTask.dueDate.slice(0, 10) : '',
          assignee: editingTask.assignee || '',
          status: editingTask.status || 'todo',
          id: editingTask.id
        } : {
            title: '',
            description: '',
            priority: 'medium',
            dueDate: '',
            assignee: '',
            status: 'todo'
        };
        const [formData, setFormData] = useState(initialFormData);

        useEffect(() => {
          if (editingTask) {
            setFormData({
              title: editingTask.title || '',
              description: editingTask.description || '',
              priority: editingTask.priority || 'medium',
              dueDate: editingTask.dueDate ? editingTask.dueDate.slice(0, 10) : '',
              assignee: editingTask.assignee || '',
              status: editingTask.status || 'todo',
              id: editingTask.id
            });
          }
        }, [editingTask]);

        const handleSubmit = (e) => {
            e.preventDefault();
            if (!formData.title.trim()) {
                showToast('Task title is required', 'error');
                return;
            }
            if (editingTask) {
                handleSaveTask(formData);
            } else {
            handleCreateTask(formData);
            }
        };

        const handleInputChange = (field, value) => {
            setFormData(prev => ({ ...prev, [field]: value }));
        };

        if (!showTaskOffcanvas) return null;

        return (
            <div class="fixed inset-0 z-50 overflow-hidden">
                {/* Backdrop */}
                <div 
                    class="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity"
                    onClick={() => setShowTaskOffcanvas(false)}
                ></div>
                
                {/* Offcanvas */}
                <div class="absolute right-0 top-10 h-[calc(100vh-4rem)] w-full max-w-md bg-gray-900/95 backdrop-blur-xl border-l border-white/[0.08] shadow-2xl transform transition-transform duration-300 ease-out z-50">
                    <div class="h-full flex flex-col">
                        {/* Header */}
                        <div class="flex items-center justify-between p-6 border-b border-white/[0.08] flex-shrink-0 bg-gradient-to-r from-gray-900/50 to-gray-800/30">
                            <div>
                                <h2 class="text-xl font-semibold text-white">{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
                                <p class="text-sm text-gray-400 mt-1">Add a new task to this project</p>
                            </div>
                            <button
                                onClick={() => setShowTaskOffcanvas(false)}
                                class="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors flex items-center justify-center text-gray-400 hover:text-white"
                            >
                                <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Form */}
                        <div class="flex-1 p-6 overflow-y-auto bg-gradient-to-b from-gray-900/50 to-gray-800/30">
                            <form onSubmit={handleSubmit} class="space-y-6">
                                {/* Task Title */}
                                <div class="space-y-2">
                                    <label class="block text-sm font-medium text-white">Task Title *</label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => handleInputChange('title', e.target.value)}
                                        class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                        placeholder="Enter task title"
                                        required
                                    />
                                </div>

                                {/* Description */}
                                <div class="space-y-2">
                                    <label class="block text-sm font-medium text-white">Description</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => handleInputChange('description', e.target.value)}
                                        rows="3"
                                        class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all resize-none backdrop-blur-sm"
                                        placeholder="Enter task description"
                                    />
                                </div>

                                {/* Priority */}
                                <div class="space-y-2">
                                    <label class="block text-sm font-medium text-white">Priority</label>
                                    <select
                                        value={formData.priority}
                                        onChange={(e) => handleInputChange('priority', e.target.value)}
                                        class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                    >
                                        <option value="low" class="bg-gray-800">Low</option>
                                        <option value="medium" class="bg-gray-800">Medium</option>
                                        <option value="high" class="bg-gray-800">High</option>
                                    </select>
                                </div>

                                {/* Due Date */}
                                <div class="space-y-2">
                                    <label class="block text-sm font-medium text-white">Due Date</label>
                                    <input
                                        type="date"
                                        value={formData.dueDate}
                                        onChange={(e) => handleInputChange('dueDate', e.target.value)}
                                        class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                    />
                                </div>

                                {/* Assignee */}
                                <div class="space-y-2">
                                    <label class="block text-sm font-medium text-white">Assignee</label>
                                    <select
                                        value={formData.assignee}
                                        onChange={(e) => handleInputChange('assignee', e.target.value)}
                                        class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                    >
                                        <option value="" class="bg-gray-800">Select assignee</option>
                                        {teamMembers.map(member => (
                                            <option key={member.id} value={member.id} class="bg-gray-800">
                                                {member.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Status */}
                                <div class="space-y-2">
                                    <label class="block text-sm font-medium text-white">Status</label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => handleInputChange('status', e.target.value)}
                                        class="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm"
                                    >
                                        <option value="todo" class="bg-gray-800">To Do</option>
                                        <option value="in_progress" class="bg-gray-800">In Progress</option>
                                        <option value="done" class="bg-gray-800">Done</option>
                                    </select>
                                </div>
                            </form>
                        </div>

                        {/* Footer */}
                        <div class="p-6 border-t border-white/[0.08] flex-shrink-0 bg-gradient-to-r from-gray-900/50 to-gray-800/30">
                            <div class="flex gap-3">
                                <button
                                    onClick={() => setShowTaskOffcanvas(false)}
                                    class="flex-1 px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] text-white transition-colors font-medium backdrop-blur-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    class="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white transition-all font-medium shadow-lg hover:shadow-indigo-500/25"
                                >
                                    {editingTask ? 'Save Changes' : 'Create Task'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div class="px-4 space-y-6">

            {/* Header Section */}
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6">
                <div class="flex flex-col">
                    <div class="flex items-center gap-3 mb-2">
                        <h1 class="text-2xl lg:text-3xl font-semibold text-white">{project.name}</h1>
                        <div class="hidden lg:flex items-center">
                            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/20 text-indigo-400">
                                {project.status || 'Active'}
                            </span>
                        </div>
                    </div>
                    <p class="text-gray-400 text-sm lg:text-base">{project.description}</p>
                </div>
            </div>

            {/* Project Stats Cards */}
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div class="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl sm:text-2xl font-semibold text-white group-hover:text-emerald-400 transition-colors">
                                {projectLead ? projectLead.name.split(' ')[0] : 'Unknown'}
                            </div>
                            <div class="text-xs text-gray-400">Project Lead</div>
                        </div>
                    </div>
                </div>

                <div class="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl sm:text-2xl font-semibold text-white group-hover:text-blue-400 transition-colors">
                                {teamMembersList.length}
                            </div>
                            <div class="text-xs text-gray-400">Team Members</div>
                        </div>
                    </div>
                </div>

                <div class="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl sm:text-2xl font-semibold text-white group-hover:text-purple-400 transition-colors">
                                {project.deadline ? new Date(project.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Not set'}
                            </div>
                            <div class="text-xs text-gray-400">Deadline</div>
                        </div>
                    </div>
                </div>

                <div class="p-3 sm:p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300 group">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500">
                            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                            </svg>
                        </div>
                        <div>
                            <div class="text-xl sm:text-2xl font-semibold text-white group-hover:text-amber-400 transition-colors">
                                {project.progress || 0}%
                            </div>
                            <div class="text-xs text-gray-400">Progress</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div class="grid lg:grid-cols-12 gap-6 w-full">
                {/* Left Column - Main Content */}
                <div class="w-full lg:col-span-8 space-y-4">
                    {/* Tab Navigation */}
                    <div class="relative">
                        {/* Mobile Tab Navigation */}
                        <div class="lg:hidden">
                            <div class="flex items-center gap-2 p-2 rounded-2xl bg-gradient-to-r from-white/[0.05] to-white/[0.02] border border-white/[0.08] shadow-lg backdrop-blur-sm">
                                <button 
                                    class={`tab-btn flex-1 flex flex-col items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-300 relative overflow-hidden group ${
                                        activeTab === 'kanban' 
                                            ? 'bg-gradient-to-br from-indigo-500/20 to-indigo-600/20 border border-indigo-500/30 text-indigo-300 shadow-lg shadow-indigo-500/20' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                    }`}
                                    onClick={() => setActiveTab('kanban')}
                                >
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                    <span class="font-medium">Kanban</span>
                                    {activeTab === 'kanban' && (
                                        <div class="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-xl"></div>
                                    )}
                                </button>
                                <button 
                                    class={`tab-btn flex-1 flex flex-col items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-300 relative overflow-hidden group ${
                                        activeTab === 'files' 
                                            ? 'bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 border border-emerald-500/30 text-emerald-300 shadow-lg shadow-emerald-500/20' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                    }`}
                                    onClick={() => setActiveTab('files')}
                                >
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                    <span class="font-medium">Files</span>
                                    {activeTab === 'files' && (
                                        <div class="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-xl"></div>
                                    )}
                                </button>
                                <button 
                                    class={`tab-btn flex-1 flex flex-col items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-300 relative overflow-hidden group ${
                                        activeTab === 'details' 
                                            ? 'bg-gradient-to-br from-blue-500/20 to-blue-600/20 border border-blue-500/30 text-blue-300 shadow-lg shadow-blue-500/20' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                    }`}
                                    onClick={() => setActiveTab('details')}
                                >
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span class="font-medium">Details</span>
                                    {activeTab === 'details' && (
                                        <div class="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-xl"></div>
                                    )}
                                </button>
                                <button 
                                    class={`tab-btn flex-1 flex flex-col items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-300 relative overflow-hidden group ${
                                        activeTab === 'notes' 
                                            ? 'bg-gradient-to-br from-purple-500/20 to-purple-600/20 border border-purple-500/30 text-purple-300 shadow-lg shadow-purple-500/20' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                    }`}
                                    onClick={() => setActiveTab('notes')}
                                >
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    <span class="font-medium">Notes</span>
                                    {activeTab === 'notes' && (
                                        <div class="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl"></div>
                                    )}
                                </button>
                            </div>
                        </div>
                        
                        {/* Desktop Tab Navigation */}
                        <div class="hidden lg:flex items-center gap-3 p-2 rounded-2xl bg-gradient-to-r from-white/[0.05] to-white/[0.02] border border-white/[0.08] shadow-lg backdrop-blur-sm">
                            <button 
                                class={`tab-btn flex items-center gap-3 px-6 py-4 rounded-xl text-sm font-semibold transition-all duration-300 relative overflow-hidden group ${
                                    activeTab === 'kanban' 
                                        ? 'bg-gradient-to-br from-indigo-500/20 to-indigo-600/20 border border-indigo-500/30 text-indigo-300 shadow-lg shadow-indigo-500/20' 
                                        : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                }`}
                                onClick={() => setActiveTab('kanban')}
                            >
                                <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                <span class="font-medium">Kanban Board</span>
                                {activeTab === 'kanban' && (
                                    <div class="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-xl"></div>
                                )}
                            </button>
                            <button 
                                class={`tab-btn flex items-center gap-3 px-6 py-4 rounded-xl text-sm font-semibold transition-all duration-300 relative overflow-hidden group ${
                                    activeTab === 'files' 
                                        ? 'bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 border border-emerald-500/30 text-emerald-300 shadow-lg shadow-emerald-500/20' 
                                        : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                }`}
                                onClick={() => setActiveTab('files')}
                            >
                                <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                                <span class="font-medium">Files</span>
                                {activeTab === 'files' && (
                                    <div class="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-xl"></div>
                                )}
                            </button>
                                                            <button 
                                    class={`tab-btn flex items-center gap-3 px-6 py-4 rounded-xl text-sm font-semibold transition-all duration-300 relative overflow-hidden group ${
                                        activeTab === 'details' 
                                            ? 'bg-gradient-to-br from-blue-500/20 to-blue-600/20 border border-blue-500/30 text-blue-300 shadow-lg shadow-blue-500/20' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                    }`}
                                    onClick={() => setActiveTab('details')}
                                >
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span class="font-medium">Details</span>
                                    {activeTab === 'details' && (
                                        <div class="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-xl"></div>
                                    )}
                                </button>
                                <button 
                                    class={`tab-btn flex items-center gap-3 px-6 py-4 rounded-xl text-sm font-semibold transition-all duration-300 relative overflow-hidden group ${
                                        activeTab === 'notes' 
                                            ? 'bg-gradient-to-br from-purple-500/20 to-purple-600/20 border border-purple-500/30 text-purple-300 shadow-lg shadow-purple-500/20' 
                                            : 'text-gray-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                    }`}
                                    onClick={() => setActiveTab('notes')}
                                >
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    <span class="font-medium">Notes</span>
                                    {activeTab === 'notes' && (
                                        <div class="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl"></div>
                                    )}
                                </button>
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div class="h-[400px] overflow-auto">
                        {/* Kanban Tab */}
                        {activeTab === 'kanban' && (
                            <div class="h-full">
                                <div class="w-full h-full rounded-xl bg-white/[0.02] border border-white/[0.05] flex flex-col">
                                    <div class="p-4 lg:p-6 border-b border-white/[0.05] flex-shrink-0">
                                        {/* Mobile-friendly header */}
                                        <div class="flex flex-row items-center justify-between gap-3">
                                            <div class="flex items-center gap-3">
                                                <h2 class="text-lg font-semibold text-white">Project Tasks</h2>
                                                <span class="hidden sm:inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium bg-white/[0.05] text-gray-400">{totalTasks} tasks</span>
                                            </div>
                                            <div class="flex items-center gap-2">
                                                <button 
                                                    onClick={() => setShowExtendedKanban(true)}
                                                    class="hidden md:flex px-3 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 hover:text-indigo-300 border border-indigo-500/30 flex items-center gap-2"
                                                >
                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                                                    </svg>
                                                    <span class="hidden sm:inline">Extend</span>
                                                </button>
                                                <button 
                                                    onClick={() => setShowTaskOffcanvas(true)}
                                                    class="add-task-btn flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 transition-colors text-white text-sm"
                                                >
                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                                    </svg>
                                                    <span>Add Task</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="p-4 lg:p-6 flex-1 overflow-auto">
                                        {/* Responsive Kanban container */}
                                        <div class="grid grid-cols-1 md:flex md:gap-6 md:overflow-x-auto md:pb-4 md:snap-x min-h-full">
                                            {/* To Do Column */}
                                            <div class="w-full md:flex-shrink-0 md:w-[280px] md:snap-start mb-6 md:mb-0">
                                                <div class="flex items-center justify-between mb-3">
                                                    <div class="flex items-center gap-2">
                                                        <span class="w-2 h-2 rounded-full bg-gray-500"></span>
                                                        <h3 class="text-sm font-medium text-white">To Do</h3>
                                                    </div>
                                                    <span class="text-xs text-gray-400 todo-count">{todoCount} tasks</span>
                                                </div>
                                                <div class="space-y-3 overflow-y-auto max-h-[200px] sm:max-h-[280px] pr-2 todo-column bg-white/[0.02] rounded-lg border border-white/[0.05] p-3" data-status="todo">
                                                    {getTasksByStatus('todo').map(task => (
                                                        <div key={task.id} class="task-card relative p-2 sm:p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-200 border border-white/[0.05] cursor-pointer group">
                                                            <div class="flex items-start justify-between gap-2">
                                                                <h4 class="text-sm font-medium text-white">{task.title}</h4>
                                                                <div class="flex items-center gap-1">
                                                                    <span class={`flex-shrink-0 w-1.5 h-1.5 rounded-full mt-1.5 ${getPriorityColor(task.priority)}`}></span>
                                                                </div>
                                                            </div>
                                                            <p class="text-xs text-gray-400 mt-1 line-clamp-2">{task.description || 'No description'}</p>
                                                            <div class="flex items-center justify-between mt-3">
                                                                <div class="flex items-center gap-2">
                                                                    {task.assignee ? (
                                                                        <div class="flex items-center gap-1.5">
                                                                            <div class="w-6 h-6 rounded-full bg-indigo-500/20 border border-white/[0.05] flex items-center justify-center text-[10px] font-medium text-indigo-400" title={getMemberById(task.assignee)?.name}>
                                                                                {getMemberById(task.assignee)?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                                            </div>
                                                                            <span class="text-xs text-gray-300">{getMemberById(task.assignee)?.name}</span>
                                                                        </div>
                                                                    ) : (
                                                                        <div class="flex items-center gap-1.5">
                                                                            <div class="w-6 h-6 rounded-full bg-gray-500/20 border border-white/[0.05] flex items-center justify-center text-[10px] font-medium text-gray-400" title="Unassigned">
                                                                                U
                                                                            </div>
                                                                            <span class="text-xs text-gray-400">Unassigned</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <span class="text-xs text-gray-400">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                            </div>
                                                            <div class="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button class="text-gray-400 hover:text-indigo-400 transition-colors p-1 rounded" title="Edit task" onClick={() => handleEditTask(task)}>
                                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                    </svg>
                                                                </button>
                                                                <button class="text-gray-400 hover:text-red-400 transition-colors p-1 rounded" title="Delete task" onClick={() => handleDeleteTask(task.id)}>
                                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Column Separator - Hidden on mobile */}
                                            <div class="hidden md:block flex-shrink-0 w-px bg-white/[0.05] mx-2"></div>

                                            {/* In Progress Column */}
                                            <div class="w-full md:flex-shrink-0 md:w-[280px] md:snap-start mb-6 md:mb-0">
                                                <div class="flex items-center justify-between mb-3">
                                                    <div class="flex items-center gap-2">
                                                        <span class="w-2 h-2 rounded-full bg-blue-500"></span>
                                                        <h3 class="text-sm font-medium text-white">In Progress</h3>
                                                    </div>
                                                    <span class="text-xs text-gray-400 in-progress-count">{inProgressCount} tasks</span>
                                                </div>
                                                <div class="space-y-3 overflow-y-auto max-h-[200px] sm:max-h-[280px] pr-2 in-progress-column bg-white/[0.02] rounded-lg border border-white/[0.05] p-3" data-status="in_progress">
                                                    {getTasksByStatus('in_progress').map(task => (
                                                        <div key={task.id} class="task-card relative p-2 sm:p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-200 border border-white/[0.05] cursor-pointer group">
                                                            <div class="flex items-start justify-between gap-2">
                                                                <h4 class="text-sm font-medium text-white">{task.title}</h4>
                                                                <div class="flex items-center gap-1">
                                                                    <span class={`flex-shrink-0 w-1.5 h-1.5 rounded-full mt-1.5 ${getPriorityColor(task.priority)}`}></span>
                                                                </div>
                                                            </div>
                                                            <p class="text-xs text-gray-400 mt-1 line-clamp-2">{task.description || 'No description'}</p>
                                                            <div class="flex items-center justify-between mt-3">
                                                                <div class="flex items-center gap-2">
                                                                    {task.assignee ? (
                                                                        <div class="flex items-center gap-1.5">
                                                                            <div class="w-6 h-6 rounded-full bg-indigo-500/20 border border-white/[0.05] flex items-center justify-center text-[10px] font-medium text-indigo-400" title={getMemberById(task.assignee)?.name}>
                                                                                {getMemberById(task.assignee)?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                                            </div>
                                                                            <span class="text-xs text-gray-300">{getMemberById(task.assignee)?.name}</span>
                                                                        </div>
                                                                    ) : (
                                                                        <div class="flex items-center gap-1.5">
                                                                            <div class="w-6 h-6 rounded-full bg-gray-500/20 border border-white/[0.05] flex items-center justify-center text-[10px] font-medium text-gray-400" title="Unassigned">
                                                                                U
                                                                            </div>
                                                                            <span class="text-xs text-gray-400">Unassigned</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <span class="text-xs text-gray-400">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                            </div>
                                                            <div class="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button class="text-gray-400 hover:text-indigo-400 transition-colors p-1 rounded" title="Edit task" onClick={() => handleEditTask(task)}>
                                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                    </svg>
                                                                </button>
                                                                <button class="text-gray-400 hover:text-red-400 transition-colors p-1 rounded" title="Delete task" onClick={() => handleDeleteTask(task.id)}>
                                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Column Separator - Hidden on mobile */}
                                            <div class="hidden md:block flex-shrink-0 w-px bg-white/[0.05] mx-2"></div>

                                            {/* Done Column */}
                                            <div class="w-full md:flex-shrink-0 md:w-[280px] md:snap-start mb-6 md:mb-0">
                                                <div class="flex items-center justify-between mb-3">
                                                    <div class="flex items-center gap-2">
                                                        <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                                                        <h3 class="text-sm font-medium text-white">Done</h3>
                                                    </div>
                                                    <span class="text-xs text-gray-400 done-count">{completedCount} tasks</span>
                                                </div>
                                                <div class="space-y-3 overflow-y-auto max-h-[200px] sm:max-h-[280px] pr-2 done-column bg-white/[0.02] rounded-lg border border-white/[0.05] p-3" data-status="done">
                                                    {getTasksByStatus('done').map(task => (
                                                        <div key={task.id} class="task-card relative p-2 sm:p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-200 border border-white/[0.05] cursor-pointer group">
                                                            <div class="flex items-start justify-between gap-2">
                                                                <h4 class="text-sm font-medium text-white">{task.title}</h4>
                                                                <div class="flex items-center gap-1">
                                                                    <span class="text-[10px] text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">Click to edit</span>
                                                                    <span class={`flex-shrink-0 w-1.5 h-1.5 rounded-full mt-1.5 ${getPriorityColor(task.priority)}`}></span>
                                                                </div>
                                                            </div>
                                                            <p class="text-xs text-gray-400 mt-1 line-clamp-2">{task.description || 'No description'}</p>
                                                            <div class="flex items-center justify-between mt-3">
                                                                <div class="flex items-center gap-2">
                                                                    {task.assignee ? (
                                                                        <div class="flex items-center gap-1.5">
                                                                            <div class="w-6 h-6 rounded-full bg-indigo-500/20 border border-white/[0.05] flex items-center justify-center text-[10px] font-medium text-indigo-400" title={getMemberById(task.assignee)?.name}>
                                                                                {getMemberById(task.assignee)?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                                            </div>
                                                                            <span class="text-xs text-gray-300">{getMemberById(task.assignee)?.name}</span>
                                                                        </div>
                                                                    ) : (
                                                                        <div class="flex items-center gap-1.5">
                                                                            <div class="w-6 h-6 rounded-full bg-gray-500/20 border border-white/[0.05] flex items-center justify-center text-[10px] font-medium text-gray-400" title="Unassigned">
                                                                                U
                                                                            </div>
                                                                            <span class="text-xs text-gray-400">Unassigned</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <span class="text-xs text-gray-400">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                            </div>
                                                            <div class="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button class="text-gray-400 hover:text-indigo-400 transition-colors p-1 rounded" title="Edit task" onClick={() => handleEditTask(task)}>
                                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                    </svg>
                                                                </button>
                                                                <button class="text-gray-400 hover:text-red-400 transition-colors p-1 rounded" title="Delete task" onClick={() => handleDeleteTask(task.id)}>
                                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Files Tab */}
                        {activeTab === 'files' && (
                            <div class="h-full">
                                <div class="w-full h-full rounded-xl bg-white/[0.02] border border-white/[0.05] overflow-hidden flex flex-col">
                                    {/* Files Header */}
                                    <div class="p-4 lg:p-6 border-b border-white/[0.08] flex-shrink-0">
                                        <div class="flex items-center justify-between">
                                            <div class="flex items-center gap-3">
                                                <div>
                                                    <h3 class="text-lg font-semibold text-white">Project Files</h3>
                                                </div>
                                            </div>
                                            <button 
                                                onClick={handleFileUpload}
                                                disabled={uploadingFiles.size > 0}
                                                class={`upload-new-file px-3 py-1.5 ${uploadingFiles.size > 0 ? 'bg-gray-600 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'} text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm`}
                                            >
                                                {uploadingFiles.size > 0 ? (
                                                    <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                ) : (
                                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                                    </svg>
                                                )}
                                                <span class="hidden sm:inline">
                                                    {uploadingFiles.size > 0 ? `Uploading (${uploadingFiles.size})` : 'Upload File'}
                                                </span>
                                                <span class="sm:hidden">
                                                    {uploadingFiles.size > 0 ? `${uploadingFiles.size}` : 'Upload'}
                                                </span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Files Content */}
                                    <div class="p-4 lg:p-6 flex-1 overflow-y-auto">
                                        {/* File Stats */}
                                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                                            <div class="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.05] transition-colors">
                                                <div class="flex items-center gap-3">
                                                    <div class="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                                        <svg class="w-5 h-5 text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                        </svg>
                                                    </div>
                                                    <div>
                                                        <div class="text-2xl font-semibold text-white">{files.length}</div>
                                                        <div class="text-xs text-gray-400">Total Files</div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.05] transition-colors">
                                                <div class="flex items-center gap-3">
                                                    <div class="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                                                        <svg class="w-5 h-5 text-purple-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                    </div>
                                                    <div>
                                                        <div class="text-2xl font-semibold text-white">{formatFileSize(files.reduce((sum, file) => sum + (file.fileSize || 0), 0))}</div>
                                                        <div class="text-xs text-gray-400">Total Size</div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.05] transition-colors">
                                                <div class="flex items-center gap-3">
                                                    <div class="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                                                        <svg class="w-5 h-5 text-emerald-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                    </div>
                                                    <div>
                                                        <div class="text-2xl font-semibold text-white">
                                                            {(() => {
                                                                const oneWeekAgo = new Date();
                                                                oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
                                                                return files.filter(file => new Date(file.uploadedAt) > oneWeekAgo).length;
                                                            })()}
                                                        </div>
                                                        <div class="text-xs text-gray-400">Recent Uploads</div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Files Grid */}
                                        <div class="space-y-4">
                                            <div class="flex items-center justify-between">
                                                <h4 class="text-base font-medium text-white mb-2">All Files</h4>
                                            </div>
                                        </div>
                                        {filesLoading ? (
                                            <div class="text-center text-gray-400 py-8">Loading files...</div>
                                        ) : files.length === 0 ? (
                                            <div class="col-span-full text-center py-12">
                                                <div class="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                    <svg class="w-8 h-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414a1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                    </svg>
                                                </div>
                                                <h3 class="text-lg font-medium text-white mb-2">No files uploaded yet</h3>
                                                <p class="text-gray-400 text-sm mb-4">Upload your first file to get started</p>
                                                <button 
                                                    onClick={handleFileUpload}
                                                    disabled={uploadingFiles.size > 0}
                                                    class={`upload-new-file px-4 py-2 ${uploadingFiles.size > 0 ? 'bg-gray-600 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'} text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 mx-auto`}
                                                >
                                                    {uploadingFiles.size > 0 ? (
                                                        <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                    ) : (
                                                        <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                                        </svg>
                                                    )}
                                                    <span>
                                                        {uploadingFiles.size > 0 ? `Uploading (${uploadingFiles.size})` : 'Upload First File'}
                                                    </span>
                                                </button>
                                            </div>
                                        ) : (
                                            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 files-grid">
                                                {files.map(file => {
                                                    const fileInfo = getFileTypeInfo(file.fileName, file.fileType);
                                                    const isUploading = uploadingFiles.has(file.fileName);
                                                    const isRecentlyUploaded = recentlyUploadedFiles.has(file.fileName);
                                                    return (
                                                        <div key={file.id} class={`file-card bg-gradient-to-br from-white/[0.02] to-white/[0.05] rounded-xl border border-white/[0.08] hover:border-white/[0.15] transition-all duration-300 p-4 hover:transform hover:scale-100 relative ${isRecentlyUploaded ? 'ring-2 ring-emerald-500/50' : ''}`}>
                                                            {/* Loading Overlay - Only show for files currently being uploaded */}
                                                            {isUploading && (
                                                                <div class="absolute inset-0 bg-black/50 backdrop-blur-sm rounded-xl flex items-center justify-center z-10">
                                                                    <div class="text-center">
                                                                        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400 mx-auto mb-2"></div>
                                                                        <p class="text-sm text-white font-medium">Uploading...</p>
                                                                        <p class="text-xs text-gray-300">{file.fileName}</p>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            
                                                            {/* Success Overlay - Show briefly after upload */}
                                                            {isRecentlyUploaded && !isUploading && (
                                                                <div class="absolute inset-0 bg-emerald-500/20 backdrop-blur-sm rounded-xl flex items-center justify-center z-10">
                                                                    <div class="text-center">
                                                                        <div class="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-2">
                                                                            <svg class="w-5 h-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                                                            </svg>
                                                                        </div>
                                                                        <p class="text-sm text-white font-medium">Uploaded!</p>
                                                                        <p class="text-xs text-gray-200">{file.fileName}</p>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <div class="flex flex-col items-center text-center">
                                                                {/* File Icon */}
                                                                <div class="mb-3">
                                                                    <div class={`w-16 h-16 rounded-xl bg-gradient-to-br from-${fileInfo.color}-500/20 to-${fileInfo.color}-600/20 border border-${fileInfo.color}-500/30 flex items-center justify-center shadow-lg`}>
                                                                        <span class="text-2xl">{fileInfo.icon}</span>
                                                                    </div>
                                                                </div>
                                                                
                                                                {/* File Name and Info */}
                                                                <div class="w-full mb-4">
                                                                    <h4 class="text-base font-medium text-white truncate mb-1" title={file.fileName}>
                                                                        {file.fileName}
                                                                    </h4>
                                                                    <div class="flex items-center justify-center gap-3 text-xs text-gray-400">
                                                                        <span>{formatFileSize(file.fileSize)}</span>
                                                                        <span class="w-1 h-1 rounded-full bg-gray-600"></span>
                                                                        <span>{formatUploadDate(file.uploadedAt)}</span>
                                                                    </div>
                                                                </div>
                                                                
                                                                {/* Action Buttons */}
                                                                <div class="flex items-center justify-center gap-2 w-full">
                                                                    {/* Preview Button */}
                                                                    <button 
                                                                        onClick={() => handleFilePreview(file)}
                                                                        class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.15] text-gray-400 hover:text-white transition-all duration-200 text-sm" 
                                                                        title="Preview file"
                                                                    >
                                                                        <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                                        </svg>
                                                                        Preview
                                                                    </button>
                                                                    
                                                                    {/* Delete Button */}
                                                                    <button class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.05] hover:bg-red-500/20 border border-white/[0.08] hover:border-red-500/30 text-gray-400 hover:text-red-400 transition-all duration-200 text-sm" 
                                                                            onClick={async () => {
                                                                                if (!confirm('Delete this file?')) return;
                                                                                try {
                                                                                    await deleteProjectFile(file.id, file.fileName, projectId, file.storagePath);
                                                                                    setFiles(files.filter(f => f.id !== file.id));
                                                                                    showToast('File deleted', 'success');
                                                                                } catch (err) {
                                                                                    showToast('Error deleting file', 'error');
                                                                                }
                                                                            }}
                                                                            title="Delete file">
                                                                        <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                        </svg>
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Details Tab */}
                        {activeTab === 'details' && (
                            <div class="h-full">
                                <div class="w-full h-full rounded-xl bg-white/[0.02] border border-white/[0.05] overflow-hidden flex flex-col">
                                    <div class="p-4 lg:p-6 border-b border-white/[0.05] flex-shrink-0">
                                        <h2 class="text-lg font-semibold text-white">Project Details</h2>
                                    </div>
                                    <div class="flex-1 p-4 lg:p-6 overflow-y-auto">
                                        <div class="space-y-6">
                                            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div class="space-y-4">
                                                    <h3 class="text-lg font-semibold text-white">Project Information</h3>
                                                    <div class="space-y-3">
                                                        <div class="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                                                            <span class="text-sm text-gray-400">Status</span>
                                                            <p class="text-white font-medium">{project.status || 'Active'}</p>
                                                        </div>
                                                        <div class="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                                                            <span class="text-sm text-gray-400">Deadline</span>
                                                            <p class="text-white font-medium">{getDaysLeft(project.deadline)}</p>
                                                        </div>
                                                        <div class="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                                                            <span class="text-sm text-gray-400">Created</span>
                                                            <p class="text-white font-medium">{project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'N/A'}</p>
                                                        </div>
                                                        <div class="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                                                            <span class="text-sm text-gray-400">Progress</span>
                                                            <div class="flex items-center gap-2 mt-1">
                                                                <div class="flex-1 h-2 rounded-full bg-white/[0.05] overflow-hidden">
                                                                    <div 
                                                                        class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500 ease-out"
                                                                        style={{ width: `${calculateDynamicProgress()}%` }}
                                                                    ></div>
                                                                </div>
                                                                <span class="text-sm text-white font-medium">{calculateDynamicProgress()}%</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="space-y-4">
                                                    <h3 class="text-lg font-semibold text-white">Team Members</h3>
                                                    <div class="space-y-3">
                                                        {teamMembersList.length === 0 ? (
                                                            <div class="text-center py-8">
                                                                <div class="w-12 h-12 mx-auto mb-3 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                                    <svg class="w-6 h-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                                                    </svg>
                                                                </div>
                                                                <p class="text-gray-400 text-sm">No team members assigned</p>
                                                            </div>
                                                        ) : (
                                                            teamMembersList.map(member => (
                                                                <div key={member.id} class="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/[0.05] hover:bg-white/[0.05] transition-all duration-200">
                                                                    <div class="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center text-sm font-medium text-indigo-400">
                                                                        {member.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                                    </div>
                                                                    <div class="flex-1 min-w-0">
                                                                        <p class="text-sm text-white font-medium truncate">{member.name}</p>
                                                                        <p class="text-xs text-gray-400">{member.role || 'Member'}</p>
                                                                    </div>
                                                                    {member.id === project.project_lead && (
                                                                        <span class="px-2 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400">
                                                                            Lead
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            {/* Project Statistics */}
                                            <div class="space-y-4">
                                                <h3 class="text-lg font-semibold text-white">Project Statistics</h3>
                                                <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                                    <div class="p-4 rounded-lg bg-white/[0.03] border border-white/[0.05] text-center">
                                                        <div class="text-2xl font-semibold text-white">{totalTasks}</div>
                                                        <div class="text-xs text-gray-400">Total Tasks</div>
                                                    </div>
                                                    <div class="p-4 rounded-lg bg-white/[0.03] border border-white/[0.05] text-center">
                                                        <div class="text-2xl font-semibold text-white">{files.length}</div>
                                                        <div class="text-xs text-gray-400">Files</div>
                                                    </div>
                                                    <div class="p-4 rounded-lg bg-white/[0.03] border border-white/[0.05] text-center">
                                                        <div class="text-2xl font-semibold text-white">{teamMembersList.length}</div>
                                                        <div class="text-xs text-gray-400">Team Members</div>
                                                    </div>
                                                    <div class="p-4 rounded-lg bg-white/[0.03] border border-white/[0.05] text-center">
                                                        <div class="text-2xl font-semibold text-white">{getDaysLeft(project.deadline)}</div>
                                                        <div class="text-xs text-gray-400">Deadline</div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Notes Tab */}
                        {activeTab === 'notes' && (
                            <div class="h-full">
                                <div class="w-full h-full rounded-xl bg-white/[0.02] border border-white/[0.05] overflow-hidden flex flex-col">
                                    {/* Notes Header */}
                                    <div class="p-4 lg:p-6 border-b border-white/[0.08] flex-shrink-0">
                                        <div class="flex items-center justify-between">
                                            <div class="flex items-center gap-3">
                                                <div>
                                                    <h3 class="text-lg font-semibold text-white">Project Notes ({projectNotes.length})</h3>
                                                    <p class="text-sm text-gray-400">Global notes tagged to this project</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Notes Content */}
                                    <div class="p-4 lg:p-6 flex-1 overflow-y-auto">
                                        {notesLoading ? (
                                            <div class="text-center py-8">
                                                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400 mx-auto mb-4"></div>
                                                <p class="text-gray-400 text-sm">Loading notes...</p>
                                            </div>
                                        ) : projectNotes.length === 0 ? (
                                            <div class="text-center py-12">
                                                <div class="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                    <svg class="w-8 h-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                </div>
                                                <h3 class="text-lg font-medium text-white mb-2">No notes yet</h3>
                                                <p class="text-gray-400 text-sm mb-4">Global notes tagged to this project will appear here</p>
                                                <div class="flex items-center justify-center gap-2 px-4 py-2 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                                                    <svg class="w-4 h-4 text-purple-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <span class="text-sm text-purple-400">Use the Notes button in the top bar to create tagged notes</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div class="space-y-4">
                                                <div class="space-y-4">
                                                    {projectNotes.map(note => (
                                                        <div key={note.id} class="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/[0.15] transition-all duration-200">
                                                            <div class="flex items-start justify-between gap-3">
                                                                <div class="flex-1 min-w-0">
                                                                    <div class="text-white text-sm leading-relaxed whitespace-pre-wrap mb-3">{renderTextWithLinks(note.content)}</div>
                                                                    <div class="flex items-center gap-3 text-xs text-gray-400">
                                                                        <span class="flex items-center gap-1">
                                                                            <svg class="w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                            </svg>
                                                                            {new Date(note.createdAt).toLocaleDateString()}
                                                                        </span>
                                                                        <span class="flex items-center gap-1 text-purple-400 font-medium">
                                                                            <svg class="w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                                            </svg>
                                                                            by {note.createdByName}
                                                                        </span>
                                                                        <div class="flex items-center gap-1 px-2 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full">
                                                                            <svg class="w-3 h-3 text-purple-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                                            </svg>
                                                                            <span class="text-purple-400 font-medium">
                                                                                {note.projectName}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column - Sidebar */}
                <div class="w-full lg:col-span-4 space-y-6">
                    {/* Progress Overview */}
                    <div class="bg-gray-900/50 rounded-xl p-6 border border-white/[0.08]">
                        <h3 class="text-lg font-semibold text-white mb-4">Progress Overview</h3>
                        <div class="space-y-6">
                            {/* Overall Progress */}
                            <div class="space-y-3">
                                <div class="flex items-center justify-between">
                                    <span class="text-sm text-gray-400">Overall Progress</span>
                                    <span class="text-sm text-white font-medium">{calculateDynamicProgress()}%</span>
                                </div>
                                <div class="h-2 rounded-full bg-white/[0.05] overflow-hidden">
                                    <div 
                                        class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500 ease-out"
                                        style={{ width: `${calculateDynamicProgress()}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Task Statistics */}
                            <div class="space-y-4">
                                <h4 class="text-sm font-medium text-white">Task Breakdown</h4>
                                <div class="space-y-3">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <div class="w-3 h-3 rounded-full bg-blue-500"></div>
                                            <span class="text-sm text-gray-400">To Do</span>
                                        </div>
                                        <span class="text-sm text-white font-medium">{todoCount}</span>
                                    </div>
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <div class="w-3 h-3 rounded-full bg-amber-500"></div>
                                            <span class="text-sm text-gray-400">In Progress</span>
                                        </div>
                                        <span class="text-sm text-white font-medium">{inProgressCount}</span>
                                    </div>
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <div class="w-3 h-3 rounded-full bg-emerald-500"></div>
                                            <span class="text-sm text-gray-400">Completed</span>
                                        </div>
                                        <span class="text-sm text-white font-medium">{completedCount}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Quick Actions */}
                            <div class="space-y-3 pt-4 border-t border-white/[0.08]">
                                <button 
                                    onClick={onBack}
                                    class="w-full px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors flex items-center justify-center gap-2"
                                >
                                    <svg class="w-4 h-4 group-hover:-translate-x-1 transition-transform" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                                    Back To Projects
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Extended Kanban Modal */}
            {showExtendedKanban && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ top: '80px', left: '280px', right: '20px', bottom: '20px' }}>
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowExtendedKanban(false)} style={{ top: '80px', left: '280px', right: '20px', bottom: '20px' }}></div>
                    <div className="relative bg-gray-900/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-2xl w-full h-full overflow-hidden">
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
                        <div className="p-6 h-full overflow-auto">
                            <div className="flex gap-6 overflow-x-auto pb-4 snap-x">
                                {(() => {
                                    const todoTasks = tasks.filter(task => 
                                        task.status === 'todo' || 
                                        task.status === 'To Do' || 
                                        task.status === 'Todo' ||
                                        task.status === 'TODO' ||
                                        task.status === 'pending'
                                    );
                                    const inProgressTasks = tasks.filter(task => 
                                        task.status === 'in-progress' || 
                                        task.status === 'In Progress' || 
                                        task.status === 'in_progress' ||
                                        task.status === 'InProgress' ||
                                        task.status === 'IN_PROGRESS'
                                    );
                                    const doneTasks = tasks.filter(task => 
                                        task.status === 'done' || 
                                        task.status === 'Done' || 
                                        task.status === 'DONE' ||
                                        task.status === 'completed'
                                    );

                                    const columns = [
                                        { title: 'To Do', color: 'gray-500', tasks: todoTasks },
                                        { title: 'In Progress', color: 'blue-500', tasks: inProgressTasks },
                                        { title: 'Done', color: 'emerald-500', tasks: doneTasks }
                                    ];

                                    return columns.map(column => (
                                        <div className="flex-shrink-0 w-[320px] snap-start">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-2">
                                                    <span className={`w-3 h-3 rounded-full bg-${column.color}`}></span>
                                                    <h3 className="text-lg font-semibold text-white">{column.title}</h3>
                                                </div>
                                                <span className="text-sm text-gray-400 bg-white/[0.05] px-3 py-1 rounded-full">{column.tasks.length} tasks</span>
                                            </div>
                                            <div className="space-y-4 overflow-y-auto h-[calc(100vh-200px)] pr-2">
                                                {column.tasks.length > 0 ? column.tasks.map(task => (
                                                    <div className="p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.05] transition-colors border border-white/[0.05] cursor-pointer group">
                                                        <div className="flex items-start justify-between gap-3">
                                                            <h4 className="text-base font-semibold text-white">{task.title}</h4>
                                                            <span className={`flex-shrink-0 w-2 h-2 rounded-full bg-${getPriorityColor(task.priority || 'medium')} mt-2`}></span>
                                                        </div>
                                                        <p className="text-sm text-gray-400 mt-2 line-clamp-3">{task.description || 'No description'}</p>
                                                        <div className="flex items-center justify-between mt-4">
                                                            <div className="flex items-center gap-3">
                                                                {task.assignee ? (
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-white/[0.05] flex items-center justify-center text-xs font-medium text-indigo-400">
                                                                            {getMemberById(task.assignee)?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                                        </div>
                                                                        <span className="text-sm text-gray-300">{getMemberById(task.assignee)?.name}</span>
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="w-8 h-8 rounded-full bg-gray-500/20 border border-white/[0.05] flex items-center justify-center text-xs font-medium text-gray-400">
                                                                            U
                                                                        </div>
                                                                        <span className="text-sm text-gray-400">Unassigned</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <span className="text-sm text-gray-400">{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                                                        </div>
                                                        <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <button className="text-gray-400 hover:text-indigo-400 transition-colors p-1.5 rounded" title="Edit task" onClick={(e) => { e.stopPropagation(); handleEditTask(task); }}>
                                                                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                </svg>
                                                            </button>
                                                            <button className="text-gray-400 hover:text-red-400 transition-colors p-1.5 rounded" title="Delete task" onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id); }}>
                                                                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </div>
                                                )) : (
                                                    <div className="p-6 rounded-xl bg-white/[0.02] border border-white/[0.03] text-center">
                                                        <p className="text-sm text-gray-500">No tasks in this column</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ));
                                })()}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {showTaskOffcanvas && <TaskOffcanvas />}
        </div>
    );
};

// Placeholder subcomponents (to be implemented)
const ProjectModal = () => null;
const TaskModal = () => null;
const FileModal = () => null;

const Projects = () => {
    const [projects, setProjects] = useState([]);
    const [teamMembers, setTeamMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentView, setCurrentView] = useState('list');
    const [selectedProjectId, setSelectedProjectId] = useState(null);
    const [showProjectModal, setShowProjectModal] = useState(false);
    const [showTaskModal, setShowTaskModal] = useState(false);
    const [showFileModal, setShowFileModal] = useState(false);
    const [showProjectOffcanvas, setShowProjectOffcanvas] = useState(false);
    const { show: showToast } = useToast();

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
                bottomSpacing.style.height = '0';
            } else {
                bottomSpacing.style.height = '6rem';
            }
        }
    };

    // Handle project offcanvas open/close
    const handleProjectOffcanvasOpen = () => {
        setShowProjectOffcanvas(true);
        toggleBottomNav(true);
    };

    const handleProjectOffcanvasClose = () => {
        setShowProjectOffcanvas(false);
        toggleBottomNav(false);
    };

    // Fetch projects and team members
    useEffect(() => {
        let projectsUnsubscribe = null;
        let teamMembersUnsubscribe = null;

        const setupRealTimeListeners = () => {
            setLoading(true);
            
            // Real-time listener for projects
            const projectsRef = collection(db, 'projects');
            projectsUnsubscribe = onSnapshot(projectsRef, (snapshot) => {
                const projs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setProjects(projs);
            }, (error) => {
                console.error('Error listening to projects:', error);
                showToast('Error loading projects', 'error');
            });

            // Real-time listener for team members
            const usersRef = collection(db, 'users');
            teamMembersUnsubscribe = onSnapshot(usersRef, (snapshot) => {
                const members = snapshot.docs.map(doc => {
                    const d = doc.data();
                    return {
                        id: doc.id,
                        name: d.displayName || d.email?.split('@')[0] || 'User',
                        email: d.email,
                        role: d.role
                    };
                });
                setTeamMembers(members);
            }, (error) => {
                console.error('Error listening to team members:', error);
                showToast('Error loading team members', 'error');
            });

            setLoading(false);
        };

        setupRealTimeListeners();

        return () => {
            if (projectsUnsubscribe) projectsUnsubscribe();
            if (teamMembersUnsubscribe) teamMembersUnsubscribe();
        };
    }, []);

    // Real-time listeners handle data changes automatically
    // No need for manual event listeners anymore

    // Fetch helpers
    const fetchTeamMembers = async () => {
        const usersRef = collection(db, 'users');
        const querySnapshot = await getDocs(usersRef);
        return querySnapshot.docs.map(doc => {
            const d = doc.data();
            return {
                id: doc.id,
                name: d.displayName || d.email?.split('@')[0] || 'User',
                email: d.email,
                role: d.role
            };
        });
    };
    const fetchProjects = async () => {
        const projectsRef = collection(db, 'projects');
        const querySnapshot = await getDocs(projectsRef);
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    };

    // Navigation handlers
    const openProjectDetail = (projectId) => {
        setSelectedProjectId(projectId);
        setCurrentView('detail');
    };
    const backToList = () => {
        setSelectedProjectId(null);
        setCurrentView('list');
    };

    // UI
    if (loading) {
        return <div class="flex items-center justify-center h-64"><div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div></div>;
    }

    return (
        <div class="px-4 space-y-6 pb-20 lg:pb-6">
            {currentView === 'list' && (
                <ProjectList
                    projects={projects}
                    teamMembers={teamMembers}
                    onProjectClick={openProjectDetail}
                    onShowProjectModal={handleProjectOffcanvasOpen}
                    showToast={showToast}
                />
            )}
            {currentView === 'detail' && selectedProjectId && (
                <ProjectDetail
                    projectId={selectedProjectId}
                    onBack={backToList}
                    onShowTaskModal={() => setShowTaskModal(true)}
                    onShowFileModal={() => setShowFileModal(true)}
                />
            )}
            {showProjectOffcanvas && (
                <ProjectOffcanvas 
                    onClose={handleProjectOffcanvasClose} 
                    showToast={showToast}
                    teamMembers={teamMembers}
                />
            )}
            {showProjectModal && <ProjectModal onClose={() => setShowProjectModal(false)} />}
            {showTaskModal && <TaskModal onClose={() => setShowTaskModal(false)} />}
            {showFileModal && <FileModal onClose={() => setShowFileModal(false)} />}
        </div>
    );
};

export default Projects; 