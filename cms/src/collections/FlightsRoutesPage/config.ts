import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const FlightsRoutesPage: GlobalConfig = {
  slug: 'flights-routes-page',
  admin: {
    description: 'Страница списка авиамаршрутов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
