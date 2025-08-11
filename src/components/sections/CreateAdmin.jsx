import { h } from 'preact';
import { useState } from 'preact/hooks';
import { auth, db, checkMasterEmail } from '../../services/firebase.js';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { sendAdminVerificationOTP } from '../../services/emailjs.js';
import { useToast } from '../Toast.jsx';

const CreateAdmin = ({ onBack, onLogin }) => {
    const [otp, setOtp] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [showOTPField, setShowOTPField] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otpInput, setOtpInput] = useState('');
    const { show: showToast } = useToast();

    const getErrorMessage = (errorCode) => {
        switch (errorCode) {
            case 'auth/email-already-in-use':
                return 'An account with this email already exists.';
            case 'auth/invalid-email':
                return 'Invalid email address format.';
            case 'auth/operation-not-allowed':
                return 'Account creation is currently disabled.';
            case 'auth/weak-password':
                return 'Password is too weak. Please use a stronger password.';
            default:
                return 'An error occurred during account creation. Please try again.';
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsLoading(true);

        try {
            if (!otp) {
                // Fetch master email from Firestore
                const masterEmail = await checkMasterEmail();
                if (!masterEmail) {
                    showToast('Master email is not set. Please contact support.', 'error');
                    return;
                }
                // Send OTP to master email using the new unified function
                const response = await sendAdminVerificationOTP(masterEmail, email);
                if (response.success) {
                    setOtp(response.otp);
                    setShowOTPField(true);
                    showToast('OTP sent to the master email. Please check the master email inbox.', 'success');
                    return;
                }
                showToast('Failed to send OTP. Please try again.', 'error');
                return;
            }

            // Verify OTP and create admin
            if (otpInput === otp) {
                try {
                    // Create user with email and password
                    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                    
                    // Set user role as admin in Firestore
                    await setDoc(doc(db, 'users', userCredential.user.uid), {
                        email,
                        role: 'admin'
                    });

                    showToast('Admin account created successfully! Redirecting...', 'success');
                    setTimeout(() => {
                        window.location.href = '/login';
                    }, 1500);
                } catch (error) {
                    showToast(getErrorMessage(error.code), 'error');
                }
            } else {
                showToast('Invalid OTP. Please try again.', 'error');
            }
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const getButtonText = () => {
        if (isLoading) {
            return !otp ? 'Sending OTP...' : 'Verifying...';
        }
        return !otp ? 'Send OTP' : 'Create Account';
    };

    return (
        <div class="min-h-screen flex bg-black">
            {/* Left Side - Information */}
            <div class="hidden lg:flex w-1/2 bg-gradient-to-br from-gray-900 to-black items-center rounded-r-[150px] justify-center p-12">
                <div class="max-w-lg">
                    <h2 class="text-4xl font-mono-display font-bold text-white mb-8 leading-tight">
                        Create Admin Account
                    </h2>
                    <p class="text-gray-400 text-lg mb-12 leading-relaxed">
                        Set up an administrator account with enhanced privileges to manage your organization's workflow and team members.
                    </p>
                    <div class="space-y-8">
                        <div class="flex items-start space-x-6 bg-gray-800/30 rounded-xl p-6 backdrop-blur-sm">
                            <div class="flex-shrink-0">
                                <div class="p-3 bg-gray-500/20 rounded-lg">
                                    <svg class="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                </div>
                            </div>
                            <div>
                                <h3 class="text-xl font-semibold text-white mb-2">Enhanced Access</h3>
                                <p class="text-gray-400 leading-relaxed">Full administrative control over workspace settings and user management.</p>
                            </div>
                        </div>
                        <div class="flex items-start space-x-6 bg-gray-800/30 rounded-xl p-6 backdrop-blur-sm">
                            <div class="flex-shrink-0">
                                <div class="p-3 bg-gray-500/20 rounded-lg">
                                    <svg class="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                                    </svg>
                                </div>
                            </div>
                            <div>
                                <h3 class="text-xl font-semibold text-white mb-2">Advanced Controls</h3>
                                <p class="text-gray-400 leading-relaxed">Configure system settings and manage team permissions with ease.</p>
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
                        <h2 class="text-3xl font-bold text-white mb-3">Create Admin Account</h2>
                        <p class="text-gray-400 text-lg">Set up your administrator credentials</p>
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
                                        disabled={showOTPField}
                                        class="block w-full pl-10 pr-3 py-4 border border-gray-700 rounded-xl
                                        bg-gray-900/50 text-white placeholder-gray-400 
                                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                                        transition-all duration-200 backdrop-blur-sm
                                        hover:border-gray-600 disabled:opacity-50"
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
                                        disabled={showOTPField}
                                        class="block w-full pl-10 pr-3 py-4 border border-gray-700 rounded-xl
                                        bg-gray-900/50 text-white placeholder-gray-400 
                                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                                        transition-all duration-200 backdrop-blur-sm
                                        hover:border-gray-600 disabled:opacity-50"
                                        placeholder="Create a strong password"
                                    />
                                </div>
                            </div>
                            
                            {showOTPField && (
                                <div class="otp-field animate-fade-in">
                                    <label for="otp" class="block text-sm font-medium text-gray-400 mb-2">Verification Code</label>
                                    <div class="relative">
                                        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <svg class="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                            </svg>
                                        </div>
                                        <input 
                                            id="otp" 
                                            name="otp" 
                                            type="text" 
                                            value={otpInput}
                                            onChange={(e) => setOtpInput(e.target.value)}
                                            class="block w-full pl-10 pr-3 py-4 border border-gray-700 rounded-xl
                                            bg-gray-900/50 text-white placeholder-gray-400 
                                            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                                            transition-all duration-200 backdrop-blur-sm
                                            hover:border-gray-600"
                                            placeholder="Enter verification code"
                                        />
                                    </div>
                                </div>
                            )}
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
                                    <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                )}
                                {getButtonText()}
                            </button>
                        </div>

                        <div class="text-center">
                            <p class="text-sm text-gray-400">
                                Already have an account? 
                                <a 
                                    href="#" 
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (onLogin) onLogin();
                                    }}
                                    class="font-medium text-white hover:text-gray-300 transition-colors duration-200"
                                >
                                    Sign in here
                                </a>
                            </p>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default CreateAdmin; 