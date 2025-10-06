import type { GlobalConfig } from 'payload'

export const FlightNavigation: GlobalConfig = {
	slug: 'flight-navigation',
	admin: {
		description: 'Навигация по авиаперелетам - управление ссылками в футере',
		group: 'Авиабилеты',
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'showCountries',
			type: 'checkbox',
			label: 'Показать страны',
			localized: true,
			defaultValue: true,
			admin: {
				description: 'Страны управляются через глобальную настройку "Страны" (максимум 7)',
			},
		},
		{
			name: 'showCities',
			type: 'checkbox',
			label: 'Показать города',
			localized: true,
			defaultValue: true,
			admin: {
				description: 'Города управляются через глобальную настройку "Города" (максимум 7)',
			},
		},
		{
			name: 'showAirlines',
			type: 'checkbox',
			label: 'Показать авиакомпании',
			defaultValue: true,
			admin: {
				description: 'Авиакомпании управляются через глобальную настройку "Авиакомпании" (максимум 7)',
			},
		},
		{
			name: 'showAirports',
			type: 'checkbox',
			label: 'Показать аэропорты',
			defaultValue: true,
			admin: {
				description: 'Аэропорты управляются через глобальную настройку "Аэропорты" (максимум 7)',
			},
		},
		{
			name: 'showRoutes',
			type: 'checkbox',
			label: 'Показать маршруты',
			defaultValue: true,
			admin: {
				description: 'Маршруты управляются через глобальную настройку "Авиа маршруты" (максимум 7)',
			},
		},
	],
}
