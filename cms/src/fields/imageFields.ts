import type { Field } from 'payload'

/**
 * Reusable image fields group (src + alt text)
 * Used for hero backgrounds, SEO blocks, logos, etc.
 */
export const imageFields = (
  fieldNamePrefix: string,
  options?: {
    label?: string
    localized?: boolean
    required?: boolean
  }
): Field => ({
  type: 'group',
  name: `${fieldNamePrefix}Image`,
  label: options?.label || 'Image',
  fields: [
    {
      name: 'src',
      type: 'upload',
      relationTo: 'media',
      required: options?.required ?? false,
      localized: options?.localized ?? false,
    },
    {
      name: 'alt',
      type: 'text',
      required: options?.required ?? false,
      localized: options?.localized ?? true,
    },
  ],
})
