import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const CitiesFlightsPage: GlobalConfig = {
  slug: 'cities-flights-page',
  admin: {
    description: 'Страница рейсов конкретного города',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
