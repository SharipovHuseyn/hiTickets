import type { GlobalConfig } from 'payload'

export const PrivacyPolicy: GlobalConfig = {
	slug: 'privacy-policy',
	admin: {
		description: 'Политика конфиденциальности',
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
