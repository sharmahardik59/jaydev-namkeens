import React, { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  forgotPasswordRequestSchema,
  forgotPasswordResetSchema,
  signInSchema,
  signUpSchema,
} from '@jaydev/domain';
import type { TranslationDictionary } from '@jaydev/i18n';
import { BrandLogo } from '../../components/common/BrandLogo';
import type { AuthActionResult } from './useWebAuth';

interface Props {
  t: TranslationDictionary;
  onPasswordSignIn: (identifier: string, password: string) => Promise<void> | void;
  onPasswordSignUp: (values: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
    storeName?: string;
  }) => Promise<void> | void;
  onGoogleSignIn: () => Promise<void> | void;
  onRequestPasswordReset: (identifier: string) => Promise<AuthActionResult>;
  onCompletePasswordReset: (
    identifier: string,
    code: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<AuthActionResult>;
}

type AuthView = 'sign_in' | 'sign_up' | 'forgot_request' | 'forgot_verify';

export const SignInPage: React.FC<Props> = ({
  t,
  onPasswordSignIn,
  onPasswordSignUp,
  onGoogleSignIn,
  onRequestPasswordReset,
  onCompletePasswordReset,
}) => {
  const [view, setView] = useState<AuthView>('sign_in');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [issuedCodeHint, setIssuedCodeHint] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const heading =
    view === 'sign_in'
      ? t.signInTitle
      : view === 'sign_up'
      ? 'Create Partner Account'
      : 'Reset Your Password';

  return (
    <div className="flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div
        className="w-full max-w-md rounded-3xl border p-6 sm:p-8 shadow-sm"
        style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
      >
        <div className="flex items-center gap-3">
          <BrandLogo size={48} />
          <div>
            <h1 className="font-display text-2xl">{heading}</h1>
            <p className="text-xs opacity-70">{t.brandTagline}</p>
          </div>
        </div>

        {(view === 'sign_in' || view === 'sign_up') && (
          <div
            className="mt-5 grid grid-cols-2 rounded-2xl p-1"
            style={{ background: 'var(--jn-surface-low)' }}
          >
            <button
              type="button"
              onClick={() => setView('sign_in')}
              className="rounded-xl py-2 text-xs font-semibold transition-all"
              style={
                view === 'sign_in'
                  ? { background: 'var(--jn-primary)', color: '#FFFFFF' }
                  : { color: 'var(--jn-on-surface)', opacity: 0.75 }
              }
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setView('sign_up')}
              className="rounded-xl py-2 text-xs font-semibold transition-all"
              style={
                view === 'sign_up'
                  ? { background: 'var(--jn-primary)', color: '#FFFFFF' }
                  : { color: 'var(--jn-on-surface)', opacity: 0.75 }
              }
            >
              Create Account
            </button>
          </div>
        )}

        {view === 'sign_in' && (
          <>
            <Formik
              initialValues={{ identifier: '', password: '' }}
              validationSchema={signInSchema}
              onSubmit={async (values) => {
                await onPasswordSignIn(values.identifier, values.password);
              }}
            >
              {({ isSubmitting }) => (
                <Form className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Email or Mobile Number</label>
                    <Field
                      name="identifier"
                      type="text"
                      placeholder="patel.kirana@jaydevnamkeens.in or +91 98250 44120"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                    />
                    <ErrorMessage name="identifier" component="p" className="mt-1 text-xs text-red-600" />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="block text-xs font-semibold">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setIssuedCodeHint(null);
                          setView('forgot_request');
                        }}
                        className="text-xs font-semibold hover:underline"
                        style={{ color: 'var(--jn-primary)' }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Field
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter password"
                        className="w-full rounded-xl border px-3.5 py-2.5 pr-14 text-sm"
                        style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold opacity-70 hover:opacity-100"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <ErrorMessage name="password" component="p" className="mt-1 text-xs text-red-600" />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
                    style={{ backgroundColor: 'var(--jn-primary)' }}
                  >
                    {isSubmitting ? 'Signing in...' : t.signInButton}
                  </button>
                </Form>
              )}
            </Formik>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 opacity-25" style={{ background: 'var(--jn-outline)' }} />
              <span className="text-xs opacity-60">or</span>
              <div className="h-px flex-1 opacity-25" style={{ background: 'var(--jn-outline)' }} />
            </div>

            <button
              type="button"
              disabled={googleBusy}
              onClick={async () => {
                setGoogleBusy(true);
                try {
                  await onGoogleSignIn();
                } finally {
                  setGoogleBusy(false);
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold disabled:opacity-60"
              style={{ borderColor: 'var(--jn-outline)' }}
            >
              <span>{googleBusy ? 'Connecting to Google...' : t.continueWithGoogle}</span>
            </button>
          </>
        )}

        {view === 'sign_up' && (
          <Formik
            initialValues={{
              fullName: '',
              email: '',
              phone: '',
              password: '',
              confirmPassword: '',
            }}
            validationSchema={signUpSchema}
            onSubmit={async (values) => {
              await onPasswordSignUp(values);
            }}
          >
            {({ isSubmitting }) => (
              <Form className="mt-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Full Name</label>
                  <Field
                    name="fullName"
                    type="text"
                    placeholder="e.g. Rameshbhai Patel"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                  />
                  <ErrorMessage name="fullName" component="p" className="mt-1 text-xs text-red-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Email Address</label>
                  <Field
                    name="email"
                    type="email"
                    placeholder="owner@yourstore.in"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                  />
                  <ErrorMessage name="email" component="p" className="mt-1 text-xs text-red-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Mobile Number</label>
                  <Field
                    name="phone"
                    type="tel"
                    placeholder="+91 98250 44120"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                  />
                  <ErrorMessage name="phone" component="p" className="mt-1 text-xs text-red-600" />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Password</label>
                    <Field
                      name="password"
                      type="password"
                      placeholder="Min 8 chars"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                    />
                    <ErrorMessage name="password" component="p" className="mt-1 text-xs text-red-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Confirm Password</label>
                    <Field
                      name="confirmPassword"
                      type="password"
                      placeholder="Re-enter"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                    />
                    <ErrorMessage name="confirmPassword" component="p" className="mt-1 text-xs text-red-600" />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
                  style={{ backgroundColor: 'var(--jn-primary)' }}
                >
                  {isSubmitting ? 'Creating Account...' : 'Create Store Account'}
                </button>
                <p className="text-center text-xs opacity-70">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setView('sign_in')}
                    className="font-semibold hover:underline"
                    style={{ color: 'var(--jn-primary)' }}
                  >
                    Sign In
                  </button>
                </p>
              </Form>
            )}
          </Formik>
        )}

        {view === 'forgot_request' && (
          <Formik
            initialValues={{ identifier: resetIdentifier }}
            validationSchema={forgotPasswordRequestSchema}
            onSubmit={async (values) => {
              const res = await onRequestPasswordReset(values.identifier);
              if (res.ok) {
                setResetIdentifier(values.identifier.trim());
                setIssuedCodeHint(res.verificationCode ?? null);
                setView('forgot_verify');
              }
            }}
          >
            {({ isSubmitting }) => (
              <Form className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed opacity-75">
                  Enter your registered email or mobile number and we&apos;ll generate a 6-digit verification code to reset your password.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Email or Mobile Number</label>
                  <Field
                    name="identifier"
                    type="text"
                    placeholder="patel.kirana@jaydevnamkeens.in or +91 98250 44120"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                  />
                  <ErrorMessage name="identifier" component="p" className="mt-1 text-xs text-red-600" />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
                  style={{ backgroundColor: 'var(--jn-primary)' }}
                >
                  {isSubmitting ? 'Sending Code...' : 'Send Reset Code'}
                </button>
                <button
                  type="button"
                  onClick={() => setView('sign_in')}
                  className="w-full rounded-xl border py-2.5 text-xs font-semibold"
                  style={{ borderColor: 'var(--jn-outline)' }}
                >
                  Back to Sign In
                </button>
              </Form>
            )}
          </Formik>
        )}

        {view === 'forgot_verify' && (
          <Formik
            initialValues={{ code: issuedCodeHint ?? '', newPassword: '', confirmPassword: '' }}
            enableReinitialize
            validationSchema={forgotPasswordResetSchema}
            onSubmit={async (values) => {
              const res = await onCompletePasswordReset(
                resetIdentifier,
                values.code,
                values.newPassword,
                values.confirmPassword
              );
              if (res.ok) {
                setIssuedCodeHint(null);
                setView('sign_in');
              }
            }}
          >
            {({ isSubmitting }) => (
              <Form className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed opacity-75">
                  Enter the 6-digit code for <strong>{resetIdentifier}</strong> and set your new password.
                </p>
                {issuedCodeHint && (
                  <div
                    className="rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{ borderColor: 'var(--jn-primary)', background: 'var(--jn-surface-low)' }}
                  >
                    Verification code: <strong className="tracking-widest">{issuedCodeHint}</strong> (valid 15 min)
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-semibold">Verification Code</label>
                  <Field
                    name="code"
                    type="text"
                    inputMode="numeric"
                    placeholder="6-digit code"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm tracking-widest"
                    style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                  />
                  <ErrorMessage name="code" component="p" className="mt-1 text-xs text-red-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">New Password</label>
                  <Field
                    name="newPassword"
                    type="password"
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                  />
                  <ErrorMessage name="newPassword" component="p" className="mt-1 text-xs text-red-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Confirm New Password</label>
                  <Field
                    name="confirmPassword"
                    type="password"
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                  />
                  <ErrorMessage name="confirmPassword" component="p" className="mt-1 text-xs text-red-600" />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
                  style={{ backgroundColor: 'var(--jn-primary)' }}
                >
                  {isSubmitting ? 'Updating Password...' : 'Update Password & Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => setView('forgot_request')}
                  className="w-full rounded-xl border py-2.5 text-xs font-semibold"
                  style={{ borderColor: 'var(--jn-outline)' }}
                >
                  Use a Different Email or Mobile
                </button>
              </Form>
            )}
          </Formik>
        )}
      </div>
    </div>
  );
};
