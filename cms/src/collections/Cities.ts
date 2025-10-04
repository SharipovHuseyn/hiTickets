import type { GlobalConfig } from 'payload'

export const Cities: GlobalConfig = {
	slug: 'cities',
	admin: {
		description: 'Города',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'cities',
			type: 'array',
			label: 'Города',
			fields: [
				{
					name: 'name',
					type: 'text',
					required: true,
					label: 'Название города',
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
