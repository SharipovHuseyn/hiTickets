import type { CollectionConfig } from 'payload'

export const EtgPoi: CollectionConfig = {
	slug: 'etg-poi',
	admin: {
		description: 'Точки интереса рядом с отелями (из ETG POI dump)',
		group: 'Отели',
		defaultColumns: ['hid'],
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
			name: 'pois',
			type: 'json',
			label: 'Точки интереса',
			admin: {
				description: 'Array of POI objects (poi_name, poi_name_en, poi_type, poi_subtype, distance). Cannot be indexed per ETG compliance.',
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
