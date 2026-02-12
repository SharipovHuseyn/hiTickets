// frontend/src/lib/adapters/country-page-adapters.ts
// Адаптеры для преобразования данных из unified endpoint в формат компонентов
// Используется только для Hybrid Enrichment (DirectFlights, Airports)

import type {
	DirectFlightCountry,
	CountryAirportInfo,
	CountryPageRefs
} from '$lib/server/cms/country-page-types';
import type { NormalizedDirection } from '$lib/server/cms/flights-types';
import type { Airport } from '$lib/server/cms/payload-types';

/**
 * Преобразует DirectFlightCountry[] в NormalizedDirection[] для компонента DirectFlights
 * Создает упрощенные объекты рейсов, представляющие направления в страны
 * Использует _refs для enrichment (Hybrid Enrichment Strategy)
 */
export function adaptDirectFlightsToTickets(
	directFlights: DirectFlightCountry[],
	refs: CountryPageRefs,
	currency: string = 'RUB'
): NormalizedDirection[] {
	const now = new Date().toISOString();
	const today = now.split('T')[0];
	return directFlights.map((country, index) => ({
		id: `direct-flight-${index}-${country.iataCode}`,
		origin: {
			code: 'ORIGIN',
			name: 'Различные города'
		},
		destination: {
			code: country.iataCode,
			name: refs.countries[country.iataCode] || country.iataCode // 👈 Enrichment через _refs
		},
		price: country.minPrice,
		currency: currency,
		airline: undefined,
		transfers: 0,
		departDate: today,
		returnDate: null,
		badges: [],
		expiresAt: now,
		fetchedAt: now
	}));
}

/**
 * Преобразует CountryAirportInfo[] в Airport[] для компонента AirportsList
 * Использует _refs для enrichment (Hybrid Enrichment Strategy)
 */
export function adaptAirportsWithPrices(
	airports: CountryAirportInfo[],
	refs: CountryPageRefs
): Airport[] {
	return airports.map((airport) => ({
		id: airport.iataCode,
		name: refs.airports[airport.iataCode] || airport.iataCode, // 👈 Enrichment через _refs
		iataCode: airport.iataCode,
		slug: airport.iataCode.toLowerCase(),
		// Добавляем цену как custom field (вне типа Airport, но можно использовать в компоненте)
		minPrice: airport.minPrice,
		// Заполняем обязательные поля заглушками
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString()
	})) as Airport[];
}
