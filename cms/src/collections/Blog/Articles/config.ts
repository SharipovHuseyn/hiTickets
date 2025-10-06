import type { CollectionConfig } from 'payload'
import type { Field } from 'payload'

const ContentTabFields: Field[] = [
  {
    name: 'content',
    type: 'richText',
    required: true,
    localized: true,
  },
]

const DefaultFields: Field[] = [
  {
    name: 'title',
    type: 'text',
    required: true,
    label: 'Заголовок статьи',
    localized: true,
  },
  {
    name: 'excerpt',
    type: 'textarea',
    required: true,
    label: 'Краткое описание',
    localized: true,
    admin: {
      description: 'Максимум 160 символов. Используется в SEO.',
      rows: 3,
    },
  },
  {
    name: 'slug',
    type: 'text',
    required: true,
    label: 'Slug',
  },
]

export const TabsField: Field = {
  type: 'tabs',
  tabs: [
    {
      label: 'Default',
      description: 'Базовые поля страницы',
      fields: DefaultFields,
    },
    {
      label: 'Content',
      description: 'Контент статьи',
      fields: ContentTabFields,
    },
  ],
}

export const BlogArticles: CollectionConfig = {
  slug: 'blog-articles',
  admin: {
    useAsTitle: 'title',
    description: 'Статьи блога',
    group: 'Блог',
  },
  access: {
    read: () => true,
  },
  fields: [TabsField],
}
