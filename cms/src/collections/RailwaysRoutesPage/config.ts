import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysRoutesPage: GlobalConfig = {
  slug: 'railways-routes-page',
  admin: {
    description: 'Страница списка ж/д маршрутов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
