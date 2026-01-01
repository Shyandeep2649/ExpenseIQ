
import React, { useState, useEffect } from 'react';
import { GlassCard, NeonButton } from './UIComponents';
import { ShieldCheck, Mail, Lock, AlertCircle, CheckCircle2, Eye, EyeOff, Smartphone, Clock } from './Icons';
import { supabase } from '../services/supabaseClient';

interface AuthScreenProps {
  initialMode?: 'login' | 'signup' | 'forgot' | 'updatePassword';
  onCompleteRecovery?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ initialMode = 'login', onCompleteRecovery }) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot' | 'verifyOtp' | 'updatePassword'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Timer for OTP resend cooldown
  useEffect(() => {
    let interval: any;
    if (cooldown > 0) {
      interval = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cooldown]);

  // Determine the correct redirect URL based on environment
  const getRedirectUrl = () => {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:3000';
    }
    return 'expenseiq://auth-callback';
  };

  const sanitizeError = (rawMessage: string): string => {
    const msg = rawMessage.toLowerCase();
    if (msg.includes('supabase') || msg.includes('database') || msg.includes('postgres')) {
      return 'ExpenseIQ System Error. Please try again later.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Access restricted. Please verify your email via the link sent by ExpenseIQ.';
    }
    if (msg.includes('invalid login credentials')) {
      return 'Invalid ExpenseIQ ID or Passkey.';
    }
    if (msg.includes('user already registered')) {
      return 'This ExpenseIQ ID is already in use. Please sign in.';
    }
    if (msg.includes('token') || msg.includes('otp')) {
      return 'Invalid or expired access code. Please try again.';
    }
    return rawMessage;
  };

  const validateInputs = () => {
    if (!email.trim() && authMode !== 'updatePassword') return "ExpenseIQ ID (Email) is required.";
    if (authMode !== 'forgot' && authMode !== 'verifyOtp') {
        const passToValidate = authMode === 'updatePassword' ? newPassword : password;
        if (!passToValidate.trim()) return "Passkey is required.";
        if (passToValidate.length < 6) return "Passkey must be at least 6 characters.";
        
        if (authMode === 'updatePassword' && newPassword !== confirmPassword) {
            return "Passkeys do not match.";
        }
    }
    if (authMode === 'verifyOtp' && otp.length < 6) {
        return "Please enter the 6-digit access code.";
    }
    return null;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateInputs();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
    } catch (err: any) {
      setError(sanitizeError(err.message || "Authentication failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const validationError = validateInputs();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const { error, data } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: getRedirectUrl(),
        },
      });

      if (error) throw error;
      
      if (data.user && !data.session) {
        setMessage(`ExpenseIQ Profile created! We've sent a secure verification link to ${email}. Please confirm to activate your terminal.`);
      } else if (data.user && data.session) {
        setMessage('ExpenseIQ Registration successful! Initializing session...');
      }
    } catch (err: any) {
      console.error("Signup Error:", err);
      setError(sanitizeError(err.message || "Registration failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
        setError("ExpenseIQ ID is required to reset access.");
        return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      // Trigger password reset email which contains the OTP token
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      
      setMessage("Access code sent. Check your secure inbox.");
      setAuthMode('verifyOtp');
      setCooldown(60); // Start 60s cooldown
    } catch (err: any) {
      setError(sanitizeError(err.message || "Reset request failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 6) {
      setError("Invalid code format.");
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      // Verify the token. If successful, this signs the user in.
      const { error, data } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'recovery',
      });

      if (error) throw error;

      setMessage("Code verified. Establishing secure connection...");
      // Delay slightly for UX before showing password update screen
      setTimeout(() => {
        setAuthMode('updatePassword');
        setMessage(null);
      }, 1000);

    } catch (err: any) {
      setError(sanitizeError(err.message || "Verification failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim() || newPassword.length < 6) {
        setError("New Passkey must be at least 6 characters.");
        return;
    }
    if (newPassword !== confirmPassword) {
        setError("Passkeys do not match.");
        return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setMessage("ExpenseIQ Passkey updated successfully! Session verified.");
      setTimeout(() => {
        if (onCompleteRecovery) onCompleteRecovery();
      }, 2000);
    } catch (err: any) {
      setError(sanitizeError(err.message || "Passkey update failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getRedirectUrl(), 
          skipBrowserRedirect: false,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setError(sanitizeError(err.message || "Third-party authentication failed."));
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch(authMode) {
      case 'updatePassword': return 'Secure Passkey Restoration';
      case 'signup': return 'New Profile Generation';
      case 'forgot': return 'Access Recovery Protocol';
      case 'verifyOtp': return 'Identity Verification';
      default: return 'Secure Financial Access Terminal';
    }
  };

  return (
    <div className="min-h-screen bg-darkBg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-neonBlue/10 rounded-full blur-[120px]"></div>

      <GlassCard className="w-full max-w-md p-8 border-neonBlue/30 shadow-[0_0_50px_rgba(0,0,0,0.5)] z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-neonBlue/10 flex items-center justify-center text-neonBlue mx-auto mb-4 animate-float">
            <ShieldCheck size={32} />
          </div>
          <h1 className="text-3xl font-display font-semibold tracking-wide text-white">
            EXPENSE<span className="text-neonBlue">IQ</span>
          </h1>
          <p className="text-sm text-gray-400 mt-2 font-medium">
            {getTitle()}
          </p>
        </div>

        {authMode === 'updatePassword' ? (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
             <div>
                <label className="text-xs font-medium text-white uppercase tracking-wider mb-2 block">New Passkey</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 text-gray-500" size={16} />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-black/40 border border-white/20 rounded-xl p-3 pl-10 pr-10 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors font-regular"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-gray-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="text-xs font-medium text-white uppercase tracking-wider mb-2 block">Confirm Passkey</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 text-gray-500" size={16} />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-black/40 border border-white/20 rounded-xl p-3 pl-10 pr-10 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors font-regular"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {message && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{message}</span>
                </div>
              )}
              <NeonButton 
                className="w-full flex items-center justify-center gap-2"
                disabled={loading}
              >
                {loading ? 'Securing terminal...' : 'Set New Passkey'}
              </NeonButton>
          </form>
        ) : (
          <form onSubmit={(e) => {
             if (authMode === 'forgot') handleResetRequest(e);
             else if (authMode === 'verifyOtp') handleVerifyOtp(e);
             else if (authMode === 'signup') handleSignUp(e);
             else handleLogin(e);
          }} className="space-y-4">
            
            {/* Email Field - Hidden or Readonly in Verify Mode */}
            {authMode !== 'verifyOtp' && (
              <div>
                <label className="text-xs font-medium text-white uppercase tracking-wider mb-2 block">ExpenseIQ ID</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 text-gray-500" size={16} />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError(null);
                    }}
                    placeholder="user@expenseiq.app"
                    autoComplete="email"
                    className="w-full bg-black/40 border border-white/20 rounded-xl p-3 pl-10 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors font-regular"
                  />
                </div>
              </div>
            )}

            {/* OTP Input for Verification Mode */}
            {authMode === 'verifyOtp' && (
              <div className="animate-in fade-in slide-in-from-right-4">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-medium text-white uppercase tracking-wider block">One-Time Access Code</label>
                  <span className="text-[10px] text-gray-400">{email}</span>
                </div>
                <div className="relative">
                  <Smartphone className="absolute left-3 top-3.5 text-gray-500" size={16} />
                  <input 
                    type="text" 
                    value={otp}
                    onChange={(e) => {
                       const val = e.target.value.replace(/[^0-9]/g, '');
                       if (val.length <= 6) setOtp(val);
                       setError(null);
                    }}
                    placeholder="000000"
                    className="w-full bg-black/40 border border-white/20 rounded-xl p-3 pl-10 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors font-mono text-center tracking-[0.5em] text-lg"
                    autoFocus
                  />
                </div>
                <div className="text-center mt-2">
                   <button 
                      type="button"
                      onClick={(e) => !cooldown && handleResetRequest(e)}
                      disabled={cooldown > 0}
                      className={`text-xs font-medium transition-colors ${cooldown > 0 ? 'text-gray-600 cursor-not-allowed' : 'text-neonBlue hover:text-white'}`}
                   >
                      {cooldown > 0 ? (
                        <span className="flex items-center justify-center gap-1">
                           <Clock size={10} /> Resend in {cooldown}s
                        </span>
                      ) : (
                        "Resend Code"
                      )}
                   </button>
                </div>
              </div>
            )}

            {/* Password Field - Hidden in Forgot/Verify Mode */}
            {authMode !== 'forgot' && authMode !== 'verifyOtp' && (
              <div>
                <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-medium text-white uppercase tracking-wider block">Passkey</label>
                    <button 
                        type="button"
                        onClick={() => { setAuthMode('forgot'); setError(null); setMessage(null); }}
                        className="text-[10px] text-neonBlue hover:text-white transition-colors font-bold uppercase"
                    >
                        Forgot?
                    </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 text-gray-500" size={16} />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full bg-black/40 border border-white/20 rounded-xl p-3 pl-10 pr-10 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors font-regular"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-gray-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs animate-in fade-in slide-in-from-top-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs animate-in fade-in slide-in-from-top-2">
                <CheckCircle2 size={14} className="shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <div className="pt-2 space-y-3">
              <NeonButton 
                className="w-full flex items-center justify-center gap-2"
                disabled={loading}
              >
                {loading ? 'Processing...' : 
                 authMode === 'forgot' ? 'Send Access Code' : 
                 authMode === 'verifyOtp' ? 'Verify & Secure' :
                 authMode === 'signup' ? 'Create ID' : 'Initialize Session'}
              </NeonButton>

              {authMode !== 'forgot' && authMode !== 'verifyOtp' && (
                <>
                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-white/10"></div>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-[#0e0e15] px-2 text-white rounded-sm font-medium">Or access via</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-white text-black font-medium flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26-1.19-.58z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                    Continue with Google
                  </button>
                  
                  <button 
                    type="button"
                    onClick={() => { setAuthMode(authMode === 'signup' ? 'login' : 'signup'); setError(null); setMessage(null); }}
                    disabled={loading}
                    className="w-full py-3 rounded-xl border border-white/10 hover:bg-white/5 text-sm font-medium text-gray-400 hover:text-white transition-colors mt-2"
                  >
                    {authMode === 'signup' ? 'Back to Login' : 'Create ExpenseIQ ID'}
                  </button>
                </>
              )}

              {(authMode === 'forgot' || authMode === 'verifyOtp') && (
                  <button 
                    type="button"
                    onClick={() => { setAuthMode('login'); setError(null); setMessage(null); setOtp(''); }}
                    className="w-full py-3 text-sm font-medium text-neonBlue hover:text-white transition-colors mt-2"
                  >
                    Back to Login
                  </button>
              )}
            </div>
          </form>
        )}
      </GlassCard>
    </div>
  );
};
