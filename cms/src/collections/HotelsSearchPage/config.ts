import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const HotelsSearchPage: GlobalConfig = {
  slug: 'hotels-search-page',
  admin: {
    description: 'Страница поиска отелей',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
