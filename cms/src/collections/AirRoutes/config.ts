import type { GlobalConfig } from 'payload'

export const AirRoutes: GlobalConfig = {
	slug: 'air-routes',
	admin: {
		description: 'Авиа маршруты',
		group: 'Авиабилеты',

	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'routes',
			type: 'array',
			label: 'Маршруты',
			fields: [
				{
					name: 'name',
					type: 'text',
					required: true,
					label: 'Название маршрута',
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
