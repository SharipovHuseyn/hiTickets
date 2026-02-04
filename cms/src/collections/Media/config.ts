import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    staticDir: 'tmp',
    disableLocalStorage: true,
    formatOptions: {
      format:'avif',
      options:{
        quality: 80,
      }
    },
    imageSizes: [
      {
        name: 'thumbnail',
        width: 200,
        height: 200,
        crop: 'center',
        formatOptions: {
          format:'avif',
          options:{
            quality: 80,
          }
        }
      },
      {
        name: 'large',
        width: 1600,
        height: undefined,
        crop: 'center',
        formatOptions: {
          format:'avif',
          options:{
            quality: 80,
          }
        }
      },
    ],
    adminThumbnail: 'thumbnail',
  },
}
