import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysPage: GlobalConfig = {
  slug: 'railways-page',
  admin: {
    description: 'Главная страница ж/д билетов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
