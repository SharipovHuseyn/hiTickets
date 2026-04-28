import type { CollectionConfig } from 'payload'

/**
 * Room Amenity Icons Collection
 *
 * Maps ETG room amenity codes (e.g. "has-wifi", "air-conditioning") to SVG icons.
 * Used by hotel-enricher to resolve roomAmenities into renderable icon URLs.
 */
export const RoomAmenityIcons: CollectionConfig = {
  slug: 'room-amenity-icons',
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'label', 'icon', 'updatedAt'],
    description: 'Маппинг ETG кодов удобств номера на иконки',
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
        description: 'ETG код удобства (значения синхронизируются из ETG hotel/static)',
      },
    },
    {
      name: 'label',
      type: 'text',
      required: true,
      localized: true,
      admin: {
        description: 'Человекочитаемое название (например: Wi-Fi, Кондиционер)',
      },
    },
    {
      name: 'icon',
      type: 'upload',
      relationTo: 'media',
      required: false,
      admin: {
        description: 'Иконка (рекомендуется SVG 24x24). Можно загрузить после ETG sync.',
      },
    },
  ],
}
