import type { SnackCategory } from '@jaydev/domain';

export const STITCH_BRAND_EMBLEM = '/assets/stitch/brand-emblem.png';

const SNACK_CATEGORY_IMAGES: Record<SnackCategory, string> = {
  sev: '/assets/stitch/snack-sev.jpg',
  chawana_mix: '/assets/stitch/snack-chawana.jpg',
  tumtum_kurkure: '/assets/stitch/snack-tumtum.jpg',
  chakri_gathiya: '/assets/stitch/snack-chakri.jpg',
  wafers: '/assets/stitch/snack-wafers.jpg',
};

export function getSnackPhotoUrl(category: SnackCategory): string {
  return SNACK_CATEGORY_IMAGES[category] ?? SNACK_CATEGORY_IMAGES.sev;
}

export const SNACK_CATEGORY_LABELS: Record<SnackCategory, string> = {
  sev: 'Sev',
  chawana_mix: 'Chawana Mix',
  tumtum_kurkure: 'Tumtum & Kurkure',
  chakri_gathiya: 'Chakri & Gathiya',
  wafers: 'Wafers',
};
