// frontend/src/lib/adapters/country-page-adapters.ts
// Адаптеры для преобразования данных из unified endpoint в формат компонентов

import type {
	EnrichedFlight,
	DirectFlightCountry,
	CountryAirportInfo,
	AirlineInfo,
	CountryPageRefs
} from '$lib/server/cms/country-page-types';
import type { NormalizedDirection } from '$lib/server/cms/flights-types';
import type { Airport } from '$lib/server/cms/payload-types';

/**
 * Преобразует EnrichedFlight[] в NormalizedDirection[] для компонента FlightsTickets
 */
export function adaptFlightsToDirections(
	flights: EnrichedFlight[],
	refs: CountryPageRefs
): NormalizedDirection[] {
	const now = new Date().toISOString();
	return flights.map((flight, index) => ({
		id: `flight-${index}-${flight.origin}-${flight.destination}-${flight.departDate}`,
		origin: {
			code: flight.origin,
			name: refs.airports?.[flight.origin_airport || flight.origin] || refs.airports?.[flight.origin] || flight.origin
		},
		destination: {
			code: flight.destination,
			name: refs.airports?.[flight.destination_airport || flight.destination] || refs.airports?.[flight.destination] || flight.destination
		},
		price: flight.price,
		currency: flight.currency,
		airline: flight.airline
			? {
					code: flight.airline,
					name: refs.airlines?.[flight.airline] || flight.airline
				}
			: undefined,
		transfers: flight.transfers,
		departDate: flight.departDate,
		returnDate: flight.returnDate || null,
		arrivalDate: flight.returnDate,
		duration: flight.duration,
		bookingUrl: flight.link,
		badges: [],
		expiresAt: now,
		fetchedAt: now
	}));
}

/**
 * Преобразует DirectFlightCountry[] в NormalizedDirection[] для компонента DirectFlights
 * Создает упрощенные объекты рейсов, представляющие направления в страны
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
			name: refs.countries?.[country.iataCode] || country.iataCode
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
 */
export function adaptAirportsWithPrices(
	airports: CountryAirportInfo[],
	refs: CountryPageRefs
): Airport[] {
	return airports.map((airport) => ({
		id: airport.iataCode,
		name: refs.airports?.[airport.iataCode] || airport.iataCode,
		iataCode: airport.iataCode,
		slug: airport.iataCode.toLowerCase(),
		// Добавляем цену как custom field (вне типа Airport, но можно использовать в компоненте)
		minPrice: airport.minPrice,
		// Заполняем обязательные поля заглушками
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString()
	})) as Airport[];
}

/**
 * Вычисляет агрегированные данные по дням недели из массива рейсов
 * (для компонента FlightsSchedule)
 */
export function aggregateFlightsByWeekday(flights: EnrichedFlight[], refs: CountryPageRefs) {
	const weekdays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
	const aggregated = new Map<
		string,
		{
			route: string;
			airline: string;
			airlineName: string;
			days: Set<number>;
			minPrice: number;
			currency: string;
			departureTime?: string;
			arrivalTime?: string;
		}
	>();

	flights.forEach((flight) => {
		const date = new Date(flight.departDate);
		const dayOfWeek = date.getDay();
		const route = `${flight.origin} → ${flight.destination}`;
		const key = `${route}-${flight.airline || 'unknown'}`;

		if (!aggregated.has(key)) {
			aggregated.set(key, {
				route,
				airline: flight.airline || '',
				airlineName: refs.airlines?.[flight.airline || ''] || flight.airline || '',
				days: new Set([dayOfWeek]),
				minPrice: flight.price,
				currency: flight.currency,
				departureTime: flight.departTime,
				arrivalTime: flight.arrivalTime
			});
		} else {
			const existing = aggregated.get(key)!;
			existing.days.add(dayOfWeek);
			existing.minPrice = Math.min(existing.minPrice, flight.price);
		}
	});

	return Array.from(aggregated.values()).map((item) => ({
		...item,
		days: Array.from(item.days)
			.sort()
			.map((d) => weekdays[d])
	}));
}

/**
 * Вычисляет факты о рейсах для компонента Facts
 */
export function calculateFlightsFacts(
	flights: EnrichedFlight[],
	airlines: AirlineInfo[],
	airports: CountryAirportInfo[]
) {
	// Подсчет прямых рейсов
	const directFlightsCount = flights.filter((f) => f.transfers === 0).length;

	// Подсчет уникальных направлений
	const uniqueDestinations = new Set(
		flights.map((f) => f.destination_airport || f.destination)
	);

	return {
		directFlightsCount,
		airlinesCount: airlines.length,
		destinationsCount: uniqueDestinations.size,
		airportsCount: airports.length
	};
}
