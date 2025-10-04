import type { CollectionConfig } from 'payload'

export const DirectionSlides: CollectionConfig = {
	slug: 'direction-slides',
	admin: {
		useAsTitle: 'title',
		description: 'Слайды для секции направлений',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'title',
			type: 'text',
			required: true,
			label: 'Заголовок',
		},
		{
			name: 'subtitle',
			type: 'text',
			label: 'Подзаголовок',
		},
		{
			name: 'image',
			type: 'upload',
			relationTo: 'media',
			required: true,
			label: 'Изображение',
		},
		{
			name: 'link',
			type: 'text',
			label: 'Ссылка',
		},
		{
			name: 'categories',
			type: 'relationship',
			relationTo: 'direction-categories',
			hasMany: true,
			required: true,
			label: 'Категории',
			admin: {
				description: 'Выберите категории, к которым относится этот слайд',
			},
		},
		{
			name: 'isVisible',
			type: 'checkbox',
			label: 'Показать',
			defaultValue: true,
		},
		{
			name: 'order',
			type: 'number',
			label: 'Порядок сортировки',
			admin: {
				description: 'Используется для упорядочивания слайдов в слайдере',
			},
		},
	],
}
