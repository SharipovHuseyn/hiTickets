import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysRouteDetailsPage: GlobalConfig = {
  slug: 'railways-route-details-page',
  admin: {
    description: 'Страница детальной информации о ж/д маршруте',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
