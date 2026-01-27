import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const FlightsRouteDetailsPage: GlobalConfig = {
  slug: 'flights-route-details-page',
  admin: {
    description: 'Страница детальной информации об авиамаршруте',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
