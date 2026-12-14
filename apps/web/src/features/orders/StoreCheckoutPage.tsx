import React from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { checkoutOrderSchema, type DeliverySlot } from '@jaydev/domain';
import type { TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  onConfirmOrder: (deliverySlot: DeliverySlot, notes: string) => void;
}

export const StoreCheckoutPage: React.FC<Props> = ({ t, onConfirmOrder }) => (
  <section className="max-w-xl space-y-5">
    <h1 className="font-display text-3xl">Review &amp; Confirm Order</h1>
    <Formik
      initialValues={{ deliverySlot: 'tomorrow_morning' as DeliverySlot, notes: '' }}
      validationSchema={checkoutOrderSchema}
      onSubmit={(v) => onConfirmOrder(v.deliverySlot, v.notes)}
    >
      <Form className="space-y-4 rounded-2xl border p-6" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
        <div>
          <label className="mb-1 block text-xs font-semibold">Preferred Delivery Window</label>
          <Field as="select" name="deliverySlot" className="w-full rounded-xl border px-3.5 py-2.5 text-sm" style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}>
            <option value="tomorrow_morning">Tomorrow Morning</option>
            <option value="afternoon_route">Afternoon Route</option>
            <option value="urgent">Urgent Dispatch</option>
          </Field>
          <ErrorMessage name="deliverySlot" component="p" className="mt-1 text-xs text-red-600" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Delivery Note (Optional)</label>
          <Field as="textarea" name="notes" rows={3} placeholder="Shop opening time or landmark..." className="w-full rounded-xl border px-3.5 py-2.5 text-sm" style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }} />
          <ErrorMessage name="notes" component="p" className="mt-1 text-xs text-red-600" />
        </div>
        <button type="submit" className="w-full rounded-xl py-3 text-sm font-semibold text-white" style={{ backgroundColor: 'var(--jn-primary)' }}>
          {t.placeOrder}
        </button>
      </Form>
    </Formik>
  </section>
);
