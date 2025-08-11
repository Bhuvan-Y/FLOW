import { h } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { db } from '../../../services/firebase.js';
import { doc, updateDoc, getDoc, collection, getDocs, query, where, deleteDoc } from 'firebase/firestore';
import { auth } from '../../../services/firebase.js';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';

function generateAvatar(name) {
    if (!name) return 'U';
    const words = name.split(' ');
    if (words.length >= 2) {
        return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
}

const UserProfile = () => {
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [teamMembers, setTeamMembers] = useState([]);
    const [loadingTeam, setLoadingTeam] = useState(false);
    const [roleChangeLoading, setRoleChangeLoading] = useState(false);
    const [formData, setFormData] = useState({
        displayName: '',
        email: '',
        role: '',
        bio: '',
        phone: '',
        location: '',
        timezone: '',
        geminiApiKey: '',
        notifications: {
            email: true,
            push: true,
            sms: false
        },
        preferences: {
            theme: 'dark',
            language: 'en',
            autoSave: true
        }
    });

    // Load user data
    useEffect(() => {
        const loadUserData = async () => {
            setLoading(true);
            try {
                const user = auth.currentUser;
                if (!user) {
                    showToast('No user logged in', 'error');
                    return;
                }

                // Try to load from Firestore first, fallback to localStorage
                try {
                    const userRef = doc(db, 'users', user.uid);
                    const userDoc = await getDoc(userRef);
                    
                    if (userDoc.exists()) {
                        const firestoreData = userDoc.data();
                        const userData = {
                            id: user.uid,
                            email: user.email,
                            ...firestoreData
                        };
                        setUserData(userData);
                        localStorage.setItem('userData', JSON.stringify(userData));
                        
                        // Initialize form data from Firestore
                        setFormData({
                            displayName: firestoreData.displayName || '',
                            email: user.email || '',
                            role: firestoreData.role || 'member',
                            bio: firestoreData.bio || '',
                            phone: firestoreData.phone || '',
                            location: firestoreData.location || '',
                            timezone: firestoreData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
                            geminiApiKey: firestoreData.geminiApiKey || '',
                            notifications: {
                                email: firestoreData.notifications?.email !== false,
                                push: firestoreData.notifications?.push !== false,
                                sms: firestoreData.notifications?.sms === true
                            },
                            preferences: {
                                theme: firestoreData.preferences?.theme || 'dark',
                                language: firestoreData.preferences?.language || 'en',
                                autoSave: firestoreData.preferences?.autoSave !== false
                            }
                        });
                    } else {
                        // Fallback to localStorage
                        const userData = JSON.parse(localStorage.getItem('userData') || '{}');
                        setUserData(userData);
                        
                        // Initialize form data
                        setFormData({
                            displayName: userData.displayName || '',
                            email: user.email || '',
                            role: userData.role || 'member',
                            bio: userData.bio || '',
                            phone: userData.phone || '',
                            location: userData.location || '',
                            timezone: userData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
                            geminiApiKey: userData.geminiApiKey || '',
                            notifications: {
                                email: userData.notifications?.email !== false,
                                push: userData.notifications?.push !== false,
                                sms: userData.notifications?.sms === true
                            },
                            preferences: {
                                theme: userData.preferences?.theme || 'dark',
                                language: userData.preferences?.language || 'en',
                                autoSave: userData.preferences?.autoSave !== false
                            }
                        });
                    }
                } catch (firestoreError) {
                    console.error('Error loading from Firestore:', firestoreError);
                    // Fallback to localStorage
                    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
                    setUserData(userData);
                    
                                            // Initialize form data
                        setFormData({
                            displayName: userData.displayName || '',
                            email: user.email || '',
                            role: userData.role || 'member',
                            bio: userData.bio || '',
                            phone: userData.phone || '',
                            location: userData.location || '',
                            timezone: userData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
                            geminiApiKey: userData.geminiApiKey || '',
                            notifications: {
                                email: userData.notifications?.email !== false,
                                push: userData.notifications?.push !== false,
                                sms: userData.notifications?.sms === true
                            },
                            preferences: {
                                theme: userData.preferences?.theme || 'dark',
                                language: userData.preferences?.language || 'en',
                                autoSave: userData.preferences?.autoSave !== false
                            }
                        });
                }

                // Load team members
                await loadTeamMembers();
            } catch (error) {
                console.error('Error loading user data:', error);
            } finally {
                setLoading(false);
            }
        };
        loadUserData();
    }, []);

    const loadTeamMembers = async () => {
        setLoadingTeam(true);
        try {
            const usersRef = collection(db, 'users');
            const querySnapshot = await getDocs(usersRef);
            const members = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            console.log('Loaded team members:', members);
            setTeamMembers(members);
        } catch (error) {
            console.error('Error loading team members:', error);
            showToast('Failed to load team members', 'error');
        } finally {
            setLoadingTeam(false);
        }
    };

    const handleRoleChange = async (memberId, newRole) => {
        if (!isAdmin) {
            showToast('Only admins can change user roles', 'error');
            return;
        }

        setRoleChangeLoading(true);
        try {
            console.log('Changing role for member:', memberId, 'to:', newRole);
            
            const userRef = doc(db, 'users', memberId);
            await updateDoc(userRef, {
                role: newRole,
                updatedAt: new Date().toISOString()
            });

            console.log('Role updated in Firestore successfully');

            // Reload team members to get fresh data
            await loadTeamMembers();

            showToast(`Role updated to ${newRole}`, 'success');
        } catch (error) {
            console.error('Error updating role:', error);
            showToast('Failed to update role', 'error');
        } finally {
            setRoleChangeLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const user = auth.currentUser;
            if (!user) {
                showToast('No user logged in', 'error');
                return;
            }

            // Update user data in localStorage
            const updatedUserData = { ...userData, ...formData };
            localStorage.setItem('userData', JSON.stringify(updatedUserData));
            setUserData(updatedUserData);
            
            // Update in Firestore using user UID
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                displayName: formData.displayName,
                role: formData.role,
                bio: formData.bio,
                phone: formData.phone,
                location: formData.location,
                geminiApiKey: formData.geminiApiKey,
                updatedAt: new Date().toISOString()
            });
            
            setEditMode(false);
            showToast('Profile updated successfully', 'success');
        } catch (error) {
            console.error('Error updating profile:', error);
            showToast('Failed to update profile', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            showToast('New passwords do not match', 'error');
            return;
        }

        if (passwordForm.newPassword.length < 6) {
            showToast('New password must be at least 6 characters', 'error');
            return;
        }

        setPasswordLoading(true);
        try {
            const user = auth.currentUser;
            if (!user) {
                showToast('No user logged in', 'error');
                return;
            }

            // Re-authenticate user
            const credential = EmailAuthProvider.credential(user.email, passwordForm.currentPassword);
            await reauthenticateWithCredential(user, credential);

            // Update password
            await updatePassword(user, passwordForm.newPassword);

            // Reset form and close modal
            setPasswordForm({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            });
            setShowPasswordModal(false);
            showToast('Password updated successfully', 'success');
        } catch (error) {
            console.error('Error changing password:', error);
            if (error.code === 'auth/wrong-password') {
                showToast('Current password is incorrect', 'error');
            } else if (error.code === 'auth/weak-password') {
                showToast('New password is too weak', 'error');
            } else {
                showToast('Failed to update password', 'error');
            }
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleDeleteAccount = async () => {
        setDeleteLoading(true);
        try {
            const user = auth.currentUser;
            if (!user) {
                showToast('No user logged in', 'error');
                return;
            }

            // Get all tasks assigned to this user
            const tasksRef = collection(db, 'tasks');
            const userTasksQuery = query(
                tasksRef,
                where('assignedTo', '==', user.uid)
            );
            const userTasksSnapshot = await getDocs(userTasksQuery);

            // Delete all user's assigned tasks
            const deletePromises = userTasksSnapshot.docs.map(doc => deleteDoc(doc.ref));
            await Promise.all(deletePromises);

            // Also check for tasks assigned by email or display name
            const emailTasksQuery = query(
                tasksRef,
                where('assignedToName', '==', user.email)
            );
            const emailTasksSnapshot = await getDocs(emailTasksQuery);
            const emailDeletePromises = emailTasksSnapshot.docs.map(doc => deleteDoc(doc.ref));
            await Promise.all(emailDeletePromises);

            // Delete user document from Firestore
            if (userData?.id) {
                await deleteDoc(doc(db, 'users', userData.id));
            }

            // Clear localStorage
            localStorage.removeItem('userData');
            localStorage.removeItem('authToken');

            showToast('Account deleted successfully', 'success');
            
            // Redirect to home page
            setTimeout(() => {
                window.location.href = '/';
            }, 2000);

        } catch (error) {
            console.error('Error deleting account:', error);
            showToast('Failed to delete account', 'error');
        } finally {
            setDeleteLoading(false);
            setShowDeleteModal(false);
        }
    };

    const showToast = (message, type) => {
        // Dispatch custom event for toast
        window.dispatchEvent(new CustomEvent('showToast', { 
            detail: { message, type } 
        }));
    };

    const isAdmin = userData?.role === 'admin';

    if (loading) {
        return <div class="p-8 text-center text-gray-400">Loading profile...</div>;
    }

    return (
        <div class="px-4 space-y-6 pb-20 lg:pb-6">
            {/* Header Section */}
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6">
                <div class="flex items-start lg:items-center gap-4">
                    <div class="flex flex-col">
                        <div class="flex items-center gap-3">
                            <h1 class="text-2xl lg:text-3xl font-semibold text-white">User Profile</h1>
                            <div class="hidden lg:flex items-center gap-2">
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/20 text-indigo-400">Personal</span>
                            </div>
                        </div>
                        <p class="text-gray-400 mt-1 text-sm lg:text-base">Manage your account settings and preferences</p>
                    </div>
                </div>

                {/* Action Buttons */}
                <div class="flex items-center gap-3">
                    {editMode ? (
                        <>
                            <button
                                onClick={() => setEditMode(false)}
                                class="px-4 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors text-gray-400 hover:text-white text-sm font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                class="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 transition-colors text-white text-sm font-medium flex items-center gap-2"
                            >
                                {saving ? (
                                    <>
                                        <div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Saving...
                                    </>
                                ) : (
                                    'Save Changes'
                                )}
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={() => setEditMode(true)}
                            class="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 transition-colors text-white text-sm font-medium flex items-center gap-2"
                        >
                            <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Edit Profile
                        </button>
                    )}
                </div>
            </div>

            {/* Main Grid Layout */}
            <div class="grid lg:grid-cols-12 gap-6 w-full">
                {/* Left Column - Profile Info */}
                <div class="w-full lg:col-span-8 space-y-6">
                    {/* Personal Information */}
                    <div class="w-full rounded-xl bg-white/[0.05] border border-white/[0.05] overflow-hidden">
                        <div class="p-6 border-b border-white/[0.05]">
                            <h2 class="text-lg font-semibold text-white">Personal Information</h2>
                        </div>
                        <div class="p-6">
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div>
                                    <label class="block text-sm font-medium text-gray-300 mb-2">Display Name</label>
                                    <input
                                        type="text"
                                        value={formData.displayName}
                                        onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                                        disabled={!editMode}
                                        class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                        placeholder="Enter your display name"
                                    />
                                </div>
                                <div>
                                    <label class="block text-sm font-medium text-gray-300 mb-2">Email</label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        disabled
                                        class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-gray-400 placeholder-gray-400 opacity-50 cursor-not-allowed"
                                        placeholder="your@email.com"
                                    />
                                </div>
                                <div>
                                    <label class="block text-sm font-medium text-gray-300 mb-2">Phone Number</label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                        disabled={!editMode}
                                        class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                        placeholder="+1 (555) 123-4567"
                                    />
                                </div>
                                <div>
                                    <label class="block text-sm font-medium text-gray-300 mb-2">Location</label>
                                    <input
                                        type="text"
                                        value={formData.location}
                                        onChange={(e) => setFormData({...formData, location: e.target.value})}
                                        disabled={!editMode}
                                        class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                        placeholder="City, Country"
                                    />
                                </div>
                                <div class="sm:col-span-2">
                                    <label class="block text-sm font-medium text-gray-300 mb-2">Bio</label>
                                    <textarea
                                        value={formData.bio}
                                        onChange={(e) => setFormData({...formData, bio: e.target.value})}
                                        disabled={!editMode}
                                        rows="3"
                                        class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed resize-none"
                                        placeholder="Tell us about yourself..."
                                    />
                                </div>
                                <div class="sm:col-span-2">
                                    <label class="block text-sm font-medium text-gray-300 mb-2">Gemini API Key</label>
                                    <div class="flex gap-2">
                                        <input
                                            type="password"
                                            value={formData.geminiApiKey}
                                            onChange={(e) => setFormData({...formData, geminiApiKey: e.target.value})}
                                            disabled={!editMode}
                                            class="flex-1 px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                            placeholder="Enter your Gemini API key for AI features"
                                        />
                                        {editMode && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const newKey = prompt('Enter your Gemini API key:');
                                                    if (newKey) {
                                                        setFormData({...formData, geminiApiKey: newKey});
                                                    }
                                                }}
                                                class="px-4 py-3 rounded-lg bg-indigo-500 hover:bg-indigo-600 transition-colors text-white text-sm font-medium"
                                            >
                                                Set
                                            </button>
                                        )}
                                    </div>
                                    <p class="text-xs text-gray-500 mt-1">Required for AI-powered event extraction from text, images, and PDFs</p>
                                </div>
                            </div>
                        </div>
                    </div>


                </div>

                {/* Right Sidebar */}
                <div class="w-full lg:col-span-4 space-y-6">
                    {/* Account Actions */}
                    <div class="w-full rounded-xl bg-white/[0.05] border border-white/[0.05] overflow-hidden">
                        <div class="p-6 border-b border-white/[0.05]">
                            <h2 class="text-lg font-semibold text-white">Account Actions</h2>
                        </div>
                        <div class="p-6">
                            <div class="space-y-3">
                                <button 
                                    onClick={() => setShowPasswordModal(true)}
                                    class="w-full px-4 py-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors text-gray-400 hover:text-white text-sm font-medium flex items-center gap-3"
                                >
                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                    </svg>
                                    Change Password
                                </button>
                                <button 
                                    onClick={() => setShowDeleteModal(true)}
                                    class="w-full px-4 py-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 transition-colors text-red-400 hover:text-red-300 text-sm font-medium flex items-center gap-3"
                                >
                                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                    Delete Account
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Team Management */}
                    <div class="w-full rounded-xl bg-white/[0.05] border border-white/[0.05] overflow-hidden">
                        <div class="p-6 border-b border-white/[0.05]">
                            <div class="flex items-center justify-between">
                                <h2 class="text-lg font-semibold text-white">Team Management</h2>
                                {isAdmin && (
                                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/20 text-indigo-400">
                                        Admin
                                    </span>
                                )}
                            </div>
                        </div>
                        <div class="p-6">
                            {loadingTeam ? (
                                <div class="flex items-center justify-center py-8">
                                    <div class="flex items-center gap-3">
                                        <div class="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                        <span class="text-gray-400 text-sm">Loading team members...</span>
                                    </div>
                                </div>
                            ) : teamMembers.length === 0 ? (
                                <div class="text-center py-8">
                                    <div class="w-16 h-16 mx-auto mb-4 rounded-xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/[0.08] flex items-center justify-center">
                                        <svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                        </svg>
                                    </div>
                                    <p class="text-gray-400 text-sm">No team members found</p>
                                </div>
                            ) : (
                                <div class="space-y-2 h-[140px] overflow-y-auto pr-2">
                                    {teamMembers.map(member => (
                                        <div key={member.id} class="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05] hover:bg-white/[0.05] transition-colors">
                                            <div class="flex items-center gap-3">
                                                <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/[0.08] flex items-center justify-center text-xs font-semibold text-white">
                                                    {generateAvatar(member.displayName || member.email)}
                                                </div>
                                                <div class="min-w-0">
                                                    <div class="text-sm font-medium text-white truncate">
                                                        {member.displayName || member.email?.split('@')[0] || 'Unknown User'}
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="flex items-center gap-2">
                                                {isAdmin ? (
                                                    <select
                                                        value={member.role || 'member'}
                                                        onChange={(e) => {
                                                            console.log('Role change triggered for member:', member.id, 'from:', member.role, 'to:', e.target.value);
                                                            handleRoleChange(member.id, e.target.value);
                                                        }}
                                                        disabled={roleChangeLoading || member.id === userData?.id}
                                                        class="px-2 py-1 text-xs rounded-lg bg-white/[0.05] border border-white/[0.05] text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        <option value="member">Member</option>
                                                        <option value="admin">Admin</option>
                                                        <option value="manager">Manager</option>
                                                        <option value="lead">Team Lead</option>
                                                    </select>
                                                ) : (
                                                    <span class={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                                        member.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                                                        member.role === 'manager' ? 'bg-purple-500/20 text-purple-400' :
                                                        member.role === 'lead' ? 'bg-blue-500/20 text-blue-400' :
                                                        'bg-gray-500/20 text-gray-400'
                                                    }`}>
                                                        {member.role || 'member'}
                                                    </span>
                                                )}
                                                {member.id === userData?.id && (
                                                    <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400">
                                                        You
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {!isAdmin && (
                                <div class="mt-4 p-3 rounded-lg bg-white/[0.02] border border-white/[0.05]">
                                    <div class="flex items-start gap-3">
                                        <svg class="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <div class="text-xs text-gray-400">
                                            <p class="font-medium mb-1">Role Management</p>
                                            <p>Only administrators can change user roles. Contact your admin to request role changes.</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Change Password Modal */}
            {showPasswordModal && (
                <div class="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4" onClick={() => setShowPasswordModal(false)}>
                    <div class="bg-gradient-to-br from-gray-900/95 via-gray-900/90 to-gray-800/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                        <div class="p-6 border-b border-white/[0.08]">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 class="text-lg font-semibold text-white">Change Password</h2>
                                    <p class="text-sm text-gray-400">Update your account password</p>
                                </div>
                            </div>
                        </div>
                        <form onSubmit={handleChangePassword} class="p-6 space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-300 mb-2">Current Password</label>
                                <input
                                    type="password"
                                    value={passwordForm.currentPassword}
                                    onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                                    required
                                    class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                    placeholder="Enter current password"
                                />
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-300 mb-2">New Password</label>
                                <input
                                    type="password"
                                    value={passwordForm.newPassword}
                                    onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                                    required
                                    class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                    placeholder="Enter new password"
                                />
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-300 mb-2">Confirm New Password</label>
                                <input
                                    type="password"
                                    value={passwordForm.confirmPassword}
                                    onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                                    required
                                    class="w-full px-4 py-3 rounded-lg bg-white/[0.05] border border-white/[0.05] text-white placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                    placeholder="Confirm new password"
                                />
                            </div>
                            <div class="flex items-center justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowPasswordModal(false)}
                                    class="px-4 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors text-gray-400 hover:text-white text-sm font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={passwordLoading}
                                    class="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 transition-colors text-white text-sm font-medium flex items-center gap-2"
                                >
                                    {passwordLoading ? (
                                        <>
                                            <div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            Updating...
                                        </>
                                    ) : (
                                        'Update Password'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Account Modal */}
            {showDeleteModal && (
                <div class="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4" onClick={() => setShowDeleteModal(false)}>
                    <div class="bg-gradient-to-br from-gray-900/95 via-gray-900/90 to-gray-800/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                        <div class="p-6 border-b border-white/[0.08]">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500/20 to-red-600/20 border border-red-500/20 flex items-center justify-center text-red-400">
                                    <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 class="text-lg font-semibold text-white">Delete Account</h2>
                                    <p class="text-sm text-gray-400">This action cannot be undone</p>
                                </div>
                            </div>
                        </div>
                        <div class="p-6 space-y-4">
                            <div class="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                                <div class="flex items-start gap-3">
                                    <svg class="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                    </svg>
                                    <div class="text-sm text-red-300">
                                        <p class="font-medium mb-1">Warning:</p>
                                        <ul class="list-disc list-inside space-y-1 text-xs">
                                            <li>All your assigned tasks will be permanently deleted</li>
                                            <li>Your account data will be removed from the system</li>
                                            <li>You will be logged out immediately</li>
                                            <li>This action cannot be reversed</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            <div class="flex items-center justify-end gap-3 pt-4">
                                <button
                                    onClick={() => setShowDeleteModal(false)}
                                    class="px-4 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors text-gray-400 hover:text-white text-sm font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDeleteAccount}
                                    disabled={deleteLoading}
                                    class="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 disabled:opacity-50 transition-colors text-white text-sm font-medium flex items-center gap-2"
                                >
                                    {deleteLoading ? (
                                        <>
                                            <div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            Deleting...
                                        </>
                                    ) : (
                                        'Delete Account'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserProfile; 