import type { CollectionConfig } from 'payload'

export const Countries: CollectionConfig = {
  slug: 'countries',
  admin: {
    description: 'Страны',
    useAsTitle: 'name',
    group: 'Авиабилеты',
  },
  access: {
    read: () => true,
  },
  fields: [
    // Основная информация
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'Название страны',
      localized: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      label: 'Slug',
      unique: true,
      index: true,
    },
    {
      name: 'isoCode',
      type: 'text',
      required: true,
      label: 'ISO код страны',
      admin: {
        description: 'Двухбуквенный код ISO 3166-1 alpha-2. Например: RU, US, DE',
      },
    },

    // Статистика
    {
      name: 'statistics',
      type: 'group',
      label: 'Статистика',
      fields: [
        {
          name: 'directFlights',
          type: 'number',
          label: 'Количество прямых рейсов',
          admin: {
            description: 'Например: 142 прямых рейса в Таиланд',
          },
        },
        {
          name: 'directFlightsFromCities',
          type: 'number',
          label: 'Прямых рейсов из городов',
          admin: {
            description: 'Например: Прямые рейсы в Таиланд летают из 142 городов',
          },
        },
        {
          name: 'airlinesCount',
          type: 'number',
          label: 'Количество авиакомпаний',
          admin: {
            description: 'Например: В Таиланд летает 121 авиакомпания',
          },
        },
        {
          name: 'airportsCount',
          type: 'number',
          label: 'Количество аэропортов',
          admin: {
            description: 'Например: 27 аэропортов Таиланда',
          },
        },
      ],
    },

    // Контент "Самое интересное о стране"
    {
      name: 'about',
      type: 'group',
      label: 'О стране',
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Заголовок',
          localized: true,
          admin: {
            placeholder: 'Самое интересное о стране {countryName}',
          },
        },
        {
          name: 'description',
          type: 'richText',
          label: 'Описание',
          localized: true,
          admin: {
            description: 'Основной текст о стране',
          },
        },
      ],
    },

    // Географическая информация
    {
      name: 'geography',
      type: 'group',
      label: 'География',
      fields: [
        {
          name: 'capital',
          type: 'array',
          label: 'Столица (столицы)',
          localized: true,
          fields: [
            {
              name: 'city',
              type: 'text',
              required: true,
            },
          ],
        },
        {
          name: 'region',
          type: 'text',
          label: 'Регион',
          localized: true,
          admin: {
            description: 'Например: Europe, Asia, Americas',
          },
        },
        {
          name: 'subregion',
          type: 'text',
          label: 'Подрегион',
          localized: true,
          admin: {
            description: 'Например: Western Europe, Southern Asia',
          },
        },
        {
          name: 'area',
          type: 'number',
          label: 'Площадь (км²)',
          admin: {
            description: 'Географическая площадь страны в квадратных километрах',
          },
        },
        {
          name: 'population',
          type: 'number',
          label: 'Население',
          admin: {
            description: 'Численность населения страны',
          },
        },
      ],
    },

    // Связи с другими коллекциями
    {
      name: 'cities',
      type: 'relationship',
      relationTo: 'cities',
      label: 'Города в стране',
      admin: {
        description: 'Все города, принадлежащие этой стране',
      },
      hasMany: true,
    },
    {
      name: 'airports',
      type: 'relationship',
      relationTo: 'airports',
      label: 'Аэропорты в стране',
      admin: {
        description: 'Все аэропорты, расположенные в этой стране',
      },
      hasMany: true,
    },

    // Медиа и флаги
    {
      name: 'media',
      type: 'group',
      label: 'Медиа',
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          label: 'Изображение страны',
        },
        {
          name: 'flagSvg',
          type: 'text',
          label: 'URL флага (SVG)',
          admin: {
            description: 'Ссылка на SVG флаг страны',
          },
        },
        {
          name: 'flagPng',
          type: 'text',
          label: 'URL флага (PNG)',
          admin: {
            description: 'Ссылка на PNG флаг страны',
          },
        },
      ],
    },
  ],
}
