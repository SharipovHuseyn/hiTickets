import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const HotelsPage: GlobalConfig = {
  slug: 'hotels-page',
  admin: {
    description: 'Главная страница отелей',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
