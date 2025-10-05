import type { GlobalConfig } from 'payload'

export const Airlines: GlobalConfig = {
	slug: 'airlines',
	admin: {
		description: 'Авиакомпании',
		group: 'Авиабилеты',

	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'airlines',
			type: 'array',
			label: 'Авиакомпании',
			fields: [
				{
					name: 'name',
					type: 'text',
					required: true,
					label: 'Название авиакомпании',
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
