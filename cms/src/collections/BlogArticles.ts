import type { CollectionConfig } from 'payload'

export const BlogArticles: CollectionConfig = {
	slug: 'blog-articles',
	admin: {
		useAsTitle: 'title',
		description: 'Статьи блога',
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
		},
		{
			name: 'slug',
			type: 'text',
			required: true,
			label: 'Slug',
		},
	],
}
