import type { Field } from 'payload'
import { imageFields } from './imageFields'

/**
 * Standard hero block fields (title, subtitle, background image)
 * Used on all page globals
 */
export const heroFields: Field[] = [
  {
    type: 'group',
    name: 'hero',
    label: 'Hero Block',
    fields: [
      {
        name: 'title',
        type: 'text',
        required: true,
        localized: true,
      },
      {
        name: 'subtitle',
        type: 'textarea',
        required: false,
        localized: true,
      },
      imageFields('background', {
        label: 'Background Image',
        localized: false,
        required: false,
      }),
    ],
  },
]
