import type { CollectionConfig } from 'payload'

export const EtgReviews: CollectionConfig = {
	slug: 'etg-reviews',
	admin: {
		description: 'Отзывы об отелях ETG (из reviews dump)',
		group: 'Отели',
		defaultColumns: ['hid', 'reviewCount', 'averageRating'],
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'hid',
			type: 'number',
			required: true,
			unique: true,
			index: true,
			label: 'ETG Hotel ID',
			admin: {
				description: 'ETG hotel ID (links to EtgHotels)',
			},
		},
		{
			name: 'reviews',
			type: 'json',
			label: 'Отзывы',
			admin: {
				description: 'Array of review objects (author, text, rating, dates). Cannot be indexed per ETG compliance.',
			},
		},
		{
			name: 'reviewCount',
			type: 'number',
			label: 'Количество отзывов',
			admin: {
				description: 'Total number of reviews',
			},
		},
		{
			name: 'averageRating',
			type: 'number',
			index: true,
			label: 'Средний рейтинг',
			admin: {
				description: 'Average review rating',
				step: 0.1,
			},
		},
		{
			name: 'lastUpdated',
			type: 'date',
			label: 'Дата обновления ETG',
			admin: {
				description: 'Last ETG update',
			},
		},
	],
}
