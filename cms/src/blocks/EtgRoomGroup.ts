import type { Block } from 'payload'

export const EtgRoomGroup: Block = {
	slug: 'etg-room-group',
	labels: {
		singular: 'Группа номеров',
		plural: 'Группы номеров',
	},
	fields: [
		{
			name: 'roomGroupId',
			type: 'number',
			label: 'ID группы номеров',
			admin: {
				description: 'Уникальный ID группы номеров в системе ETG',
			},
		},
		{
			name: 'name',
			type: 'text',
			localized: true,
			label: 'Название',
			admin: {
				description: 'Название типа номера (локализованное)',
			},
		},
		{
			name: 'imagesExt',
			type: 'json',
			label: 'Изображения',
			admin: {
				description: 'Массив URL изображений с размерами',
			},
		},
		{
			name: 'amenities',
			type: 'json',
			label: 'Удобства',
			admin: {
				description: 'Массив кодов удобств номера',
			},
		},
		{
			name: 'rgExt',
			type: 'json',
			label: 'ETG Room Group Extension',
			admin: {
				description: 'Расширенная структура данных группы номеров ETG',
			},
		},
	],
}
