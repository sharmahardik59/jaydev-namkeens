import React from 'react';

export const BrandLogo: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <img
    src="/icon-192.png"
    alt="Jaydev Namkeens"
    width={size}
    height={size}
    className="rounded-xl object-cover shadow-sm"
    loading="eager"
  />
);
