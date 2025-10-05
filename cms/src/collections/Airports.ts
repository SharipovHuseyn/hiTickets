import type { GlobalConfig } from 'payload'

export const Airports: GlobalConfig = {
	slug: 'airports',
	admin: {
		description: 'Аэропорты',
		group: 'Авиабилеты',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'airports',
			type: 'array',
			label: 'Аэропорты',
			fields: [
				{
					name: 'name',
					type: 'text',
					required: true,
					label: 'Название аэропорта',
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
