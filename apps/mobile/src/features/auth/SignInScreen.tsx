import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Formik } from 'formik';
import {
  forgotPasswordRequestSchema,
  forgotPasswordResetSchema,
  signInSchema,
} from '@jaydev/domain';
import type { TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  primaryColor: string;
  onPasswordSignIn: (identifier: string, password: string) => Promise<void> | void;
  onGoogleSignIn: () => void;
  onRequestPasswordReset?: (identifier: string) => Promise<boolean>;
  onCompletePasswordReset?: (code: string, newPassword: string) => Promise<boolean>;
}

type AuthStep = 'sign_in' | 'forgot_request' | 'forgot_verify';

export const SignInScreen: React.FC<Props> = ({
  t,
  primaryColor,
  onPasswordSignIn,
  onGoogleSignIn,
  onRequestPasswordReset,
  onCompletePasswordReset,
}) => {
  const [step, setStep] = useState<AuthStep>('sign_in');
  const [resetIdentifier, setResetIdentifier] = useState('');

  if (step === 'forgot_request') {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Reset Your Password</Text>
        <Text style={styles.sub}>Enter your registered email or mobile number to receive a reset code.</Text>
        <Formik
          initialValues={{ identifier: resetIdentifier }}
          validationSchema={forgotPasswordRequestSchema}
          onSubmit={async (v) => {
            const ok = onRequestPasswordReset ? await onRequestPasswordReset(v.identifier) : true;
            if (ok) {
              setResetIdentifier(v.identifier.trim());
              setStep('forgot_verify');
            }
          }}
        >
          {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
            <View style={styles.form}>
              <TextInput
                placeholder="Email or +91 98250 44120"
                value={values.identifier}
                onChangeText={handleChange('identifier')}
                onBlur={handleBlur('identifier')}
                style={styles.input}
              />
              {touched.identifier && errors.identifier && <Text style={styles.err}>{errors.identifier}</Text>}
              <Pressable onPress={() => handleSubmit()} style={[styles.primaryBtn, { backgroundColor: primaryColor }]}>
                <Text style={styles.primaryBtnText}>Send Reset Code</Text>
              </Pressable>
              <Pressable onPress={() => setStep('sign_in')} style={styles.googleBtn}>
                <Text style={styles.googleBtnText}>Back to Sign In</Text>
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
        <Text style={styles.heading}>Enter Verification Code</Text>
        <Text style={styles.sub}>We sent a code to {resetIdentifier}.</Text>
        <Formik
          initialValues={{ code: '', newPassword: '', confirmPassword: '' }}
          validationSchema={forgotPasswordResetSchema}
          onSubmit={async (v) => {
            const ok = onCompletePasswordReset ? await onCompletePasswordReset(v.code, v.newPassword) : true;
            if (ok) setStep('sign_in');
          }}
        >
          {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
            <View style={styles.form}>
              <TextInput
                placeholder="6-digit code"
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
              {touched.confirmPassword && errors.confirmPassword && <Text style={styles.err}>{errors.confirmPassword}</Text>}
              <Pressable onPress={() => handleSubmit()} style={[styles.primaryBtn, { backgroundColor: primaryColor }]}>
                <Text style={styles.primaryBtnText}>Update Password &amp; Sign In</Text>
              </Pressable>
              <Pressable onPress={() => setStep('forgot_request')} style={styles.googleBtn}>
                <Text style={styles.googleBtnText}>Back</Text>
              </Pressable>
            </View>
          )}
        </Formik>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>{t.signInTitle}</Text>
      <Formik
        initialValues={{ identifier: '', password: '' }}
        validationSchema={signInSchema}
        onSubmit={(v) => onPasswordSignIn(v.identifier, v.password)}
      >
        {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
          <View style={styles.form}>
            <TextInput
              placeholder="+91 98250 44120"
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

            <Pressable onPress={() => setStep('forgot_request')} style={styles.forgotLinkWrap}>
              <Text style={[styles.forgotLink, { color: primaryColor }]}>Forgot password?</Text>
            </Pressable>

            <Pressable onPress={() => handleSubmit()} style={[styles.primaryBtn, { backgroundColor: primaryColor }]}>
              <Text style={styles.primaryBtnText}>{t.signInButton}</Text>
            </Pressable>
          </View>
        )}
      </Formik>
      <Pressable onPress={onGoogleSignIn} style={styles.googleBtn}>
        <Text style={styles.googleBtnText}>{t.continueWithGoogle}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#FFF8F5' },
  heading: { fontSize: 24, fontWeight: '700', color: '#231A13', marginBottom: 8 },
  sub: { fontSize: 13, color: '#554336', marginBottom: 18 },
  form: { gap: 12 },
  input: { borderWidth: 1, borderColor: '#DBC2B1', borderRadius: 12, padding: 14, backgroundColor: '#FFFFFF' },
  err: { color: '#BA1A1A', fontSize: 12 },
  forgotLinkWrap: { alignSelf: 'flex-end' },
  forgotLink: { fontSize: 13, fontWeight: '600' },
  primaryBtn: { borderRadius: 12, padding: 15, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  googleBtn: { marginTop: 14, borderWidth: 1, borderColor: '#DBC2B1', borderRadius: 12, padding: 15, alignItems: 'center' },
  googleBtnText: { color: '#231A13', fontWeight: '600' },
});
