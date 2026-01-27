import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const HotelsHotelDetailsPage: GlobalConfig = {
  slug: 'hotels-hotel-details-page',
  admin: {
    description: 'Страница детальной информации об отеле',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
