import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const FlightsPage: GlobalConfig = {
  slug: 'flights-page',
  admin: {
    description: 'Главная страница авиабилетов',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
