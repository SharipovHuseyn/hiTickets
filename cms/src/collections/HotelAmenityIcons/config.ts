import type { CollectionConfig } from 'payload'

/**
 * Hotel Amenity Icons Collection
 *
 * Maps ETG hotel amenity codes (from amenity_groups) to localized labels and icons.
 */
export const HotelAmenityIcons: CollectionConfig = {
  slug: 'hotel-amenity-icons',
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'label', 'icon', 'updatedAt'],
    description: 'Маппинг ETG кодов удобств отеля на иконки',
    group: 'Отели',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description: 'ETG код удобства отеля (значения синхронизируются из amenity_groups)',
      },
    },
    {
      name: 'label',
      type: 'text',
      required: true,
      localized: true,
      admin: {
        description: 'Локализованное название удобства (например: Wi-Fi, Банкомат)',
      },
    },
    {
      name: 'icon',
      type: 'upload',
      relationTo: 'media',
      required: false,
      admin: {
        description: 'Иконка (рекомендуется SVG 24x24). Можно загрузить после sync.',
      },
    },
  ],
}
