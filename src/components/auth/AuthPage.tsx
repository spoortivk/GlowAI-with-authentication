import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Mail, 
  Lock, 
  User as UserIcon, 
  Phone, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Scan, 
  Activity, 
  HeartHandshake,
  Calendar
} from 'lucide-react';
import { 
  loginWithEmail, 
  signupWithEmail, 
  sendPasswordReset, 
  formatAuthError,
  getUserProfile
} from '../../lib/firebase';
import { User } from 'firebase/auth';

interface AuthPageProps {
  onAuthSuccess: (user: User) => void;
  initialMode?: 'login' | 'signup';
  onGuestContinue?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ 
  onAuthSuccess, 
  initialMode = 'login'
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);

  // Form states
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('glowai_remembered_email') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [age, setAge] = useState<number | undefined>(22);
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return localStorage.getItem('glowai_remember_me') === 'true';
    } catch {
      return false;
    }
  });

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
  }, [mode]);

  // Validation
  const validateEmail = (val: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!validateEmail(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      if (rememberMe) {
        localStorage.setItem('glowai_remembered_email', cleanEmail);
        localStorage.setItem('glowai_remember_me', 'true');
      } else {
        localStorage.removeItem('glowai_remembered_email');
        localStorage.removeItem('glowai_remember_me');
      }

      const user = await loginWithEmail(cleanEmail, password);
      const profile = await getUserProfile(user.uid);
      const displayName = profile?.name || user.displayName || 'there';

      setSuccessMessage(`Welcome back, ${displayName}! 👋\nYou're logged in with your registered account.`);
      setTimeout(() => {
        onAuthSuccess(user);
      }, 1100);
    } catch (err: any) {
      console.error('Login error:', err);
      setErrorMessage(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phoneNumber.trim();

    if (!cleanName) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!cleanEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!validateEmail(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!cleanPhone) {
      setErrorMessage('Please enter your phone number.');
      return;
    }
    if (!age || isNaN(age) || age < 1 || age > 120) {
      setErrorMessage('Please enter a valid age (between 1 and 120).');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter a password.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please recheck.');
      return;
    }

    setIsLoading(true);
    try {
      if (rememberMe) {
        localStorage.setItem('glowai_remembered_email', cleanEmail);
        localStorage.setItem('glowai_remember_me', 'true');
      }

      const user = await signupWithEmail(
        cleanEmail, 
        password, 
        cleanName, 
        cleanPhone, 
        age
      );
      setSuccessMessage(`Account created successfully! Welcome to GlowAI, ${cleanName} ✨`);
      setTimeout(() => {
        onAuthSuccess(user);
      }, 1100);
    } catch (err: any) {
      console.error('Signup error:', err);
      setErrorMessage(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !validateEmail(cleanEmail)) {
      setErrorMessage('Please enter a valid email address to receive the password reset link.');
      return;
    }

    setIsLoading(true);
    try {
      await sendPasswordReset(cleanEmail);
      setSuccessMessage('Password reset email sent. Check your inbox 📩');
    } catch (err: any) {
      console.error('Password reset error:', err);
      setErrorMessage(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] bg-cyber-glow bg-tech-grid text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden selection:bg-teal-400 selection:text-slate-950">
      
      {/* High-Tech Glowing Ambient Aurora Background Orbs */}
      <div className="fixed -top-32 left-1/4 w-[38rem] h-[38rem] bg-gradient-to-br from-teal-500/20 via-emerald-500/10 to-transparent rounded-full blur-[140px] pointer-events-none -z-10 animate-float-orb-1" />
      <div className="fixed -bottom-32 right-1/4 w-[36rem] h-[36rem] bg-gradient-to-bl from-cyan-500/15 via-blue-500/10 to-transparent rounded-full blur-[130px] pointer-events-none -z-10 animate-float-orb-2" />

      {/* Main Glassmorphism Auth Container */}
      <div className="w-full max-w-5xl rounded-3xl glass-card-luxury border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative z-10 backdrop-blur-2xl">
        
        {/* ============================================================ */}
        {/* LEFT SIDE: GlowAI Branding & Skincare AI Visualization       */}
        {/* ============================================================ */}
        <div className="lg:col-span-5 bg-gradient-to-b from-slate-900/90 via-slate-950/95 to-[#020617] p-8 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10 relative overflow-hidden">
          
          {/* Subtle Cyber Grid & Glowing Watermark in Left Panel */}
          <div className="absolute inset-0 bg-tech-grid opacity-20 pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Header & Logo */}
          <div className="relative z-10">
            <div className="flex items-center gap-3.5 mb-6">
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-400 via-emerald-400 to-cyan-400 flex items-center justify-center text-slate-950 shadow-lg shadow-teal-500/25 ring-1 ring-white/20">
                  <Sparkles className="w-6 h-6 fill-slate-950" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-slate-950 shadow-[0_0_8px_#34d399]" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-1.5 font-display">
                  GLOW<span className="text-gradient-teal">AI</span>
                </h1>
                <p className="text-[10px] text-teal-400 font-extrabold tracking-widest uppercase font-mono">
                  AI-Powered Skin Intelligence
                </p>
              </div>
            </div>

            {/* Tagline */}
            <div className="space-y-2 mt-4">
              <h2 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight leading-snug font-display">
                Understand your skin.<br />
                <span className="text-gradient-teal">Personalize your glow.</span>
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Clinical AI-powered facial mapping, biomarker telemetry, and tailored dermatological routine intelligence.
              </p>
            </div>
          </div>

          {/* Center Visual: Animated AI Facial Scanner Telemetry Card */}
          <div className="relative z-10 my-8">
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-teal-500/20 shadow-xl space-y-3 relative overflow-hidden backdrop-blur-md">
              {/* Laser scan line animation */}
              <div className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-teal-400 to-transparent animate-laser-scan opacity-70" />
              
              <div className="flex items-center justify-between text-[11px] font-bold text-teal-300">
                <span className="flex items-center gap-1.5">
                  <Scan className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
                  <span>Optical Biomarker Scanning</span>
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300">
                  Active
                </span>
              </div>

              {/* Progress bars simulating diagnostic channels */}
              <div className="space-y-2 text-[10px] text-slate-400 font-medium">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Epidermal Barrier Health</span>
                    <span className="text-teal-300 font-mono">92% Fortified</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-gradient-to-r from-teal-400 to-emerald-400 h-1.5 rounded-full w-[92%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Hydration & Moisture Index</span>
                    <span className="text-teal-300 font-mono">88% Optimal</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-gradient-to-r from-cyan-400 to-teal-400 h-1.5 rounded-full w-[88%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Pore Clarity & Sebum Balance</span>
                    <span className="text-emerald-300 font-mono">85% Clear</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-gradient-to-r from-emerald-400 to-teal-400 h-1.5 rounded-full w-[85%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Security Badge */}
          <div className="relative z-10 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Powered by Google Firebase</span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">End-to-End Encrypted</span>
          </div>

        </div>

        {/* ============================================================ */}
        {/* RIGHT SIDE: Interactive Auth Forms (Login / Signup / Reset)  */}
        {/* ============================================================ */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-slate-950/60 backdrop-blur-xl">
          
          {/* Navigation Pill between Login and Create Account */}
          {mode !== 'forgot' && (
            <div className="flex items-center gap-1.5 p-1 bg-slate-900/90 rounded-2xl border border-slate-800 mb-8 max-w-xs">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-md shadow-teal-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                  mode === 'signup'
                    ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-md shadow-teal-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Error Message Toast */}
          <AnimatePresence>
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-start gap-2.5 shadow-lg"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{errorMessage}</span>
              </motion.div>
            )}

            {successMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2.5 shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="flex-1 whitespace-pre-line leading-relaxed">{successMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ============================================================ */}
          {/* 1. SIGN IN FORM                                              */}
          {/* ============================================================ */}
          {mode === 'login' && (
            <motion.div
              key="mode-login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-6">
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>Welcome back</span>
                  <span className="animate-bounce">👋</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Sign in with your email and password to access your personalized diagnostic scans.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {/* Email input */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-teal-400" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 text-sm font-medium transition-all"
                  />
                </div>

                {/* Password input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-teal-400" />
                      <span>Password</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-xs text-teal-400 hover:text-teal-300 font-semibold transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 text-sm font-medium transition-all pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1 transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me Checkbox */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-teal-500 focus:ring-teal-500/20 focus:ring-offset-0 transition-colors accent-teal-400"
                    />
                    <span className="text-xs text-slate-300 font-medium">Remember me</span>
                  </label>
                </div>

                {/* Sign In Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm tracking-wide transition-all shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>SIGN IN</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* Alternative switch to Sign Up */}
                <div className="text-center pt-3 text-xs text-slate-400">
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="text-teal-400 hover:text-teal-300 font-bold underline underline-offset-4 cursor-pointer"
                  >
                    Create account
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* 2. SIGN UP / CREATE ACCOUNT FORM                            */}
          {/* ============================================================ */}
          {mode === 'signup' && (
            <motion.div
              key="mode-signup"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-5">
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>Create Account</span>
                  <span className="text-teal-400">✨</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Start your intelligent clinical skin diagnostic journey with GlowAI.
                </p>
              </div>

              <form onSubmit={handleSignup} className="space-y-3.5">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-teal-400" />
                    <span>Full Name</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Spoorti"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium transition-all"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-teal-400" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium transition-all"
                  />
                </div>

                {/* Phone Number & Age (2-col) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-teal-400" />
                      <span>Phone Number</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-teal-400" />
                      <span>Age</span>
                    </label>
                    <input
                      type="number"
                      required
                      min="10"
                      max="120"
                      value={age || ''}
                      onChange={(e) => setAge(e.target.value ? parseInt(e.target.value, 10) : undefined)}
                      placeholder="e.g. 22"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium transition-all"
                    />
                  </div>
                </div>

                {/* Password & Confirm Password (2-col) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-teal-400" />
                      <span>Password</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium transition-all pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-teal-400" />
                      <span>Confirm Password</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium transition-all pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Create Account Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm tracking-wide transition-all shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed mt-3"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>CREATE MY GLOWAI ACCOUNT</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* Already have an account link */}
                <div className="text-center pt-2 text-xs text-slate-400">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="text-teal-400 hover:text-teal-300 font-bold underline underline-offset-4 cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* 3. FORGOT PASSWORD FORM                                      */}
          {/* ============================================================ */}
          {mode === 'forgot' && (
            <motion.div
              key="mode-forgot"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-6">
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>Reset Password</span>
                  <span>📩</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Enter your registered email address and we'll send you an official Firebase password reset link.
                </p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-teal-400" />
                    <span>Your Account Email</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm tracking-wide transition-all shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Sending reset email...</span>
                    </>
                  ) : (
                    <>
                      <span>SEND PASSWORD RESET LINK</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="text-center pt-3 text-xs text-slate-400">
                  Remember your password?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="text-teal-400 hover:text-teal-300 font-bold underline underline-offset-4 cursor-pointer"
                  >
                    Back to Sign in
                  </button>
                </div>
              </form>
            </motion.div>
          )}

        </div>

      </div>

    </div>
  );
};
