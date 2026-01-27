import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const AirlinesPage: GlobalConfig = {
  slug: 'airlines-page',
  admin: {
    description: 'Страница списка авиакомпаний',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
