// src/pages/auth/SignUp.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import {
  Loader2, User, Mail, Lock, Eye, EyeOff, Phone,
  Building2, CheckCircle2, XCircle, ArrowRight, ChevronRight,
} from 'lucide-react';
import { authService } from '@/lib/auth';

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(' ');

const inputBase =
  'h-11 w-full pl-10 pr-4 rounded-xl text-sm bg-white dark:bg-gray-800 border outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500 text-gray-900 dark:text-gray-100';
const inputNormal =
  'border-gray-200 dark:border-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20';
const inputError =
  'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20';
const inputSuccess =
  'border-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20';

function Field({
  id, label, icon, hint, error, success, children,
}: {
  id: string; label: string; icon: React.ReactNode;
  hint?: string; error?: string; success?: boolean; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </Label>
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none">
          {icon}
        </span>
        {children}
        {success && !error && (
          <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500 pointer-events-none" />
        )}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-500">
          <XCircle className="h-3 w-3 shrink-0" />{error}
        </p>
      )}
      {hint && !error && (
        <p className="text-xs text-gray-400 dark:text-gray-500">{hint}</p>
      )}
    </div>
  );
}

function PasswordMeter({ value }: { value: string }) {
  if (!value) return null;
  const score = value.length < 8 ? 1 : value.length < 12 ? 2 : 3;
  const labels = ['', 'Weak', 'Good', 'Strong'];
  const colors = ['', 'bg-red-500', 'bg-amber-400', 'bg-emerald-500'];
  const textColors = ['', 'text-red-500', 'text-amber-500', 'text-emerald-600'];
  return (
    <div className="flex items-center gap-3 mt-2">
      <div className="flex gap-1 flex-1">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className={cx(
              'h-1 flex-1 rounded-full transition-all duration-300',
              i <= score ? colors[score] : 'bg-gray-200 dark:bg-gray-700'
            )}
          />
        ))}
      </div>
      <span className={cx('text-xs font-medium', textColors[score])}>{labels[score]}</span>
    </div>
  );
}

