import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import { Linking } from 'react-native';

export type NotificationCategory = 'billing' | 'stock_update' | 'bill_downloaded';

export async function triggerLocalBusinessNotification(
  category: NotificationCategory,
  title: string,
  body: string,
  deepLink: string
) {
  const channelId = await notifee.createChannel({
    id: `jaydev_${category}`,
    name: category === 'stock_update' ? 'Stock Updates' : 'Bills & Orders',
    importance: AndroidImportance.HIGH,
  });

  await notifee.displayNotification({
    title,
    body,
    data: { deepLink, category },
    android: { channelId, pressAction: { id: 'default' } },
  });
}

export async function initNotifications(): Promise<() => void> {
  await notifee.requestPermission();
  await messaging().requestPermission();

  const handleOpenLink = (url?: string) => {
    if (url) void Linking.openURL(url);
  };

  // Cold-start tap redirection
  const initialNotif = await notifee.getInitialNotification();
  handleOpenLink(initialNotif?.notification?.data?.deepLink as string | undefined);
  const initialFcm = await messaging().getInitialNotification();
  handleOpenLink(initialFcm?.data?.deepLink as string | undefined);

  // Foreground FCM -> Notifee local banner
  const unsubFcm = messaging().onMessage(async (remoteMessage) => {
    const deepLink = String(remoteMessage.data?.deepLink || 'jaydevnamkeens://orders');
    await triggerLocalBusinessNotification(
      (remoteMessage.data?.category as NotificationCategory) || 'billing',
      remoteMessage.notification?.title ?? 'Jaydev Namkeens',
      remoteMessage.notification?.body ?? 'You have a new update.',
      deepLink
    );
  });

  // Background FCM tap redirection
  const unsubOpened = messaging().onNotificationOpenedApp((remoteMessage) => {
    handleOpenLink(remoteMessage.data?.deepLink as string | undefined);
  });

  // Foreground Notifee tap redirection
  const unsubNotifee = notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS) {
      handleOpenLink(detail.notification?.data?.deepLink as string | undefined);
    }
  });

  return () => {
    unsubFcm();
    unsubOpened();
    unsubNotifee();
  };
}
