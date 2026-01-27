import type { Field } from 'payload'

export const airlineContactFields: Field[] = [
  {
    type: 'group',
    name: 'airlineContact',
    label: 'Контакты авиакомпании',
    fields: [
      {
        name: 'website',
        type: 'text',
        label: 'Веб-сайт',
        required: false,
        localized: true,
      },
      {
        name: 'phone',
        type: 'text',
        label: 'Телефон',
        required: false,
        localized: true,
      },
      {
        name: 'address',
        type: 'text',
        label: 'Адрес',
        required: false,
        localized: true,
      },
      {
        name: 'fleet',
        type: 'text',
        label: 'Флот (кол-во самолётов)',
        required: false,
        localized: true,
      },
    ],
  },
]
