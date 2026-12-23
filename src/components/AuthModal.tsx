import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import type { UserProfile } from '../types';
import { api, ApiError } from '../lib/api';

interface AuthModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onSuccess: (user: UserProfile) => Promise<void> | void;
}

export function AuthModal({ open, reason, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setError('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result =
        mode === 'register'
          ? await api.register({ name: name.trim(), email: email.trim(), password })
          : await api.login({ email: email.trim(), password });
      await onSuccess(result.user);
      setPassword('');
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to connect. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
    >
      <div
        className="relative w-full max-w-md bg-[#141416] border border-[#26262B] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center text-[#A1A1AA] hover:text-[#F5F5F4] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2
          id="auth-title"
          className="font-display text-2xl font-semibold tracking-tight text-[#F5F5F4] mb-1"
        >
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h2>
        <p className="text-sm text-[#A1A1AA] mb-6">
          {reason ||
            'Save your wishlist, sync your shopping bag, and track every order.'}
        </p>

        {/* Segmented mode switch */}
        <div className="grid grid-cols-2 p-1 bg-[#0A0A0B] border border-[#26262B] mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#DC2626] text-white'
                : 'text-[#A1A1AA] hover:text-[#F5F5F4]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-[#DC2626] text-white'
                : 'text-[#A1A1AA] hover:text-[#F5F5F4]'
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' ? (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#F5F5F4] mb-1.5"
              >
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Arjun Nair"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-[#F5F5F4] mb-1.5"
            >
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-[#F5F5F4] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                className="w-full pl-3.5 pr-11 py-2.5 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 h-full w-10 flex items-center justify-center text-[#A1A1AA] hover:text-[#F5F5F4] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error ? (
            <p className="text-xs text-[#FCA5A5] bg-[#450A0A]/60 border border-[#991B1B] px-3 py-2" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading
              ? mode === 'register'
                ? 'Creating account...'
                : 'Signing in...'
              : mode === 'register'
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
