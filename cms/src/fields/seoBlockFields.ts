import type { Field } from 'payload'
import { imageFields } from './imageFields'

/**
 * Content SEO block fields (title, text, image)
 * Used for on-page SEO content sections
 */
export const seoBlockFields: Field[] = [
  {
    type: 'group',
    name: 'seoBlock',
    label: 'SEO Content Block',
    fields: [
      {
        name: 'title',
        type: 'text',
        required: false,
        localized: true,
      },
      {
        name: 'text',
        type: 'richText',
        required: false,
        localized: true,
      },
      imageFields('', {
        label: 'Image',
        localized: false,
        required: false,
      }),
    ],
  },
]
