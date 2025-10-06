import type { CollectionConfig } from 'payload'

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
	fields: [
		{
			name: 'title',
			type: 'text',
			required: true,
			label: 'Заголовок статьи',
			localized: true,
		},
		{
			name: 'slug',
			type: 'text',
			required: true,
			label: 'Slug',
		},
	],
}
