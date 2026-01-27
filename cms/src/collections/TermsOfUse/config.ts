import type { GlobalConfig } from 'payload'

export const TermsOfUse: GlobalConfig = {
	slug: 'terms-of-use',
	admin: {
		description: 'Правила пользования',
		group: 'Страницы',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'heading',
			type: 'text',
			required: true,
			label: 'Заголовок',
		},
		{
			name: 'content',
			type: 'richText',
			required: true,
			label: 'Текст',
		},
	],
}
