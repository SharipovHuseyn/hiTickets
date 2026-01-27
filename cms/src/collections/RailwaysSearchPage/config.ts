import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysSearchPage: GlobalConfig = {
  slug: 'railways-search-page',
  admin: {
    description: 'Страница поиска ж/д билетов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
