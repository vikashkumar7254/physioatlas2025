import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Phone,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch, validatePasswordStrengthClient } from '../utils/apiClient.js';
import { isValidPhone, limitMobileNumberInput } from '../utils/inputValidation.js';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type AuthTab = 'login' | 'register' | 'forgot' | 'reset' | 'admin-setup';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { login, register, setupAdmin, adminSetupRequired, passcodeRequired } = useAuth();
  const [tab, setTab] = useState<AuthTab>('login');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');

  // Status & error states
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMessage('');
      setSuccessMessage('');
      setPassword('');
      setConfirmPassword('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const switchTab = (nextTab: AuthTab) => {
    setTab(nextTab);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    const res = await login(email.trim(), password);
    setLoading(false);

    if (res.success) {
      if (onSuccess) onSuccess();
      onClose();
    } else {
      setErrorMessage(res.error || 'Failed to sign in. Please verify your credentials.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const strengthError = validatePasswordStrengthClient(password);
    if (strengthError) {
      setErrorMessage(strengthError);
      return;
    }
    if (!isValidPhone(phone)) {
      setErrorMessage('Enter a valid 10-digit mobile number, or leave this field blank.');
      return;
    }

    setLoading(true);
    const res = await register(name.trim(), email.trim(), password, phone.trim());
    setLoading(false);

    if (res.success) {
      if (onSuccess) onSuccess();
      onClose();
    } else {
      setErrorMessage(res.error || 'Registration failed.');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    if (!email.trim()) {
      setErrorMessage('Please provide your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok) {
        setErrorMessage(data.error || 'Unable to process password reset request.');
        return;
      }
      setSuccessMessage(
        data.message ||
          'If an active account matches this email, password reset instructions have been issued.'
      );
    } catch {
      setLoading(false);
      setErrorMessage('Service temporarily unreachable.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const strengthError = validatePasswordStrengthClient(password);
    if (strengthError) {
      setErrorMessage(strengthError);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          token: resetToken.trim(),
          newPassword: password,
        }),
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok) {
        setErrorMessage(data.error || 'Invalid or expired password reset token.');
        return;
      }
      setSuccessMessage(data.message || 'Password updated! You may now sign in.');
      setPassword('');
      setConfirmPassword('');
      setResetToken('');
      setTimeout(() => switchTab('login'), 1400);
    } catch {
      setLoading(false);
      setErrorMessage('Service temporarily unreachable.');
    }
  };

  const handleAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const strengthError = validatePasswordStrengthClient(password);
    if (strengthError) {
      setErrorMessage(strengthError);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await setupAdmin(
      password,
      email.trim(),
      name.trim(),
      adminPasscode.trim() || undefined
    );
    setLoading(false);

    if (res.success) {
      if (onSuccess) onSuccess();
      onClose();
    } else {
      setErrorMessage(res.error || 'Administrator setup failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#102A3A]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#E2ECEA] overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[#E2ECEA] flex items-start justify-between">
          <div>
            <h3 className="font-bold text-lg text-[#102A3A] font-['Plus_Jakarta_Sans']">
              {tab === 'login'
                ? 'Sign in to PhysioAtlas'
                : tab === 'register'
                ? 'Create Patient Account'
                : tab === 'admin-setup'
                ? 'Initial Administrator Setup'
                : tab === 'reset'
                ? 'Set New Password'
                : 'Reset Your Password'}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Access your appointments, clinical notes, and home exercise plans.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#64748B] hover:text-[#102A3A] p-1.5 rounded-lg hover:bg-[#F7FAF9] transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* First-run Admin Setup Prompt Banner */}
        {adminSetupRequired && tab !== 'admin-setup' && (
          <div className="bg-[#F0FDFA] border-b border-[#CCFBF1] px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#0F766E]">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#0D9488]" />
              <span className="font-medium">First-time clinic setup required.</span>
            </div>
            <button
              type="button"
              onClick={() => switchTab('admin-setup')}
              className="px-2.5 py-1 bg-[#102A3A] hover:bg-[#0D9488] text-white text-[11px] font-semibold rounded-lg transition cursor-pointer shrink-0"
            >
              Configure Admin
            </button>
          </div>
        )}

        {/* Tab Switcher */}
        {(tab === 'login' || tab === 'register') && (
          <div className="px-6 pt-4">
            <div className="grid grid-cols-2 p-1 bg-[#F1F6F5] rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`py-2 rounded-md transition cursor-pointer ${
                  tab === 'login'
                    ? 'bg-white text-[#102A3A] shadow-2xs'
                    : 'text-[#64748B] hover:text-[#102A3A]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchTab('register')}
                className={`py-2 rounded-md transition cursor-pointer ${
                  tab === 'register'
                    ? 'bg-white text-[#102A3A] shadow-2xs'
                    : 'text-[#64748B] hover:text-[#102A3A]'
                }`}
              >
                Register
              </button>
            </div>
          </div>
        )}

        {/* Content area */}
        <div className="p-6">
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] rounded-lg text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0D9488] mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#102A3A]">Password</label>
                  <button
                    type="button"
                    onClick={() => switchTab('forgot')}
                    className="text-xs font-medium text-[#0D9488] hover:text-[#0F766E] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={15}
                    value={phone}
                    onChange={(e) => setPhone(limitMobileNumberInput(e.target.value))}
                    placeholder="9876543210"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
                <p className="text-[11px] text-[#64748B] mt-1">
                  Min. 8 chars with uppercase, lowercase, number, and symbol.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 mt-1 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Creating Account...' : 'Create Patient Account'}
              </button>

              <p className="text-[11px] text-[#64748B] text-center">
                Clinician accounts are provisioned directly by your clinic administrator.
              </p>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <p className="text-xs text-[#64748B] leading-relaxed">
                Enter your registered email address to request a secure 15-minute password reset
                code, or enter an administrator-issued reset code below.
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Submitting Request...' : 'Request Reset Code'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => switchTab('reset')}
                  className="font-semibold text-[#0D9488] hover:text-[#0F766E] cursor-pointer"
                >
                  Have a reset code?
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="font-medium text-[#64748B] hover:text-[#102A3A] cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            </form>
          )}

          {tab === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  One-Time Reset Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste your 15-minute reset code"
                    className="w-full pl-9 pr-3 py-2 text-sm font-mono rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Updating Password...' : 'Update Password'}
              </button>

              <button
                type="button"
                onClick={() => switchTab('login')}
                className="w-full text-center text-xs font-medium text-[#64748B] hover:text-[#102A3A] pt-1 cursor-pointer"
              >
                Return to Sign In
              </button>
            </form>
          )}

          {tab === 'admin-setup' && (
            <form onSubmit={handleAdminSetup} className="space-y-3.5">
              <p className="text-xs text-[#64748B] leading-relaxed">
                Claim the primary clinic administrator account by configuring a secure password.
                Once completed, this setup screen locks permanently.
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  Administrator Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@yourclinic.com"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                />
              </div>

              {passcodeRequired && (
                <div>
                  <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                    Deployment Setup Passcode
                  </label>
                  <input
                    type="password"
                    required
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                    placeholder="Enter ADMIN_PASSCODE from environment"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  New Administrator Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 chars (upper, lower, digit, symbol)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Initializing Admin...' : 'Initialize Administrator Account'}
              </button>

              <button
                type="button"
                onClick={() => switchTab('login')}
                className="w-full text-center text-xs font-medium text-[#64748B] hover:text-[#102A3A] pt-1 cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
