import type { CollectionConfig } from 'payload'

/**
 * Hotel Metapolicy Icons Collection
 *
 * Maps ETG metapolicy keys (e.g. "parking", "pets", "check_in_check_out")
 * to localized labels and optional icons.
 */
export const HotelMetapolicyIcons: CollectionConfig = {
  slug: 'hotel-metapolicy-icons',
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'label', 'icon', 'updatedAt'],
    description: 'Маппинг ETG metapolicy ключей на иконки',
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
        description: 'ETG metapolicy ключ (например: parking, pets, shuttle)',
      },
    },
    {
      name: 'label',
      type: 'text',
      required: true,
      localized: true,
      admin: {
        description: 'Название для карточки отеля',
      },
    },
    {
      name: 'icon',
      type: 'upload',
      relationTo: 'media',
      required: false,
      admin: {
        description: 'Иконка (рекомендуется SVG 24x24)',
      },
    },
  ],
}
