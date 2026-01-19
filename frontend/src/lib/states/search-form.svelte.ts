/**
 * Централизованное реактивное хранилище для параметров поиска билетов
 * Используется во всех компонентах SearchForm
 */

export const searchFormState = $state({
	from: null as { name: string; iataCode: string } | null,
	to: null as { name: string; iataCode: string } | null,
	departureDate: '',
	returnDate: null as string | null,
	passengers: 1,
	adults: 1,
	children: 0,
	infants: 0,
	cabinClass: 'economy' as 'economy' | 'business',
	checkOnAviasales: false
});
