import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const CountriesPage: GlobalConfig = {
  slug: 'countries-page',
  admin: {
    description: 'Страница списка стран',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
