import type { CollectionConfig } from 'payload'

export const Airlines: CollectionConfig = {
	slug: 'airlines',
	admin: {
		description: 'Авиакомпании',
		useAsTitle: 'name',
		group: 'Авиабилеты',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'name',
			type: 'text',
			required: true,
			label: 'Название авиакомпании',
			localized: true,
		},
		{
			name: 'slug',
			type: 'text',
			required: true,
			label: 'Slug',
			unique: true,
			index: true,
		},
		{
			name: 'iataCode',
			type: 'text',
			required: true,
			label: 'IATA код авиакомпании',
			admin: {
				description: 'Двухбуквенный код. Например: SU, LH, AA, QR',
			},
		},
		{
			name: 'icaoCode',
			type: 'text',
			required: true,
			label: 'ICAO код авиакомпании',
			admin: {
				description: 'Трёхбуквенный код. Например: AFL, DLH, AAL',
			},
		},
		{
			name: 'isLowcost',
			type: 'checkbox',
			label: 'Лоукостер',
			defaultValue: false,
			admin: {
				description: 'Является ли авиакомпания лоукостером',
			},
		},
	],
}
