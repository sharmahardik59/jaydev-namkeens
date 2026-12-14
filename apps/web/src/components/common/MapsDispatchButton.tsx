import React from 'react';
import { buildGoogleMapsDirectionsUrl } from '@jaydev/domain';

interface Props {
  address: string;
  latitude?: number;
  longitude?: number;
  label: string;
}

export const MapsDispatchButton: React.FC<Props> = ({ address, latitude, longitude, label }) => {
  const url = buildGoogleMapsDirectionsUrl({ address, latitude, longitude });
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
      style={{ borderColor: '#005F9D', color: '#005F9D' }}
    >
      {label}
    </a>
  );
};
