/**
 * Централизованное реактивное хранилище для параметров поиска билетов
 * Используется во всех компонентах SearchForm
 */

export interface LocationData {
	name: string;
	iataCode: string;
}

export type CabinClassType = 'economy' | 'business';

/**
 * Реактивное состояние формы поиска
 */
class SearchFormState {
	// Откуда (город отправления)
	from = $state<LocationData | null>(null);

	// Куда (город назначения)
	to = $state<LocationData | null>(null);

	// Дата вылета
	departureDate = $state<string>('');

	// Дата возврата
	returnDate = $state<string>('');

	// Количество пассажиров
	passengers = $state<number>(1);
	adults = $state<number>(1);
	children = $state<number>(0);
	infants = $state<number>(0);

	// Класс обслуживания
	cabinClass = $state<CabinClassType>('economy');

	// Проверить на Aviasales
	checkOnAviasales = $state<boolean>(false);

	/**
	 * Установить данные "откуда"
	 */
	setFrom(location: LocationData | null) {
		this.from = location;
	}

	/**
	 * Установить данные "куда"
	 */
	setTo(location: LocationData | null) {
		this.to = location;
	}

	/**
	 * Обменять местами города
	 */
	swap() {
		const temp = this.from;
		this.from = this.to;
		this.to = temp;
	}

	/**
	 * Установить дату вылета
	 */
	setDepartureDate(date: string) {
		this.departureDate = date;
	}

	/**
	 * Установить дату возврата
	 */
	setReturnDate(date: string) {
		this.returnDate = date;
	}

	/**
	 * Сбросить дату возврата
	 */
	clearReturnDate() {
		this.returnDate = '';
	}

	/**
	 * Установить количество взрослых
	 */
	setAdults(count: number) {
		this.adults = Math.max(1, count);
		this.updatePassengers();
	}

	/**
	 * Установить количество детей
	 */
	setChildren(count: number) {
		this.children = Math.max(0, count);
		this.updatePassengers();
	}

	/**
	 * Установить количество младенцев
	 */
	setInfants(count: number) {
		this.infants = Math.max(0, count);
		this.updatePassengers();
	}

	/**
	 * Установить класс обслуживания
	 */
	setCabinClass(cabinClass: CabinClassType) {
		this.cabinClass = cabinClass;
	}

	/**
	 * Переключить проверку на Aviasales
	 */
	toggleAviasales() {
		this.checkOnAviasales = !this.checkOnAviasales;
	}

	/**
	 * Обновить общее количество пассажиров
	 */
	private updatePassengers() {
		this.passengers = this.adults + this.children + this.infants;
	}

	/**
	 * Инициализировать состояние из данных страницы
	 */
	initialize(data?: { from?: LocationData | null; to?: LocationData | null }) {
		if (data?.from) {
			this.from = data.from;
		}
		if (data?.to) {
			this.to = data.to;
		}
	}

	/**
	 * Сбросить форму к начальным значениям
	 */
	reset() {
		this.from = null;
		this.to = null;
		this.departureDate = '';
		this.returnDate = '';
		this.adults = 1;
		this.children = 0;
		this.infants = 0;
		this.passengers = 1;
		this.cabinClass = 'economy';
		this.checkOnAviasales = false;
	}
}

/**
 * Экспортируемый singleton instance
 */
export const searchForm = new SearchFormState();
