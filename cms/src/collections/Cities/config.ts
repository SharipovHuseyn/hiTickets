import type { CollectionConfig } from 'payload'

export const Cities: CollectionConfig = {
	slug: 'cities',
	admin: {
		description: 'Города',
		useAsTitle: 'name',
		group: 'Авиабилеты',
	},
	access: {
		read: () => true,
	},
	hooks: {
		// Автоматическая привязка country по countryCode
		beforeChange: [
			async ({ data, req }) => {
				// Привязываем country по countryCode
				if (data.countryCode && !data.country) {
					const countryResult = await req.payload.find({
						collection: 'countries',
						where: {
							isoCode: { equals: data.countryCode },
						},
						limit: 1,
					})
					if (countryResult.docs.length > 0) {
						data.country = countryResult.docs[0].id
						console.log(`🔗 Привязана страна ${data.countryCode} → ${countryResult.docs[0].name}`)
					}
				}

				return data
			},
		],
	},
	fields: [
		// Основная информация
		{
			name: 'name',
			type: 'text',
			required: true,
			label: 'Название города',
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
			label: 'IATA код города',
			admin: {
				description: 'Трёхбуквенный IATA-код. Например: MOW, HKT, JFK',
			},
		},
		{
			name: 'fullName',
			type: 'text',
			label: 'Полное название',
			localized: true,
			admin: {
				description: 'Например: Phuket International Airport',
			},
		},
		{
			name: 'country',
			type: 'relationship',
			relationTo: 'countries',
			label: 'Страна',
			required: false,
			admin: {
				description: 'Связь с коллекцией Countries. Автоматически устанавливается по countryCode',
			},
		},
		{
			name: 'countryCode',
			type: 'text',
			label: 'ISO код страны',
			admin: {
				description: 'Двухбуквенный код страны. Например: US, GB, DE',
			},
		},
		{
			name: 'timeZone',
			type: 'text',
			label: 'Часовой пояс',
			admin: {
				description: 'Например: America/New_York, Europe/London',
			},
		},
		{
			name: 'coordinates',
			type: 'group',
			label: 'Координаты',
			fields: [
				{
					name: 'lat',
					type: 'number',
					label: 'Широта',
					admin: {
						step: 0.000001,
					},
				},
				{
					name: 'lon',
					type: 'number',
					label: 'Долгота',
					admin: {
						step: 0.000001,
					},
				},
			],
		},
		{
			name: 'airports',
			type: 'relationship',
			relationTo: 'airports',
			label: 'Аэропорты города',
			admin: {
				description: 'Все аэропорты, расположенные в этом городе',
			},
			hasMany: true,
		},
		{
			name: 'hasFlightableAirport',
			type: 'checkbox',
			label: 'Есть аэропорт с рейсами',
			defaultValue: false,
		},
		{
			name: 'cases',
			type: 'group',
			label: 'Падежи (русский)',
			localized: true,
			fields: [
				{
					name: 'da',
					type: 'text',
					label: 'Дательный',
					admin: {
						description: 'Кому? Чему? Например: Мейкону',
					},
				},
				{
					name: 'pr',
					type: 'text',
					label: 'Предложный',
					admin: {
						description: 'О ком? О чём? Где? Например: Мейконе',
					},
				},
				{
					name: 'ro',
					type: 'text',
					label: 'Родительный',
					admin: {
						description: 'Кого? Чего? Например: Мейкона',
					},
				},
				{
					name: 'su',
					type: 'text',
					label: 'Существительный',
					admin: {
						description: 'Кто? Что? Например: Мейкон',
					},
				},
				{
					name: 'tv',
					type: 'text',
					label: 'Творительный',
					admin: {
						description: 'Кем? Чем? Например: Мейконом',
					},
				},
				{
					name: 'vi',
					type: 'text',
					label: 'Винительный',
					admin: {
						description: 'Кого? Что? Куда? Например: в Мейкон',
					},
				},
			],
		},
		
		// Статистика
		{
			name: 'statistics',
			type: 'group',
			label: 'Статистика',
			fields: [
				{
					name: 'directFlightsFromCities',
					type: 'number',
					label: 'Прямых рейсов из городов',
					admin: {
						description: 'Например: Прямые рейсы на Пхукет летают из 57 городов',
					},
				},
				{
					name: 'directFlightsToCity',
					type: 'number',
					label: 'Прямых рейсов в город',
					admin: {
						description: 'Количество прямых рейсов в этот город из разных городов',
					},
				},
				{
					name: 'citiesToCity',
					type: 'number',
					label: 'Городов с рейсами в город',
					admin: {
						description: 'Количество городов, из которых есть рейсы в этот город',
					},
				},
				{
					name: 'airportsCount',
					type: 'number',
					label: 'Количество аэропортов',
					admin: {
						description: 'Количество аэропортов в городе с рейсами',
					},
				},
				{
					name: 'airlinesCount',
					type: 'number',
					label: 'Количество авиакомпаний',
					admin: {
						description: 'Например: На Пхукет летает 46 авиакомпаний',
					},
				},
				{
					name: 'factsLastUpdated',
					type: 'date',
					label: 'Дата обновления фактов',
					admin: {
						description: 'Когда последний раз обновлялась статистика города',
					},
				},
			],
		},
		
		// Контент "Самое интересное о городе"
		{
			name: 'about',
			type: 'group',
			label: 'О городе',
			fields: [
				{
					name: 'title',
					type: 'text',
					label: 'Заголовок',
					localized: true,
					admin: {
						placeholder: 'Самое интересное о городе {cityName}',
					},
				},
				{
					name: 'description',
					type: 'richText',
					label: 'Описание',
					localized: true,
					admin: {
						description: 'Основной текст о городе',
					},
				},
			],
		},

		// Отели (ETG интеграция)
		{
			name: 'hotels',
			type: 'group',
			label: 'Отели',
			admin: {
				description: 'Данные для интеграции с ETG Hotels',
			},
			fields: [
				{
					name: 'etgRegionId',
					type: 'number',
					index: true,
					label: 'ETG Region ID',
					admin: {
						description: 'ID региона в системе ETG для поиска отелей',
					},
				},
				{
					name: 'etgHotelCount',
					type: 'number',
					label: 'Количество отелей',
					admin: {
						description: 'Число отелей в городе (обновляется при импорте)',
						readOnly: true,
					},
				},
			],
		},
		
		// Медиа
		{
			name: 'image',
			type: 'upload',
			relationTo: 'media',
			label: 'Изображение города',
		},

		// ETG integration metadata
		{
			type: 'collapsible',
			label: 'ETG',
			admin: {
				initCollapsed: true,
			},
			fields: [
				{
					name: 'etgRegionId',
					type: 'number',
					label: 'ETG Region ID',
					index: true,
					admin: {
						description: 'Идентификатор региона в ETG/Ostrovok. Заполняется скриптом сопоставления регионов (Phase 4).',
					},
				},
			],
		},
	],
}
