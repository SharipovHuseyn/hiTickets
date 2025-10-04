import type { CollectionConfig } from 'payload'

export const BlogCategories: CollectionConfig = {
	slug: 'blog-categories',
	admin: {
		useAsTitle: 'name',
		description: 'Категории блога',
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
		},
		{
			name: 'slug',
			type: 'text',
			required: true,
			label: 'Slug',
		},
	],
}
