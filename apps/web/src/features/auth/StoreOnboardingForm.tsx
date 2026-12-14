import React from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { storeOnboardingSchema } from '@jaydev/domain';
import type { TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  onComplete: (values: { ownerName: string; storeName: string; phone: string; address: string; city: string; pincode: string }) => void;
}

export const StoreOnboardingForm: React.FC<Props> = ({ t, onComplete }) => (
  <div className="mx-auto max-w-lg rounded-3xl border p-8 shadow-sm" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
    <h1 className="font-display text-2xl">{t.storeRegistrationTitle}</h1>
    <Formik
      initialValues={{ ownerName: '', storeName: '', phone: '', address: '', city: '', pincode: '' }}
      validationSchema={storeOnboardingSchema}
      onSubmit={(values) => onComplete(values)}
    >
      <Form className="mt-5 space-y-3.5">
        {(['ownerName', 'storeName', 'phone', 'address', 'city', 'pincode'] as const).map((field) => (
          <div key={field}>
            <label className="mb-1 block text-xs font-semibold capitalize">{field.replace(/([A-Z])/g, ' $1')}</label>
            <Field name={field} className="w-full rounded-xl border px-3.5 py-2.5 text-sm" style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }} />
            <ErrorMessage name={field} component="p" className="mt-1 text-xs text-red-600" />
          </div>
        ))}
        <button type="submit" className="mt-2 w-full rounded-xl py-3 text-sm font-semibold text-white" style={{ backgroundColor: 'var(--jn-primary)' }}>
          {t.completeRegistration}
        </button>
      </Form>
    </Formik>
  </div>
);
