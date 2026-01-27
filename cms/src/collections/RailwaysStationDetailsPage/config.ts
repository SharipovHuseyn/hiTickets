import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysStationDetailsPage: GlobalConfig = {
  slug: 'railways-station-details-page',
  admin: {
    description: 'Страница детальной информации о ж/д станции',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
