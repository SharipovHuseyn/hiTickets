import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields } from '../../fields'

export const RailwaysTrainDetailsPage: GlobalConfig = {
  slug: 'railways-train-details-page',
  admin: {
    description: 'Страница детальной информации о поезде',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [...heroFields, ...seoBlockFields],
}
