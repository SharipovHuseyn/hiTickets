import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload'

type RelationValue = string | number | { id?: string | number | null } | null | undefined

const extractRelationId = (value: RelationValue): string | number | null => {
	if (value === null || value === undefined) {
		return null
	}

	if (typeof value === 'string' || typeof value === 'number') {
		return value
	}

	if (typeof value === 'object' && value.id !== null && value.id !== undefined) {
		return value.id
	}

	return null
}

const ensureSlugFromCities: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
	const nextData = data ?? {}

	const originId = extractRelationId(nextData.origin as RelationValue) ?? extractRelationId(originalDoc?.origin as RelationValue)
	const destinationId = extractRelationId(nextData.destination as RelationValue) ?? extractRelationId(originalDoc?.destination as RelationValue)

	if (!originId || !destinationId) {
		return nextData
	}

	if (String(originId) === String(destinationId)) {
		throw new Error('Город отправления и город назначения не могут быть одинаковыми.')
	}

	const [originCity, destinationCity] = await Promise.all([
		req.payload.findByID({
			collection: 'cities',
			id: originId,
			depth: 0,
		}),
		req.payload.findByID({
			collection: 'cities',
			id: destinationId,
			depth: 0,
		}),
	])

	const originIata = originCity?.iataCode?.toLowerCase?.().trim()
	const destinationIata = destinationCity?.iataCode?.toLowerCase?.().trim()

	if (!originIata || !destinationIata) {
		throw new Error('Невозможно сформировать slug: у одного из городов отсутствует iataCode.')
	}

	if (originIata === destinationIata) {
		throw new Error('Маршрут с одинаковыми кодами отправления и назначения запрещён.')
	}

	nextData.slug = `${originIata}-${destinationIata}`
	return nextData
}

export const FlightsRoutePages: CollectionConfig = {
	slug: 'flights-route-pages',
	admin: {
		description: 'Страницы маршрутов авиабилетов',
		useAsTitle: 'slug',
		group: 'Авиабилеты',
	},
	access: {
		read: () => true,
	},
	hooks: {
		beforeValidate: [ensureSlugFromCities],
	},
	fields: [
		{
			name: 'origin',
			type: 'relationship',
			relationTo: 'cities',
			required: true,
			label: 'Город отправления',
		},
		{
			name: 'destination',
			type: 'relationship',
			relationTo: 'cities',
			required: true,
			label: 'Город назначения',
		},
		{
			name: 'slug',
			type: 'text',
			required: true,
			unique: true,
			index: true,
			label: 'Slug',
			admin: {
				readOnly: true,
				description: 'Формируется автоматически: <origin.iataCode>-<destination.iataCode>',
			},
		},
		{
			type: 'group',
			name: 'facts',
			label: 'Факты о маршруте',
			fields: [
				{
					name: 'averageFlightTime',
					type: 'text',
					label: 'Среднее время перелёта',
				},
				{
					name: 'distance',
					type: 'text',
					label: 'Расстояние',
				},
				{
					name: 'currentTimeDifference',
					type: 'text',
					label: 'Текущая разница во времени',
				},
				{
					name: 'flightsPerWeek',
					type: 'number',
					label: 'Рейсов в неделю',
				},
				{
					name: 'lowestPrice',
					type: 'number',
					label: 'Самая низкая цена',
				},
				{
					name: 'averageTicketPrice',
					type: 'number',
					label: 'Средняя цена авиабилетов',
				},
				{
					name: 'earliestDeparture',
					type: 'text',
					label: 'Самый ранний вылет (часы-минуты)',
					validate: (value: string | null | undefined) => {
						if (!value) {
							return true
						}

						return /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(value)) || 'Используйте формат HH:mm, например 05:45.'
					},
				},
				{
					name: 'latestDeparture',
					type: 'text',
					label: 'Самый поздний вылет (часы-минуты)',
					validate: (value: string | null | undefined) => {
						if (!value) {
							return true
						}

						return /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(value)) || 'Используйте формат HH:mm, например 23:10.'
					},
				},
			],
		},
	],
}