export function SignUp() {
  const [, setLocation] = useLocation();
  const [mounted, setMounted] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => { setMounted(true); }, []);

  const touch = (field: string) => setTouched(p => ({ ...p, [field]: true }));

  const v = {
    firstName: firstName.trim().length >= 3,
    lastName: lastName.trim().length >= 3,
    org: organizationName.trim().length >= 3,
    phone: /^\+?[\d\s\-()]{10,}$/.test(phoneNumber.trim()),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
    password: password.length >= 8,
    confirm: confirmPassword.length > 0 && password === confirmPassword,
  };

  const isFormValid = Object.values(v).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ firstName: true, lastName: true, org: true, phone: true, email: true, password: true, confirm: true });
    if (!isFormValid) {
      toast.error('Please fix the highlighted fields', {
        description: 'Some entries are missing or invalid.',
      });
      return;
    }
    setIsLoading(true);
    try {
      await authService.signUp({
        firstName, lastName,
        organisationName: organizationName,
        phoneNumber, email, password,
      });
      toast.success('Account created!', {
        description: 'Redirecting you to sign in…',
        duration: 2000,
      });
      setTimeout(() => setLocation('/auth/signin'), 1500);
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const msg = (error as { response?: { data?: { message?: string } }; message?: string })
        ?.response?.data?.message
        ?? (error instanceof Error ? error.message : 'Signup failed unexpectedly');
      if (status === 409) {
        toast.warning('Account already exists', { description: msg || 'That email or organisation is already registered.' });
      } else {
        toast.error('Signup failed', { description: msg });
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 py-10">
      <div
        className="w-full max-w-lg space-y-6"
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
              Create your account
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Set up your admin profile and organization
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
          <form onSubmit={handleSubmit} noValidate>
            <div className="px-6 py-6 space-y-4">

              {/* Section: Personal */}
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">Personal details</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  id="firstName" label="First name"
                  icon={<User className="h-4 w-4" />}
                  error={touched.firstName && !v.firstName ? 'Min. 3 characters' : undefined}
                  success={touched.firstName && v.firstName}
                >
                  <input
                    id="firstName"
                    placeholder="John"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    onBlur={() => touch('firstName')}
                    className={cx(inputBase, touched.firstName && !v.firstName ? inputError : touched.firstName && v.firstName ? inputSuccess : inputNormal)}
                    required
                  />
                </Field>

                <Field
                  id="lastName" label="Last name"
                  icon={<User className="h-4 w-4" />}
                  error={touched.lastName && !v.lastName ? 'Min. 3 characters' : undefined}
                  success={touched.lastName && v.lastName}
                >
                  <input
                    id="lastName"
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    onBlur={() => touch('lastName')}
                    className={cx(inputBase, touched.lastName && !v.lastName ? inputError : touched.lastName && v.lastName ? inputSuccess : inputNormal)}
                    required
                  />
                </Field>
              </div>

              {/* Section: Organization */}
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 pt-2">Organization &amp; contact</p>

              <Field
                id="organizationName" label="Organization name"
                icon={<Building2 className="h-4 w-4" />}
                hint="This will be your organization's display name"
                error={touched.org && !v.org ? 'Min. 3 characters' : undefined}
                success={touched.org && v.org}
              >
                <input
                  id="organizationName"
                  placeholder="Acme University"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  onBlur={() => touch('org')}
                  className={cx(inputBase, touched.org && !v.org ? inputError : touched.org && v.org ? inputSuccess : inputNormal)}
                  required
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  id="phoneNumber" label="Phone number"
                  icon={<Phone className="h-4 w-4" />}
                  error={touched.phone && !v.phone ? 'Enter a valid number' : undefined}
                  success={touched.phone && v.phone}
                >
                  <input
                    id="phoneNumber"
                    type="tel"
                    placeholder="+254 712 345 678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    onBlur={() => touch('phone')}
                    className={cx(inputBase, touched.phone && !v.phone ? inputError : touched.phone && v.phone ? inputSuccess : inputNormal)}
                    required
                  />
                </Field>

                <Field
                  id="email" label="Email address"
                  icon={<Mail className="h-4 w-4" />}
                  error={touched.email && !v.email ? 'Enter a valid email' : undefined}
                  success={touched.email && v.email}
                >
                  <input
                    id="email"
                    type="email"
                    placeholder="admin@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value.trim())}
                    onBlur={() => touch('email')}
                    className={cx(inputBase, touched.email && !v.email ? inputError : touched.email && v.email ? inputSuccess : inputNormal)}
                    required
                  />
                </Field>
              </div>

              {/* Section: Security */}
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 pt-2">Security</p>

              <div>
                <Field
                  id="password" label="Password"
                  icon={<Lock className="h-4 w-4" />}
                  error={touched.password && !v.password ? 'Min. 8 characters required' : undefined}
                >
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => touch('password')}
                    className={cx(inputBase, 'pr-10', touched.password && !v.password ? inputError : inputNormal)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </Field>
                <PasswordMeter value={password} />
              </div>

              <Field
                id="confirmPassword" label="Confirm password"
                icon={<Lock className="h-4 w-4" />}
                error={
                  touched.confirm && confirmPassword && !v.confirm
                    ? 'Passwords do not match'
                    : undefined
                }
                success={touched.confirm && v.confirm}
              >
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => touch('confirm')}
                  className={cx(
                    inputBase, 'pr-10',
                    touched.confirm && confirmPassword && !v.confirm ? inputError :
                    touched.confirm && v.confirm ? inputSuccess : inputNormal
                  )}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </Field>

              {/* Submit */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className={cx(
                    'w-full h-11 rounded-xl text-white text-sm font-semibold',
                    'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800',
                    'shadow-sm hover:shadow-md',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    'transition-all duration-200 flex items-center justify-center gap-2',
                  )}
                >
                  {isLoading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" />Creating account…</>
                  ) : (
                    <>Create Account <ArrowRight className="h-4 w-4" /></>
                  )}
                </button>

                <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-3">
                  By creating an account you agree to our{' '}
                  <span className="text-indigo-500 cursor-pointer hover:underline">Terms of Service</span>
                  {' '}and{' '}
                  <span className="text-indigo-500 cursor-pointer hover:underline">Privacy Policy</span>
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 text-center">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setLocation('/auth/signin')}
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors inline-flex items-center gap-0.5"
                >
                  Sign in <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 dark:text-gray-600">
          © {new Date().getFullYear()} E-Board · All rights reserved
        </p>
      </div>
    </div>
  );
}
