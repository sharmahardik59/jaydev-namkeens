import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Formik } from 'formik';
import {
  forgotPasswordRequestSchema,
  forgotPasswordResetSchema,
  signInSchema,
  signUpSchema,
} from '@jaydev/domain';
import type { TranslationDictionary } from '@jaydev/i18n';
import type { MobileAuthResult } from '../../auth/useMobileAuth';

interface Props {
  t: TranslationDictionary;
  primaryColor: string;
  onPasswordSignIn: (identifier: string, password: string) => Promise<MobileAuthResult>;
  onPasswordSignUp: (values: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
  }) => Promise<MobileAuthResult>;
  onGoogleSignIn: () => Promise<MobileAuthResult>;
  onRequestPasswordReset: (identifier: string) => Promise<MobileAuthResult>;
  onCompletePasswordReset: (
    identifier: string,
    code: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<MobileAuthResult>;
}

type AuthStep = 'sign_in' | 'sign_up' | 'forgot_request' | 'forgot_verify';

export const SignInScreen: React.FC<Props> = ({
  t,
  primaryColor,
  onPasswordSignIn,
  onPasswordSignUp,
  onGoogleSignIn,
  onRequestPasswordReset,
  onCompletePasswordReset,
}) => {
  const [step, setStep] = useState<AuthStep>('sign_in');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const switchStep = (next: AuthStep) => {
    setBanner(null);
    setStep(next);
  };

  const renderBanner = () =>
    banner ? (
      <View
        style={[
          styles.banner,
          banner.type === 'error' ? styles.bannerError : styles.bannerInfo,
        ]}
      >
        <Text style={banner.type === 'error' ? styles.bannerErrorText : styles.bannerInfoText}>
          {banner.text}
        </Text>
      </View>
    ) : null;

  if (step === 'forgot_request') {
    return (
      <View style={styles.container}>
        <Text style={styles.brand}>Jaydev Namkeens</Text>
        <Text style={styles.heading}>Reset Your Password</Text>
        <Text style={styles.sub}>Enter your registered email or mobile number to receive a 6-digit reset code.</Text>
        {renderBanner()}
        <Formik
          initialValues={{ identifier: resetIdentifier }}
          validationSchema={forgotPasswordRequestSchema}
          onSubmit={async (v) => {
            setBanner(null);
            const res = await onRequestPasswordReset(v.identifier);
            if (res.ok) {
              setResetIdentifier(v.identifier.trim());
              setIssuedCode(res.verificationCode ?? null);
              setBanner({
                type: 'info',
                text: res.message || 'Verification code generated.',
              });
              setStep('forgot_verify');
            } else {
              setBanner({ type: 'error', text: res.message || 'Could not find that account.' });
            }
          }}
        >
          {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting }) => (
            <View style={styles.form}>
              <TextInput
                placeholder="Email or +91 98250 44120"
                autoCapitalize="none"
                value={values.identifier}
                onChangeText={handleChange('identifier')}
                onBlur={handleBlur('identifier')}
                style={styles.input}
              />
              {touched.identifier && errors.identifier && <Text style={styles.err}>{errors.identifier}</Text>}
              <Pressable
                disabled={isSubmitting}
                onPress={() => handleSubmit()}
                style={[styles.primaryBtn, { backgroundColor: primaryColor }]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Send Reset Code</Text>
                )}
              </Pressable>
              <Pressable onPress={() => switchStep('sign_in')} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Back to Sign In</Text>
              </Pressable>
            </View>
          )}
        </Formik>
      </View>
    );
  }

  if (step === 'forgot_verify') {
    return (
      <View style={styles.container}>
        <Text style={styles.brand}>Jaydev Namkeens</Text>
        <Text style={styles.heading}>Enter Verification Code</Text>
        <Text style={styles.sub}>Resetting password for {resetIdentifier}.</Text>
        {issuedCode && (
          <View style={styles.codeCard}>
            <Text style={styles.codeLabel}>Verification Code (valid 15 min)</Text>
            <Text style={styles.codeValue}>{issuedCode}</Text>
          </View>
        )}
        {renderBanner()}
        <Formik
          initialValues={{ code: issuedCode ?? '', newPassword: '', confirmPassword: '' }}
          enableReinitialize
          validationSchema={forgotPasswordResetSchema}
          onSubmit={async (v) => {
            setBanner(null);
            const res = await onCompletePasswordReset(
              resetIdentifier,
              v.code,
              v.newPassword,
              v.confirmPassword
            );
            if (!res.ok) {
              setBanner({ type: 'error', text: res.message || 'Invalid or expired verification code.' });
            }
          }}
        >
          {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting }) => (
            <View style={styles.form}>
              <TextInput
                placeholder="6-digit verification code"
                keyboardType="number-pad"
                value={values.code}
                onChangeText={handleChange('code')}
                onBlur={handleBlur('code')}
                style={styles.input}
              />
              {touched.code && errors.code && <Text style={styles.err}>{errors.code}</Text>}
              <TextInput
                placeholder="New password (min 8 characters)"
                secureTextEntry
                value={values.newPassword}
                onChangeText={handleChange('newPassword')}
                onBlur={handleBlur('newPassword')}
                style={styles.input}
              />
              {touched.newPassword && errors.newPassword && <Text style={styles.err}>{errors.newPassword}</Text>}
              <TextInput
                placeholder="Confirm new password"
                secureTextEntry
                value={values.confirmPassword}
                onChangeText={handleChange('confirmPassword')}
                onBlur={handleBlur('confirmPassword')}
                style={styles.input}
              />
              {touched.confirmPassword && errors.confirmPassword && (
                <Text style={styles.err}>{errors.confirmPassword}</Text>
              )}
              <Pressable
                disabled={isSubmitting}
                onPress={() => handleSubmit()}
                style={[styles.primaryBtn, { backgroundColor: primaryColor }]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Update Password &amp; Sign In</Text>
                )}
              </Pressable>
              <Pressable onPress={() => switchStep('forgot_request')} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Back</Text>
              </Pressable>
            </View>
          )}
        </Formik>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>Jaydev Namkeens</Text>
      <Text style={styles.heading}>
        {step === 'sign_in' ? t.signInTitle : 'Create Partner Account'}
      </Text>
      <Text style={styles.sub}>{t.brandTagline}</Text>

      <View style={styles.tabs}>
        <Pressable
          onPress={() => switchStep('sign_in')}
          style={[styles.tab, step === 'sign_in' && { backgroundColor: primaryColor }]}
        >
          <Text style={[styles.tabText, step === 'sign_in' && styles.tabTextActive]}>Sign In</Text>
        </Pressable>
        <Pressable
          onPress={() => switchStep('sign_up')}
          style={[styles.tab, step === 'sign_up' && { backgroundColor: primaryColor }]}
        >
          <Text style={[styles.tabText, step === 'sign_up' && styles.tabTextActive]}>Create Account</Text>
        </Pressable>
      </View>

      {renderBanner()}

      {step === 'sign_in' ? (
        <>
          <Formik
            initialValues={{ identifier: '', password: '' }}
            validationSchema={signInSchema}
            onSubmit={async (v) => {
              setBanner(null);
              const res = await onPasswordSignIn(v.identifier, v.password);
              if (!res.ok) {
                setBanner({ type: 'error', text: res.message || 'Invalid credentials.' });
              }
            }}
          >
            {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting }) => (
              <View style={styles.form}>
                <TextInput
                  placeholder="Email or +91 98250 44120"
                  autoCapitalize="none"
                  value={values.identifier}
                  onChangeText={handleChange('identifier')}
                  onBlur={handleBlur('identifier')}
                  style={styles.input}
                />
                {touched.identifier && errors.identifier && <Text style={styles.err}>{errors.identifier}</Text>}

                <TextInput
                  placeholder="Password"
                  secureTextEntry
                  value={values.password}
                  onChangeText={handleChange('password')}
                  onBlur={handleBlur('password')}
                  style={styles.input}
                />
                {touched.password && errors.password && <Text style={styles.err}>{errors.password}</Text>}

                <Pressable onPress={() => switchStep('forgot_request')} style={styles.forgotLinkWrap}>
                  <Text style={[styles.forgotLink, { color: primaryColor }]}>Forgot password?</Text>
                </Pressable>

                <Pressable
                  disabled={isSubmitting}
                  onPress={() => handleSubmit()}
                  style={[styles.primaryBtn, { backgroundColor: primaryColor }]}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>{t.signInButton}</Text>
                  )}
                </Pressable>
              </View>
            )}
          </Formik>

          <Pressable
            disabled={googleBusy}
            onPress={async () => {
              setBanner(null);
              setGoogleBusy(true);
              try {
                const res = await onGoogleSignIn();
                if (!res.ok) {
                  setBanner({ type: 'error', text: res.message || 'Unable to sign in with Google.' });
                }
              } finally {
                setGoogleBusy(false);
              }
            }}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>
              {googleBusy ? 'Connecting to Google...' : t.continueWithGoogle}
            </Text>
          </Pressable>
        </>
      ) : (
        <Formik
          initialValues={{ fullName: '', email: '', phone: '', password: '', confirmPassword: '' }}
          validationSchema={signUpSchema}
          onSubmit={async (v) => {
            setBanner(null);
            const res = await onPasswordSignUp(v);
            if (!res.ok) {
              setBanner({ type: 'error', text: res.message || 'Could not create account.' });
            }
          }}
        >
          {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting }) => (
            <View style={styles.form}>
              <TextInput
                placeholder="Full Name (e.g. Rameshbhai Patel)"
                value={values.fullName}
                onChangeText={handleChange('fullName')}
                onBlur={handleBlur('fullName')}
                style={styles.input}
              />
              {touched.fullName && errors.fullName && <Text style={styles.err}>{errors.fullName}</Text>}

              <TextInput
                placeholder="Email Address"
                autoCapitalize="none"
                keyboardType="email-address"
                value={values.email}
                onChangeText={handleChange('email')}
                onBlur={handleBlur('email')}
                style={styles.input}
              />
              {touched.email && errors.email && <Text style={styles.err}>{errors.email}</Text>}

              <TextInput
                placeholder="Mobile Number (+91 98250 44120)"
                keyboardType="phone-pad"
                value={values.phone}
                onChangeText={handleChange('phone')}
                onBlur={handleBlur('phone')}
                style={styles.input}
              />
              {touched.phone && errors.phone && <Text style={styles.err}>{errors.phone}</Text>}

              <TextInput
                placeholder="Password (min 8 characters)"
                secureTextEntry
                value={values.password}
                onChangeText={handleChange('password')}
                onBlur={handleBlur('password')}
                style={styles.input}
              />
              {touched.password && errors.password && <Text style={styles.err}>{errors.password}</Text>}

              <TextInput
                placeholder="Confirm Password"
                secureTextEntry
                value={values.confirmPassword}
                onChangeText={handleChange('confirmPassword')}
                onBlur={handleBlur('confirmPassword')}
                style={styles.input}
              />
              {touched.confirmPassword && errors.confirmPassword && (
                <Text style={styles.err}>{errors.confirmPassword}</Text>
              )}

              <Pressable
                disabled={isSubmitting}
                onPress={() => handleSubmit()}
                style={[styles.primaryBtn, { backgroundColor: primaryColor }]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Create Store Account</Text>
                )}
              </Pressable>
            </View>
          )}
        </Formik>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#FFF8F5' },
  brand: { fontSize: 13, fontWeight: '700', color: '#8E4A00', letterSpacing: 0.6, marginBottom: 4, textTransform: 'uppercase' },
  heading: { fontSize: 24, fontWeight: '700', color: '#231A13', marginBottom: 4 },
  sub: { fontSize: 13, color: '#554336', marginBottom: 16 },
  tabs: { flexDirection: 'row', backgroundColor: '#F3E7DF', borderRadius: 12, padding: 4, marginBottom: 16 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#554336' },
  tabTextActive: { color: '#FFFFFF' },
  banner: { borderRadius: 10, padding: 12, marginBottom: 14 },
  bannerError: { backgroundColor: '#FDECEC', borderWidth: 1, borderColor: '#F5C2C2' },
  bannerInfo: { backgroundColor: '#FFF3E0', borderWidth: 1, borderColor: '#E8B87D' },
  bannerErrorText: { color: '#991B1B', fontSize: 12, fontWeight: '600' },
  bannerInfoText: { color: '#7A3E00', fontSize: 12, fontWeight: '600' },
  codeCard: { backgroundColor: '#FFF3E0', borderRadius: 12, padding: 12, marginBottom: 14, alignItems: 'center', borderWidth: 1, borderColor: '#C86A00' },
  codeLabel: { fontSize: 11, color: '#7A3E00', fontWeight: '600' },
  codeValue: { fontSize: 22, fontWeight: '800', color: '#231A13', letterSpacing: 4, marginTop: 2 },
  form: { gap: 11 },
  input: { borderWidth: 1, borderColor: '#DBC2B1', borderRadius: 12, padding: 14, backgroundColor: '#FFFFFF', color: '#231A13' },
  err: { color: '#BA1A1A', fontSize: 12 },
  forgotLinkWrap: { alignSelf: 'flex-end' },
  forgotLink: { fontSize: 13, fontWeight: '600' },
  primaryBtn: { borderRadius: 12, padding: 15, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryBtn: { marginTop: 14, borderWidth: 1, borderColor: '#DBC2B1', borderRadius: 12, padding: 14, alignItems: 'center', backgroundColor: '#FFFFFF' },
  secondaryBtnText: { color: '#231A13', fontWeight: '600', fontSize: 14 },
});
