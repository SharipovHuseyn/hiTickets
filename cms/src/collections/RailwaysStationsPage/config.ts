import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysStationsPage: GlobalConfig = {
  slug: 'railways-stations-page',
  admin: {
    description: 'Страница списка ж/д станций',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
