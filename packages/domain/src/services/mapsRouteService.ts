export const JAYDEV_ORIGIN_ADDRESS = 'Jaydev Namkeens, Sihunj Chowkdi, Gujarat, India';

export interface RouteDestination {
  address: string;
  latitude?: number;
  longitude?: number;
}

export function buildGoogleMapsDirectionsUrl(destination: RouteDestination): string {
  const originParam = encodeURIComponent(JAYDEV_ORIGIN_ADDRESS);
  const destValue =
    destination.latitude !== undefined && destination.longitude !== undefined
      ? `${destination.latitude},${destination.longitude}`
      : destination.address;
  const destParam = encodeURIComponent(destValue);
  return `https://www.google.com/maps/dir/?api=1&origin=${originParam}&destination=${destParam}&travelmode=driving`;
}

export function buildAppleMapsDirectionsUrl(destination: RouteDestination): string {
  const saddr = encodeURIComponent(JAYDEV_ORIGIN_ADDRESS);
  const daddr = encodeURIComponent(
    destination.latitude !== undefined && destination.longitude !== undefined
      ? `${destination.latitude},${destination.longitude}`
      : destination.address
  );
  return `http://maps.apple.com/?saddr=${saddr}&daddr=${daddr}&dirflg=d`;
}
