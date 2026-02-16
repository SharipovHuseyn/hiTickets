import type { AggregatedFlight } from './city-page-types';
import type { EnrichedFlightTicket } from './flights-types';

const WEEKDAY_ORDER = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'] as const;

function formatTime(dateLike?: string): string | undefined {
	if (!dateLike) {
		return undefined;
	}

	const date = new Date(dateLike);
	if (Number.isNaN(date.getTime())) {
		return undefined;
	}

	return date.toLocaleTimeString('ru-RU', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	});
}

function toWeekdayRu(dateLike?: string): (typeof WEEKDAY_ORDER)[number] | null {
	if (!dateLike) {
		return null;
	}

	const date = new Date(dateLike);
	if (Number.isNaN(date.getTime())) {
		return null;
	}

	const jsDay = date.getDay();
	const map: Record<number, (typeof WEEKDAY_ORDER)[number]> = {
		0: 'вс',
		1: 'пн',
		2: 'вт',
		3: 'ср',
		4: 'чт',
		5: 'пт',
		6: 'сб',
	};

	return map[jsDay] ?? null;
}

export function aggregateFlightsByWeekdays(
	flights: EnrichedFlightTicket[] | null | undefined,
): AggregatedFlight[] {
	if (!flights || flights.length === 0) {
		return [];
	}

	const grouped = new Map<
		string,
		{
			flight: AggregatedFlight;
			weekDays: Set<(typeof WEEKDAY_ORDER)[number]>;
		}
	>();

	for (const item of flights) {
		const originCode = item.origin?.iataCode || '';
		const destinationCode = item.destination?.iataCode || '';
		const airlineCode = item.airline?.iataCode || '';
		const departTime = formatTime(item.departDate);
		const arriveTime = formatTime(item.arrivalDate);
		const weekday = toWeekdayRu(item.departDate);

		if (!originCode || !destinationCode || !departTime) {
			continue;
		}

		const key = [originCode, destinationCode, departTime, airlineCode].join('|');

		if (!grouped.has(key)) {
			grouped.set(key, {
				flight: {
					origin: {
						iataCode: originCode,
						name: item.origin?.name || originCode,
					},
					originAirport: item.originAirport
						? {
								iataCode: item.originAirport.iataCode,
								name: item.originAirport.name || item.originAirport.iataCode,
							}
						: undefined,
					destination: {
						iataCode: destinationCode,
						name: item.destination?.name || destinationCode,
					},
					destinationAirport: item.destinationAirport
						? {
								iataCode: item.destinationAirport.iataCode,
								name: item.destinationAirport.name || item.destinationAirport.iataCode,
							}
						: undefined,
					airline: item.airline
						? {
								iataCode: item.airline.iataCode,
								name: item.airline.name || item.airline.iataCode,
							}
						: undefined,
					departTime,
					arrivalTime: arriveTime,
					price: item.price,
					currency: item.currency,
					days: [],
					link: item.bookingUrl || '#',
				},
				weekDays: new Set(),
			});
		}

		const groupedItem = grouped.get(key);
		if (!groupedItem) {
			continue;
		}

		if (weekday) {
			groupedItem.weekDays.add(weekday);
		}

		if (item.price < groupedItem.flight.price) {
			groupedItem.flight.price = item.price;
			groupedItem.flight.currency = item.currency;
			groupedItem.flight.link = item.bookingUrl || groupedItem.flight.link;
			groupedItem.flight.arrivalTime = arriveTime || groupedItem.flight.arrivalTime;
		}
	}

	const result = Array.from(grouped.values()).map(({ flight, weekDays }) => ({
		...flight,
		days: WEEKDAY_ORDER.filter((day) => weekDays.has(day)),
	}));

	return result.sort((left, right) => left.price - right.price);
}
