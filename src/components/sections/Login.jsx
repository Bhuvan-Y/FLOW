import { h } from 'preact';
import { useState } from 'preact/hooks';
import { auth, db } from '../../services/firebase.js';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useToast } from '../Toast.jsx';

const Login = ({ onBack, onLoginSuccess, onCreateAdmin }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const { show: showToast } = useToast();

    const getErrorMessage = (errorCode) => {
        switch (errorCode) {
            case 'auth/invalid-email':
                return 'Invalid email address format.';
            case 'auth/user-disabled':
                return 'This account has been disabled.';
            case 'auth/user-not-found':
                return 'No account found with this email.';
            case 'auth/wrong-password':
                return 'Incorrect password.';
            default:
                return 'An error occurred during sign in. Please try again.';
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsLoading(true);

        try {
            // Sign in user
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            
            // Get user data from Firestore
            const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
            const userData = userDoc.data() || {};

            // Store user info in localStorage with the correct key
            localStorage.setItem('userData', JSON.stringify({
                email: userCredential.user.email,
                role: userData.role || 'user',
                displayName: userData.displayName || ''
            }));

            showToast('Login successful!', 'success');
            
            // Call onLoginSuccess callback
            if (onLoginSuccess) {
                setTimeout(() => {
                    onLoginSuccess();
                }, 1000);
            }
        } catch (error) {
            showToast(getErrorMessage(error.code), 'error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div class="min-h-screen flex bg-black">
            {/* Left Side - Information */}
            <div class="hidden lg:flex w-1/2 bg-gradient-to-br from-gray-900 to-black items-center rounded-r-[150px] justify-center p-12">
                <div class="max-w-lg">
                    <h2 class="text-4xl font-mono-display font-bold text-white mb-8 leading-tight">
                        Welcome to Fl😎w
                    </h2>
                    <p class="text-gray-400 text-lg mb-12 leading-relaxed">
                        Sign in to your account to manage tasks, collaborate with your team, 
                        and keep your workflow running smoothly.
                    </p>
                    <div class="space-y-8">
                        <div class="flex items-start space-x-6 bg-gray-800/30 rounded-xl p-6 backdrop-blur-sm">
                            <div class="flex-shrink-0">
                                <div class="p-3 bg-gray-500/20 rounded-lg">
                                    <svg class="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"></path>
                                    </svg>
                                </div>
                            </div>
                            <div>
                                <h3 class="text-xl font-semibold text-white mb-2">Secure Access</h3>
                                <p class="text-gray-400 leading-relaxed">Your workspace is protected with enterprise-grade security measures.</p>
                            </div>
                        </div>
                        <div class="flex items-start space-x-6 bg-gray-800/30 rounded-xl p-6 backdrop-blur-sm">
                            <div class="flex-shrink-0">
                                <div class="p-3 bg-gray-500/20 rounded-lg">
                                    <svg class="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
                                    </svg>
                                </div>
                            </div>
                            <div>
                                <h3 class="text-xl font-semibold text-white mb-2">Team Collaboration</h3>
                                <p class="text-gray-400 leading-relaxed">Work together seamlessly with your team in real-time.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Side - Form */}
            <div class="w-full lg:w-1/2 flex items-center justify-center p-8 relative">
                <button 
                    type="button" 
                    class="absolute top-6 left-6 flex items-center text-gray-400 hover:text-white bg-gray-800/60 rounded-full px-4 py-2 shadow-lg transition-all duration-200 hover:bg-gray-700/60 backdrop-blur-sm"
                    onClick={onBack}
                >
                    <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                    </svg>
                    Back
                </button>
                <div class="max-w-md w-full">
                    <div class="text-center mb-10">
                        <h2 class="text-3xl font-bold text-white mb-3">Sign in to Flow</h2>
                        <p class="text-gray-400 text-lg">Enter your credentials to continue</p>
                    </div>
                    
                    <form onSubmit={handleSubmit} class="space-y-6">
                        <div class="space-y-4">
                            <div class="relative group">
                                <label for="email" class="block text-sm font-medium text-gray-400 mb-2">Email address</label>
                                <div class="relative">
                                    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <svg class="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                                        </svg>
                                    </div>
                                    <input 
                                        id="email" 
                                        name="email" 
                                        type="email" 
                                        required 
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        class="block w-full pl-10 pr-3 py-4 border border-gray-700 rounded-xl
                                        bg-gray-900/50 text-white placeholder-gray-400 
                                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                                        transition-all duration-200 backdrop-blur-sm
                                        hover:border-gray-600"
                                        placeholder="Enter your email address"
                                    />
                                </div>
                            </div>
                            
                            <div class="relative group">
                                <label for="password" class="block text-sm font-medium text-gray-400 mb-2">Password</label>
                                <div class="relative">
                                    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <svg class="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                    </div>
                                    <input 
                                        id="password" 
                                        name="password" 
                                        type="password" 
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        class="block w-full pl-10 pr-3 py-4 border border-gray-700 rounded-xl
                                        bg-gray-900/50 text-white placeholder-gray-400 
                                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                                        transition-all duration-200 backdrop-blur-sm
                                        hover:border-gray-600"
                                        placeholder="Enter your password"
                                    />
                                </div>
                            </div>
                        </div>

                        <div class="flex items-center justify-between">
                            <div class="flex items-center">
                                <input 
                                    id="remember-me" 
                                    name="remember-me" 
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    class="h-4 w-4 text-blue-500 focus:ring-blue-500 border-gray-700 rounded bg-gray-900/50"
                                />
                                <label for="remember-me" class="ml-2 block text-sm text-gray-400">
                                    Remember me
                                </label>
                            </div>
                            <div class="text-sm">
                                <a href="#" class="font-medium text-white hover:text-gray-300 transition-colors duration-200">
                                    Forgot password?
                                </a>
                            </div>
                        </div>

                        <div>
                            <button 
                                type="submit"
                                disabled={isLoading}
                                class="group relative w-full flex justify-center items-center py-4 px-4 
                                border border-transparent text-sm font-medium rounded-xl text-black 
                                bg-white hover:bg-gray-100
                                focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
                                transition-all duration-200 shadow-lg hover:shadow-xl
                                disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading && (
                                    <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                )}
                                {isLoading ? 'Signing in...' : 'Sign in'}
                            </button>
                        </div>

                        <div class="text-center">
                            <p class="text-sm text-gray-400">
                                Need an admin account? 
                                <a 
                                    href="#" 
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (onCreateAdmin) onCreateAdmin();
                                    }}
                                    class="font-medium text-white hover:text-gray-300 transition-colors duration-200"
                                >
                                    Create one here
                                </a>
                            </p>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login; 