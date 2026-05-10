import type { GlobalConfig } from 'payload'
import { imageFields, socialFields } from '../../fields'

export const SiteGlobals: GlobalConfig = {
  slug: 'site-globals',
  admin: {
    description: 'Глобальные настройки сайта: логотип, социальные сети, SEO-суффиксы, footer',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Logo',
          fields: [
            imageFields('logo', {
              label: 'Логотип сайта',
              localized: false,
              required: false,
            }),
          ],
        },
        {
          label: 'Социальные сети',
          fields: socialFields,
        },
        {
          label: 'SEO Globals',
          fields: [
            {
              type: 'group',
              name: 'seoGlobals',
              label: 'Глобальные SEO настройки',
              fields: [
                {
                  name: 'titleSuffix',
                  type: 'text',
                  label: 'Title Suffix (добавляется к заголовкам страниц)',
                  defaultValue: 'hitickets.ru',
                  localized: true,
                },
                {
                  name: 'descriptionSuffix',
                  type: 'textarea',
                  label: 'Meta Description Suffix',
                  required: false,
                  localized: true,
                },
                {
                  name: 'metaAuthor',
                  type: 'text',
                  label: 'Meta Author',
                  required: false,
                },
                {
                  name: 'metaPublisher',
                  type: 'text',
                  label: 'Meta Publisher',
                  required: false,
                },
              ],
            },
            {
              type: 'group',
              name: 'twitterGlobals',
              label: 'Twitter Global Fields',
              fields: [
                {
                  name: 'twitterSite',
                  type: 'text',
                  label: 'twitter:site',
                  required: false,
                },
                {
                  name: 'twitterCreator',
                  type: 'text',
                  label: 'twitter:creator',
                  required: false,
                },
              ],
            },
            {
              type: 'group',
              name: 'ogGlobals',
              label: 'Open Graph Global Fields',
              fields: [
                {
                  name: 'ogSiteName',
                  type: 'text',
                  label: 'og:site_name',
                  defaultValue: 'hitickets.ru',
                  localized: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Footer',
          fields: [
            {
              type: 'group',
              name: 'footer',
              label: 'Footer данные',
              fields: [
                {
                  type: 'group',
                  name: 'important',
                  label: 'Блок "Важно"',
                  fields: [
                    {
                      name: 'description',
                      type: 'text',
                      required: false,
                      localized: true,
                    },
                  ],
                },
                {
                  type: 'group',
                  name: 'copyright',
                  label: 'Блок "Копирайт"',
                  fields: [
                    {
                      name: 'description',
                      type: 'text',
                      required: false,
                      localized: true,
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Search Settings',
          fields: [
            {
              type: 'group',
              name: 'searchSettings',
              label: 'Настройки поиска',
              fields: [
                {
                  name: 'checkAviasalesAvailability',
                  type: 'checkbox',
                  label: 'Проверять наличие билетов на Aviasales',
                  defaultValue: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Amenity Icons',
          fields: [
            {
              type: 'group',
              name: 'amenityDefaultIcons',
              label: 'Fallback иконки amenities',
              fields: [
                imageFields('hotelAmenityDefault', {
                  label: 'Fallback иконка для hotel amenities',
                  localized: false,
                  required: false,
                }),
                imageFields('roomAmenityDefault', {
                  label: 'Fallback иконка для room amenities',
                  localized: false,
                  required: false,
                }),
                imageFields('metapolicyDefault', {
                  label: 'Fallback иконка для metapolicies',
                  localized: false,
                  required: false,
                }),
              ],
            },
          ],
        },
      ],
    },
  ],
}
