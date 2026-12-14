import { Linking, Platform } from 'react-native';
import { buildAppleMapsDirectionsUrl, buildGoogleMapsDirectionsUrl } from '@jaydev/domain';

export async function openStoreDeliveryDirections(address: string, latitude?: number, longitude?: number) {
  const url =
    Platform.OS === 'ios'
      ? buildAppleMapsDirectionsUrl({ address, latitude, longitude })
      : buildGoogleMapsDirectionsUrl({ address, latitude, longitude });
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  }
}
