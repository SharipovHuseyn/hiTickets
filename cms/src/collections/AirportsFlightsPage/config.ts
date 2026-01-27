import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const AirportsFlightsPage: GlobalConfig = {
  slug: 'airports-flights-page',
  admin: {
    description: 'Страница рейсов конкретного аэропорта',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
