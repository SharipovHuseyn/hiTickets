import type { GlobalConfig } from 'payload'

export const Countries: GlobalConfig = {
	slug: 'countries',
	admin: {
		description: 'Страны',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'countries',
			type: 'array',
			label: 'Страны',
			fields: [
				{
					name: 'name',
					type: 'text',
					required: true,
					label: 'Название страны',
				},
				{
					name: 'slug',
					type: 'text',
					required: true,
					label: 'Slug',
				},
			],
		},
	],
}
