import type { Field } from 'payload'

/**
 * Social media and contact fields
 * Used in SiteGlobals for footer/header
 */
export const socialFields: Field[] = [
  {
    type: 'group',
    name: 'social',
    label: 'Социальные сети и контакты',
    fields: [
      {
        name: 'telegramBotLink',
        type: 'text',
        label: 'Telegram Bot Link',
        required: false,
      },
      {
        name: 'emailForFeedback',
        type: 'email',
        label: 'Email для обратной связи',
        required: false,
      },
      {
        name: 'telegramLink',
        type: 'text',
        label: 'Telegram Link',
        required: false,
      },
      {
        name: 'vkLink',
        type: 'text',
        label: 'VK Link',
        required: false,
      },
      {
        name: 'dzenLink',
        type: 'text',
        label: 'Dzen Link',
        required: false,
      },
    ],
  },
]
