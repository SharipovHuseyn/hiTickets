import type { CollectionConfig } from 'payload'

export const DirectionCategories: CollectionConfig = {
	slug: 'direction-categories',
	admin: {
		useAsTitle: 'name',
		description: 'Категории направлений для группировки слайдов',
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
			admin: {
				description: 'Например: "Популярные направления", "Европа", "Азия"',
			},
		},
		{
			name: 'slug',
			type: 'text',
			required: true,
			unique: true,
			label: 'Slug',
			admin: {
				description: 'URL-совместимое название (например: popular, europe, asia)',
			},
		},
		{
			name: 'order',
			type: 'number',
			label: 'Порядок отображения',
			defaultValue: 0,
			admin: {
				description: 'Используется для сортировки категорий в списке',
			},
		},
		{
			name: 'isActive',
			type: 'checkbox',
			label: 'Активна',
			defaultValue: true,
			admin: {
				description: 'Неактивные категории не будут отображаться на сайте',
			},
		},
	],
}
