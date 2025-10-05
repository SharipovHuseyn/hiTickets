import type { CollectionConfig } from 'payload'

export const BlogCategories: CollectionConfig = {
	slug: 'blog-categories',
	admin: {
		useAsTitle: 'name',
		description: 'Категории блога',
		group: 'Блог',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'name',
			type: 'text',
			required: true,
			label: 'Название категории',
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
