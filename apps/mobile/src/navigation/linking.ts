import type { LinkingOptions } from '@react-navigation/native';

export const appLinking: LinkingOptions<Record<string, object | undefined>> = {
  prefixes: ['jaydevnamkeens://', 'https://app.jaydevnamkeens.in'],
  config: {
    screens: {
      SignIn: 'sign-in',
      StoreOnboarding: 'onboarding',
      OrderDetail: 'orders/:orderId',
      BillDetail: 'bills/:billId',
      AdminInventory: 'inventory/low-stock',
    },
  },
};
