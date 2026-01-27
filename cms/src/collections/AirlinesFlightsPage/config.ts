import type { GlobalConfig } from 'payload'
import { heroFields, seoBlockFields, airlineContactFields } from '../../fields'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

export const AirlinesFlightsPage: GlobalConfig = {
  slug: 'airlines-flights-page',
  admin: {
    description: 'Страница рейсов конкретной авиакомпании',
    group: 'Страницы',
  },
  access: {
    read: () => true,
  },
  fields: [
    ...heroFields,
    ...seoBlockFields,
    {
      type: 'group',
      name: 'airlineLuggageRules',
      label: 'Правила перевоза багажа',
      fields: [
        {
          name: 'content',
          type: 'richText',
          label: 'Содержание',
          editor: lexicalEditor(),
          required: false,
          localized: true,
        },
      ],
    },
    {
      type: 'group',
      name: 'airlineDetails',
      label: 'Сведения об авиакомпании',
      fields: [
        {
          name: 'content',
          type: 'richText',
          label: 'Содержание',
          editor: lexicalEditor(),
          required: false,
          localized: true,
        },
      ],
    },
    ...airlineContactFields,
  ],
}
