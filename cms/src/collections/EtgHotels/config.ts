import type { CollectionConfig } from 'payload'
import { EtgRoomGroup } from '../../blocks/EtgRoomGroup'

export const EtgHotels: CollectionConfig = {
	slug: 'etg-hotels',
	admin: {
		description: 'Отели ETG (статические данные из dump)',
		useAsTitle: 'name',
		group: 'Отели',
		defaultColumns: ['hid', 'name', 'starRating', 'isClosed'],
	},
	access: {
		read: () => true,
	},
	fields: [
		// ETG Hotel ID (primary identifier)
		{
			name: 'hid',
			type: 'number',
			required: true,
			unique: true,
			index: true,
			label: 'ETG Hotel ID',
			admin: {
				description: 'Уникальный идентификатор отеля в системе ETG',
			},
		},

		// Basic information
		{
			name: 'name',
			type: 'text',
			required: true,
			localized: true,
			label: 'Название отеля',
		},
		{
			name: 'address',
			type: 'text',
			localized: true,
			label: 'Адрес',
			admin: {
				description: 'Полный адрес отеля',
			},
		},

		// Geolocation
		{
			name: 'latitude',
			type: 'number',
			label: 'Широта',
			admin: {
				step: 0.000001,
			},
		},
		{
			name: 'longitude',
			type: 'number',
			label: 'Долгота',
			admin: {
				step: 0.000001,
			},
		},

		// Hotel classification
		{
			name: 'kind',
			type: 'text',
			label: 'Тип объекта',
			admin: {
				description: 'Тип размещения: hotel, hostel, apartment и др.',
			},
		},
		{
			name: 'starRating',
			type: 'number',
			index: true,
			label: 'Звездность',
			admin: {
				description: 'Рейтинг отеля (0-5 звезд)',
			},
		},

		// Check-in/out times
		{
			name: 'checkInTime',
			type: 'text',
			label: 'Время заезда',
			admin: {
				description: 'Формат HH:MM, например 14:00',
			},
		},
		{
			name: 'checkOutTime',
			type: 'text',
			label: 'Время выезда',
			admin: {
				description: 'Формат HH:MM, например 12:00',
			},
		},

		// JSON fields for complex ETG data
		// Note: Internal ETG content (photos, descriptions) cannot be used for internal search/SEO indexing
		{
			name: 'amenityGroups',
			type: 'json',
			label: 'Удобства',
			admin: {
				description: 'Удобства отеля по категориям (из ETG amenity_groups)',
			},
		},
		{
			name: 'imagesExt',
			type: 'json',
			label: 'Фотографии',
			admin: {
				description: 'URL фотографий с размерами (из ETG images_ext). Только для отображения, не для индексации.',
			},
		},
		{
			name: 'metapolicyStruct',
			type: 'json',
			label: 'Политики отмены',
			admin: {
				description: 'Структура политик отмены и бронирования (из ETG metapolicy_struct). Обязательно к отображению.',
			},
		},
		{
			name: 'descriptionStruct',
			type: 'json',
			label: 'Описание отеля',
			admin: {
				description: 'Структурированное описание отеля (из ETG description_struct). Только для отображения, не для индексации.',
			},
		},

		// ETG region mapping
		{
			name: 'etgRegionId',
			type: 'number',
			index: true,
			label: 'ETG Region ID',
			admin: {
				description: 'ID региона ETG для связи с Cities/Countries',
			},
		},

		// Room groups (block type for complex room data)
		{
			name: 'roomGroups',
			type: 'blocks',
			label: 'Типы номеров',
			blocks: [EtgRoomGroup],
			admin: {
				description: 'Типы номеров отеля (из ETG room_groups)',
			},
		},

		// Status fields
		{
			name: 'isClosed',
			type: 'checkbox',
			index: true,
			label: 'Закрыт',
			defaultValue: false,
			admin: {
				description: 'Отель закрыт или удален из системы ETG',
			},
		},
		{
			name: 'lastUpdated',
			type: 'date',
			label: 'Последнее обновление',
			admin: {
				description: 'Дата последнего обновления данных из ETG',
				date: {
					pickerAppearance: 'dayAndTime',
				},
			},
		},
	],
}
