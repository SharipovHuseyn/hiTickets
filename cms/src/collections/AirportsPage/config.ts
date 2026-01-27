import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const AirportsPage: GlobalConfig = {
  slug: 'airports-page',
  admin: {
    description: 'Страница списка аэропортов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
