import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Formik } from 'formik';
import { storeOnboardingSchema } from '@jaydev/domain';
import type { TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  primaryColor: string;
  onComplete: (values: { ownerName: string; storeName: string; phone: string; address: string; city: string; pincode: string }) => void;
}

export const StoreOnboardingScreen: React.FC<Props> = ({ t, primaryColor, onComplete }) => (
  <ScrollView contentContainerStyle={styles.container}>
    <Text style={styles.heading}>{t.storeRegistrationTitle}</Text>
    <Formik
      initialValues={{ ownerName: '', storeName: '', phone: '', address: '', city: '', pincode: '' }}
      validationSchema={storeOnboardingSchema}
      onSubmit={onComplete}
    >
      {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
        <>
          {(['ownerName', 'storeName', 'phone', 'address', 'city', 'pincode'] as const).map((key) => (
            <React.Fragment key={key}>
              <TextInput
                placeholder={key.replace(/([A-Z])/g, ' $1')}
                value={values[key]}
                onChangeText={handleChange(key)}
                onBlur={handleBlur(key)}
                style={styles.input}
              />
              {touched[key] && errors[key] && <Text style={styles.err}>{errors[key]}</Text>}
            </React.Fragment>
          ))}
          <Pressable onPress={() => handleSubmit()} style={[styles.btn, { backgroundColor: primaryColor }]}>
            <Text style={styles.btnText}>{t.completeRegistration}</Text>
          </Pressable>
        </>
      )}
    </Formik>
  </ScrollView>
);

const styles = StyleSheet.create({
  container: { padding: 24, gap: 10, backgroundColor: '#FFF8F5' },
  heading: { fontSize: 22, fontWeight: '700', color: '#231A13', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#DBC2B1', borderRadius: 12, padding: 14, backgroundColor: '#FFFFFF' },
  err: { color: '#BA1A1A', fontSize: 12 },
  btn: { borderRadius: 12, padding: 15, alignItems: 'center', marginTop: 12 },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
});
