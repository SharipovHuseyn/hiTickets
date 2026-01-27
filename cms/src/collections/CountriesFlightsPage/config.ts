import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const CountriesFlightsPage: GlobalConfig = {
  slug: 'countries-flights-page',
  admin: {
    description: 'Страница рейсов в конкретную страну',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
