import type { GlobalConfig } from 'payload'

export const AirTicketsPage: GlobalConfig = {
  slug: 'air-tickets-page',
  admin: {
    description: 'Управление контентом страницы "Авиабилеты"',
    group: 'Авиабилеты',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'mainHeading',
      type: 'text',
      required: true,
      label: 'Главный заголовок',
      localized: true,
    },
    {
      name: 'advantagesSection',
      type: 'group',
      label: 'Секция - Преимущества',
      fields: [
        {
          name: 'heading',
          type: 'text',
          required: true,
          label: 'Заголовок',
          localized: true,
        },
        {
          name: 'subheading',
          type: 'text',
          label: 'Подзаголовок',
          localized: true,
        },
        {
          name: 'cards',
          type: 'array',
          label: 'Карточки преимущества',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
              label: 'Заголовок',
              localized: true,
            },
            {
              name: 'description',
              type: 'textarea',
              label: 'Описание',
              localized: true,
            },
            {
              name: 'linkTitle',
              type: 'text',
              label: 'Название ссылки',
              localized: true,
            },
            {
              name: 'link',
              type: 'text',
              label: 'Ссылка',
            },
            {
              name: 'icon',
              type: 'code',
              label: 'SVG иконка',
              admin: {
                language: 'xml',
              },
            },
          ],
        },
      ],
    },
    {
      name: 'directionsSection',
      type: 'group',
      label: 'Секция - Популярные направления',
      fields: [
        {
          name: 'heading',
          type: 'text',
          label: 'Заголовок секции',
        },
        {
          name: 'subheading',
          type: 'text',
          label: 'Подзаголовок секции',
        },
        {
          name: 'selectedCategories',
          type: 'relationship',
          relationTo: 'direction-categories',
          hasMany: true,
          label: 'Категории для отображения',
          admin: {
            description:
              'Выберите категории, которые будут показаны на странице. Пользователь сможет переключаться между ними.',
          },
        },
        {
          name: 'slider',
          type: 'group',
          label: 'Слайдер',
          fields: [
            {
              name: 'selectedSlides',
              type: 'relationship',
              relationTo: 'direction-slides',
              hasMany: true,
              label: 'Выбранные слайды',
              admin: {
                description: 'Выберите слайды для отображения в слайдере',
              },
            },
          ],
        },
      ],
    },
    {
      name: 'countriesSection',
      type: 'group',
      label: 'Секция - Страны',
      fields: [
        {
          name: 'heading',
          type: 'text',
          label: 'Заголовок',
        },
        {
          name: 'showCountries',
          type: 'checkbox',
          label: 'Показать страны',
          defaultValue: true,
          admin: {
            description: 'Страны управляются через глобальную настройку "Страны"',
          },
        },
      ],
    },
    {
      name: 'airlinesSection',
      type: 'group',
      label: 'Секция - Авиакомпании',
      fields: [
        {
          name: 'heading',
          type: 'text',
          label: 'Заголовок',
        },
        {
          name: 'description',
          type: 'textarea',
          label: 'Описание',
        },
        {
          name: 'showAirlines',
          type: 'checkbox',
          label: 'Показать авиакомпании',
          defaultValue: true,
          admin: {
            description: 'Авиакомпании управляются через глобальную настройку "Авиакомпании"',
          },
        },
      ],
    },
    {
      name: 'faqSection',
      type: 'group',
      label: 'Секция - Часто задаваемые вопросы',
      fields: [
        {
          name: 'heading',
          type: 'text',
          label: 'Заголовок',
        },
        {
          name: 'footer',
          type: 'group',
          label: 'Подвал',
          fields: [
            {
              name: 'heading',
              type: 'text',
              label: 'Заголовок',
            },
            {
              name: 'subheading',
              type: 'text',
              label: 'Подзаголовок',
            },
            {
              name: 'linkTitle',
              type: 'text',
              label: 'Название ссылки',
            },
            {
              name: 'link',
              type: 'text',
              label: 'Ссылка',
            },
          ],
        },
        {
          name: 'questions',
          type: 'array',
          label: 'Вопросы',
          fields: [
            {
              name: 'question',
              type: 'text',
              required: true,
              label: 'Вопрос',
            },
            {
              name: 'answer',
              type: 'textarea',
              required: true,
              label: 'Ответ',
            },
          ],
        },
      ],
    },
    {
      name: 'travelJournalSection',
      type: 'group',
      label: 'Секция - Журнал Путешествий',
      fields: [
        {
          name: 'heading',
          type: 'text',
          label: 'Заголовок',
        },
        {
          name: 'blogCategories',
          type: 'relationship',
          relationTo: 'blog-categories',
          hasMany: true,
          label: 'Категории блога',
        },
        {
          name: 'selectedArticles',
          type: 'relationship',
          relationTo: 'blog-articles',
          hasMany: true,
          label: 'Статьи',
        },
      ],
    },
    {
      name: 'seoSection',
      type: 'group',
      label: 'Секция - SEO блок',
      fields: [
        {
          name: 'heading',
          type: 'text',
          label: 'Заголовок',
          localized: true,
        },
        {
          name: 'subheading',
          type: 'text',
          label: 'Подзаголовок',
          localized: true,
        },
        {
          name: 'icon',
          type: 'code',
          label: 'SVG иконка',
          admin: {
            language: 'xml',
          },
        },
        {
          name: 'description',
          type: 'textarea',
          label: 'Длинное описание',
        },
      ],
    },
    {
      name: 'navigationEnabled',
      type: 'checkbox',
      label: 'Показать секцию навигации',
      defaultValue: true,
      admin: {
        description:
          'Навигация управляется через отдельную глобальную настройку "Навигация по авиаперелетам"',
      },
    },
  ],
}
