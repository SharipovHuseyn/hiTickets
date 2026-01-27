import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const FlightsSearchPage: GlobalConfig = {
  slug: 'flights-search-page',
  admin: {
    description: 'Страница поиска авиабилетов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
