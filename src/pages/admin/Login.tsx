import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, ArrowLeft, Mail } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { resolvePublicImageUrl } from '../../lib/publicImages';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);
  const navigate = useNavigate();
  const { signIn, resetPassword, updatePassword, isPasswordRecovery, isConfigured } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isConfigured) {
      setError('Supabase not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      setLoading(false);
      return;
    }

    const result = await signIn(email, password);
    if (result.error) {
      setError(result.error);
    } else {
      navigate('/admin/dashboard');
    }
    setLoading(false);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetLoading(true);
    if (!isConfigured) {
      setError('Supabase not configured. Password reset email cannot be sent.');
      setResetLoading(false);
      return;
    }
    const result = await resetPassword(email);
    setResetLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      setResetSent(true);
      setError('');
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setUpdateLoading(true);
    const result = await updatePassword(newPassword);
    setUpdateLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      setPasswordUpdated(true);
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10" style={{ background: 'var(--gradient-soft, #FFF9EF)' }}>
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 w-20 h-20 rounded-3xl bg-white p-2 shadow-medium border border-[var(--color-border)] flex items-center justify-center">
            <img
              src={resolvePublicImageUrl('Images/projectLogo.png')}
              alt="Shivam Electronics"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-3xl font-extrabold text-[var(--color-text)] tracking-tight mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
            Admin Console
          </h1>
          <p className="text-[var(--color-text-muted)] text-sm font-medium">Shivam Electronics Management Panel</p>
        </div>

        <div className="bg-[var(--color-surface,#FFFDF8)] p-7 sm:p-8 rounded-3xl shadow-strong border border-[var(--color-border)]">
          {!isConfigured && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 text-sm text-amber-800">
              <p className="font-medium mb-1">Setup Required</p>
              <p className="text-xs">Create a <code>.env</code> file with your Supabase credentials:</p>
              <code className="text-xs block mt-2 bg-amber-100 p-2 rounded">
                VITE_SUPABASE_URL=...<br />
                VITE_SUPABASE_ANON_KEY=...
              </code>
            </div>
          )}

          {isPasswordRecovery ? (
            passwordUpdated ? (
              <div className="text-center py-2">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle size={28} />
                </div>
                <h2 className="text-lg font-semibold text-espresso mb-2">Password updated</h2>
                <p className="text-sm text-taupe">You can now sign in with your new password.</p>
                <button type="button" onClick={() => { setPasswordUpdated(false); navigate('/admin/login'); }} className="mt-6 btn btn-primary w-full">Continue to login</button>
              </div>
            ) : (
              <form onSubmit={handlePasswordUpdate} className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-espresso">Create a new password</h2>
                  <p className="mt-1 text-sm text-taupe">Your reset link is verified. Choose a secure new password.</p>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-taupe font-sans mb-1.5">New password</label>
                  <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="w-full border border-champagne bg-ivory px-4 py-3 text-sm text-espresso rounded-sm" />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-taupe font-sans mb-1.5">Confirm password</label>
                  <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="w-full border border-champagne bg-ivory px-4 py-3 text-sm text-espresso rounded-sm" />
                </div>
                {error && (
                  <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded">
                    <AlertCircle size={16} /> {error}
                  </div>
                )}
                <button type="submit" disabled={updateLoading} className="w-full bg-espresso text-ivory py-3 text-sm font-medium disabled:opacity-50">
                  {updateLoading ? 'Updating password...' : 'Update password'}
                </button>
              </form>
            )
          ) : showReset ? (
            resetSent ? (
              <div className="text-center py-2">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle size={28} />
                </div>
                <h2 className="text-lg font-semibold text-espresso mb-2">Check your email</h2>
                <p className="text-sm text-taupe leading-relaxed">
                  If an account exists for <strong>{email}</strong>, a password reset link has been sent.
                </p>
                <button
                  type="button"
                  onClick={() => { setShowReset(false); setResetSent(false); setError(''); }}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-espresso hover:underline"
                >
                  <ArrowLeft size={16} /> Back to login
                </button>
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-5">
                <div>
                  <button
                    type="button"
                    onClick={() => { setShowReset(false); setError(''); }}
                    className="mb-2 inline-flex items-center gap-2 text-xs font-medium text-taupe hover:text-espresso"
                  >
                    <ArrowLeft size={14} /> Back to login
                  </button>
                  <h2 className="text-lg font-semibold text-espresso">Reset your password</h2>
                  <p className="mt-1 text-sm text-taupe">Enter your admin email to receive a secure reset link.</p>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-taupe font-sans mb-1.5">Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-taupe" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border border-champagne bg-ivory px-4 py-3 pl-10 text-sm text-espresso rounded-sm focus:border-light-gold focus:outline-none transition-colors"
                      placeholder="admin@shivamelectronics.com"
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>
                {error && (
                  <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded">
                    <AlertCircle size={16} /> {error}
                  </div>
                )}
                <button type="submit" disabled={resetLoading} className="w-full bg-espresso text-ivory py-3 text-sm font-sans font-medium hover:bg-espresso/90 transition-colors disabled:opacity-50">
                  {resetLoading ? 'Sending reset link...' : 'Send reset link'}
                </button>
              </form>
            )
          ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-taupe font-sans mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-champagne bg-ivory px-4 py-3 text-sm text-espresso rounded-sm focus:border-light-gold focus:outline-none transition-colors"
                placeholder="admin@shivamelectronics.com"
                required
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-taupe font-sans mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-champagne bg-ivory px-4 py-3 pr-12 text-sm text-espresso rounded-sm focus:border-light-gold focus:outline-none transition-colors"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe hover:text-espresso transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => { setShowReset(true); setResetSent(false); setError(''); }}
                className="text-xs font-medium text-espresso hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-espresso text-ivory py-3 text-sm font-sans font-medium hover:bg-espresso/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Lock size={16} />
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          )}
        </div>

        <p className="text-center text-xs text-taupe mt-6">
          Authorized personnel only
        </p>
      </div>
    </div>
  );
}
