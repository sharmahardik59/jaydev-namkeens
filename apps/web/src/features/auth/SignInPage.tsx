import React, { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  forgotPasswordRequestSchema,
  forgotPasswordResetSchema,
  signInSchema,
} from '@jaydev/domain';
import type { TranslationDictionary } from '@jaydev/i18n';
import { BrandLogo } from '../../components/common/BrandLogo';

interface Props {
  t: TranslationDictionary;
  onPasswordSignIn: (identifier: string, password: string) => Promise<void> | void;
  onGoogleSignIn: () => Promise<void> | void;
  onRequestPasswordReset: (identifier: string) => Promise<{ ok: boolean; message?: string }>;
  onCompletePasswordReset: (code: string, newPassword: string) => Promise<{ ok: boolean; message?: string }>;
}

type AuthView = 'sign_in' | 'forgot_request' | 'forgot_verify';

export const SignInPage: React.FC<Props> = ({
  t,
  onPasswordSignIn,
  onGoogleSignIn,
  onRequestPasswordReset,
  onCompletePasswordReset,
}) => {
  const [view, setView] = useState<AuthView>('sign_in');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div
        className="w-full max-w-md rounded-3xl border p-8 shadow-sm"
        style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
      >
        <div className="flex items-center gap-3">
          <BrandLogo size={48} />
          <div>
            <h1 className="font-display text-2xl">
              {view === 'sign_in' ? t.signInTitle : 'Reset Your Password'}
            </h1>
            <p className="text-xs opacity-70">{t.brandTagline}</p>
          </div>
        </div>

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
                <Form className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Email or Mobile Number</label>
                    <Field
                      name="identifier"
                      type="text"
                      placeholder="+91 98250 44120"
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
                        onClick={() => setView('forgot_request')}
                        className="text-xs font-semibold hover:underline"
                        style={{ color: 'var(--jn-primary)' }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <Field
                      name="password"
                      type="password"
                      placeholder="Enter password"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                    />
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

            <div className="my-5 text-center text-xs opacity-60">or</div>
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
              className="w-full rounded-xl border py-3 text-sm font-semibold disabled:opacity-60"
              style={{ borderColor: 'var(--jn-outline)' }}
            >
              {googleBusy ? 'Connecting to Google...' : t.continueWithGoogle}
            </button>
          </>
        )}

        {view === 'forgot_request' && (
          <Formik
            initialValues={{ identifier: resetIdentifier }}
            validationSchema={forgotPasswordRequestSchema}
            onSubmit={async (values) => {
              const res = await onRequestPasswordReset(values.identifier);
              if (res.ok) {
                setResetIdentifier(values.identifier.trim());
                setView('forgot_verify');
              }
            }}
          >
            {({ isSubmitting }) => (
              <Form className="mt-6 space-y-4">
                <p className="text-xs leading-relaxed opacity-75">
                  Enter your registered email or mobile number and we&apos;ll send a verification code to reset your password.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Email or Mobile Number</label>
                  <Field
                    name="identifier"
                    type="text"
                    placeholder="name@store.com or +91 98250 44120"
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
            initialValues={{ code: '', newPassword: '', confirmPassword: '' }}
            validationSchema={forgotPasswordResetSchema}
            onSubmit={async (values) => {
              const res = await onCompletePasswordReset(values.code, values.newPassword);
              if (res.ok) setView('sign_in');
            }}
          >
            {({ isSubmitting }) => (
              <Form className="mt-6 space-y-4">
                <p className="text-xs leading-relaxed opacity-75">
                  Enter the verification code sent to <strong>{resetIdentifier}</strong> and choose a new password.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Verification Code</label>
                  <Field
                    name="code"
                    type="text"
                    inputMode="numeric"
                    placeholder="6-digit code"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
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
