import type { ImageSourcePropType } from 'react-native';
import type { SnackCategory } from '@jaydev/domain';

export const STITCH_BRAND_EMBLEM: ImageSourcePropType = require('../../assets/stitch/brand-emblem.png');

const SNACK_CATEGORY_IMAGES: Record<SnackCategory, ImageSourcePropType> = {
  sev: require('../../assets/stitch/snack-sev.jpg'),
  chawana_mix: require('../../assets/stitch/snack-chawana.jpg'),
  tumtum_kurkure: require('../../assets/stitch/snack-tumtum.jpg'),
  chakri_gathiya: require('../../assets/stitch/snack-chakri.jpg'),
  wafers: require('../../assets/stitch/snack-wafers.jpg'),
};

export function getSnackPhotoSource(category: SnackCategory): ImageSourcePropType {
  return SNACK_CATEGORY_IMAGES[category] ?? SNACK_CATEGORY_IMAGES.sev;
}
