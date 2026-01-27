import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const AirlinesFlightsPage: GlobalConfig = {
  slug: 'airlines-flights-page',
  admin: {
    description: 'Страница рейсов конкретной авиакомпании',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
