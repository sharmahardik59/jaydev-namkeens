import React from 'react';
import { STITCH_BRAND_EMBLEM } from '../../services/stitchAssets';

interface Props {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<Props> = ({ size = 40, className = '' }) => (
  <img
    src={STITCH_BRAND_EMBLEM}
    alt="Jaydev Namkeens Emblem"
    width={size}
    height={size}
    className={`shrink-0 rounded-xl object-cover shadow-sm ${className}`}
    style={{ width: size, height: size }}
  />
);
