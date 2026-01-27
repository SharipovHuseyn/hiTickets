import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const CitiesPage: GlobalConfig = {
  slug: 'cities-page',
  admin: {
    description: 'Страница списка городов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
