import React from 'react';

export const ConnectivityBanner: React.FC<{ isOnline: boolean; onlineText: string; offlineText: string }> = ({
  isOnline,
  onlineText,
  offlineText,
}) => (
  <div
    className="w-full px-4 py-1.5 text-center text-xs font-semibold text-white"
    style={{ backgroundColor: isOnline ? '#146C43' : '#9A5B00' }}
    role="status"
    aria-live="polite"
  >
    {isOnline ? onlineText : offlineText}
  </div>
);
