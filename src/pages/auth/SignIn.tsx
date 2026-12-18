'use client';

import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import {
  Loader2, Mail, Lock, Eye, EyeOff, Hash,
  User, Building2, Shield, ArrowRight, AlertCircle,
} from 'lucide-react';
import { authService } from '@/lib/auth';

type LoginType = 'user' | 'orgAdmin' | 'superAdmin';

const ROUTES = { dashboard: '/', signup: '/auth/signup' };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(' ');

const LOGIN_TABS: {
  type: LoginType;
  label: string;
  icon: React.ReactNode;
  description: string;
}[] = [
  { type: 'user',       label: 'Member',      icon: <User className="h-4 w-4" />,      description: 'Board member login with organization code' },
  { type: 'orgAdmin',   label: 'Admin',        icon: <Building2 className="h-4 w-4" />, description: 'Organization administrator access' },
  { type: 'superAdmin', label: 'Super Admin',  icon: <Shield className="h-4 w-4" />,    description: 'Platform system administrator' },
];

export function SignIn() {
  const [, setLocation] = useLocation();
  const [mounted, setMounted] = useState(false);

  const [loginType, setLoginType] = useState<LoginType>('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgCode, setOrgCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [touched, setTouched] = useState<{ email: boolean; password: boolean; orgCode: boolean }>({
    email: false, password: false, orgCode: false,
  });

  useEffect(() => { setMounted(true); }, []);

  const emailInvalid    = touched.email && !!email && !EMAIL_RE.test(email.trim());
  const passwordInvalid = touched.password && !!password && password.length < 8;
  const orgCodeInvalid  = touched.orgCode && loginType === 'user' && !orgCode.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail    = email.trim();
    const trimmedPassword = password.trim();
    const trimmedOrgCode  = orgCode.trim();

    setTouched({ email: true, password: true, orgCode: true });

    if (!trimmedEmail || !trimmedPassword) {
      toast.error('Missing details', { description: 'Email and password are required.' });
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      toast.error('Invalid email', { description: 'Please enter a valid email address.' });
      return;
    }
    if (loginType === 'user' && !trimmedOrgCode) {
      toast.error('Organisation code required', { description: 'Board members need their org code to sign in.' });
      return;
    }

    setIsLoading(true);

    try {
      let response;
      switch (loginType) {
        case 'user':
          response = await authService.login({ email: trimmedEmail, password: trimmedPassword, orgCode: trimmedOrgCode });
          break;
        case 'orgAdmin':
          response = await authService.orgAdminLogin({ email: trimmedEmail, password: trimmedPassword });
          break;
        case 'superAdmin':
          response = await authService.superAdminLogin({ email: trimmedEmail, password: trimmedPassword });
          break;
      }

      const { user } = response;
      const displayName = user?.firstName || user?.email?.split('@')[0] || 'User';

      toast.success('Login successful, redirecting…', {
        description: `Welcome back, ${displayName}!`,
        duration: 2000,
      });
      setLocation(ROUTES.dashboard);
    } catch (err: unknown) {
      console.error('[LOGIN ERROR]', err);

      let msg = 'Invalid email or password';
      let status: number | undefined;
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: { status?: number; data?: { message?: string } };
          message?: string;
        };
        status = axiosErr.response?.status;
        msg = axiosErr.response?.data?.message || axiosErr.message || msg;
      } else if (err instanceof Error && err.message) {
        msg = err.message;
      }

      if (status === 401 || status === 403) {
        toast.error('Invalid email or password', { description: 'Please check your details and try again.' });
      } else {
        toast.error('Login failed', { description: msg });
      }
      setIsLoading(false);
    }
  };

  const currentTab = LOGIN_TABS.find((t) => t.type === loginType)!;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 py-10">
      <div
        className="w-full max-w-[440px] space-y-6"
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 0.45s ease-out, transform 0.45s ease-out',
        }}
      >
        {/* Logo & heading */}
        <div className="text-center space-y-4">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm mx-auto overflow-hidden">
            <img
              src="https://avatars.githubusercontent.com/u/255135070?s=200&v=4"
              alt="E-Board"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Sign in to E-Board
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Board governance &amp; management platform
            </p>
          </div>
        </div>

        {/* Card */}
        <div
          className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden"
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 0.45s ease-out 100ms, transform 0.45s ease-out 100ms',
          }}
        >
          {/* Login type tabs */}
          <div className="px-6 pt-6 pb-4">
            <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
              {LOGIN_TABS.map((tab) => (
                <button
                  key={tab.type}
                  type="button"
                  onClick={() => setLoginType(tab.type)}
                  className={cx(
                    'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                    loginType === tab.type
                      ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  )}
                >
                  {tab.icon}
                  <span className="text-xs">{tab.label}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-3">{currentTab.description}</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="px-6 pb-6 space-y-4">

              {/* Org Code — user login only */}
              {loginType === 'user' && (
                <div className="space-y-1.5">
                  <Label htmlFor="orgCode" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Organization Code
                  </Label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                    <input
                      id="orgCode"
                      type="text"
                      placeholder="e.g. KIR001"
                      value={orgCode}
                      onChange={(e) => setOrgCode(e.target.value.toUpperCase())}
                      onBlur={() => setTouched(t => ({ ...t, orgCode: true }))}
                      className={cx(
                        'h-11 w-full pl-10 pr-4 rounded-xl text-sm bg-white dark:bg-gray-800 border outline-none transition-all uppercase',
                        'placeholder:text-gray-400 dark:placeholder:text-gray-500 text-gray-900 dark:text-gray-100',
                        orgCodeInvalid
                          ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                          : 'border-gray-200 dark:border-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
                      )}
                      required
                      autoFocus
                    />
                  </div>
                  {orgCodeInvalid && (
                    <p className="flex items-center gap-1 text-xs text-red-500">
                      <AlertCircle className="h-3 w-3 shrink-0" />Organisation code is required.
                    </p>
                  )}
                </div>
              )}

              {/* Email */}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    placeholder={
                      loginType === 'superAdmin' ? 'admin@platform.edu'
                        : loginType === 'orgAdmin' ? 'admin@university.edu'
                        : 'member@university.edu'
                    }
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setTouched(t => ({ ...t, email: true }))}
                    className={cx(
                      'h-11 w-full pl-10 pr-4 rounded-xl text-sm bg-white dark:bg-gray-800 border outline-none transition-all',
                      'placeholder:text-gray-400 dark:placeholder:text-gray-500 text-gray-900 dark:text-gray-100',
                      emailInvalid
                        ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                        : 'border-gray-200 dark:border-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
                    )}
                    required
                    autoFocus={loginType !== 'user'}
                    autoComplete="email"
                  />
                </div>
                {emailInvalid && (
                  <p className="flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3 shrink-0" />Enter a valid email address.
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => setLocation('/auth/forgot-password')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setTouched(t => ({ ...t, password: true }))}
                    className={cx(
                      'h-11 w-full pl-10 pr-10 rounded-xl text-sm bg-white dark:bg-gray-800 border outline-none transition-all',
                      'placeholder:text-gray-400 dark:placeholder:text-gray-500 text-gray-900 dark:text-gray-100',
                      passwordInvalid
                        ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                        : 'border-gray-200 dark:border-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
                    )}
                    required
                    minLength={8}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {passwordInvalid && (
                  <p className="flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3 shrink-0" />Password must be at least 8 characters.
                  </p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading || !email.trim() || !password.trim() || (loginType === 'user' && !orgCode.trim())}
                className={cx(
                  'w-full h-11 rounded-xl text-white text-sm font-semibold',
                  'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800',
                  'shadow-sm hover:shadow-md',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'transition-all duration-200 flex items-center justify-center gap-2',
                )}
              >
                {isLoading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" />Signing in…</>
                ) : (
                  <>Sign In <ArrowRight className="h-4 w-4" /></>
                )}
              </button>
            </div>
          </form>

          {/* Footer */}
          {loginType !== 'superAdmin' && (
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 text-center">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => setLocation(ROUTES.signup)}
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                >
                  Register Organization
                </button>
              </span>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 dark:text-gray-600">
          © {new Date().getFullYear()} E-Board · All rights reserved
        </p>
      </div>
    </div>
  );
}
