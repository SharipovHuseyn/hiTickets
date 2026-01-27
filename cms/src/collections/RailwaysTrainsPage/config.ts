import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysTrainsPage: GlobalConfig = {
  slug: 'railways-trains-page',
  admin: {
    description: 'Страница списка поездов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
