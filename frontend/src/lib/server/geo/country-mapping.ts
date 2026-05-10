// frontend/src/lib/server/geo/country-mapping.ts

/**
 * Маппинг ISO кода страны → IATA код главного города
 * Используется как fallback когда Travelpayouts API недоступен
 */
export const COUNTRY_TO_CITY: Record<string, string> = {
	// СНГ
	RU: 'MOW', // Москва
	KZ: 'ALA', // Алматы
	BY: 'MSQ', // Минск
	UA: 'IEV', // Киев
	UZ: 'TAS', // Ташкент
	AM: 'EVN', // Ереван
	AZ: 'BAK', // Баку
	GE: 'TBS', // Тбилиси
	MD: 'KIV', // Кишинёв
	KG: 'FRU', // Бишкек
	TJ: 'DYU', // Душанбе
	TM: 'ASB', // Ашхабад

	// Европа
	GB: 'LON', // Лондон
	DE: 'BER', // Берлин
	FR: 'PAR', // Париж
	IT: 'ROM', // Рим
	ES: 'MAD', // Мадрид
	NL: 'AMS', // Амстердам
	PL: 'WAW', // Варшава
	CZ: 'PRG', // Прага
	AT: 'VIE', // Вена
	CH: 'ZRH', // Цюрих
	SE: 'STO', // Стокгольм
	NO: 'OSL', // Осло
	FI: 'HEL', // Хельсинки
	DK: 'CPH', // Копенгаген
	GR: 'ATH', // Афины
	PT: 'LIS', // Лиссабон
	IE: 'DUB', // Дублин
	BE: 'BRU', // Брюссель

	// Азия
	TR: 'IST', // Стамбул
	AE: 'DXB', // Дубай
	TH: 'BKK', // Бангкок
	CN: 'PEK', // Пекин
	JP: 'TYO', // Токио
	KR: 'SEL', // Сеул
	IN: 'DEL', // Дели
	SG: 'SIN', // Сингапур
	MY: 'KUL', // Куала-Лумпур
	ID: 'JKT', // Джакарта
	VN: 'HAN', // Ханой
	IL: 'TLV', // Тель-Авив
	SA: 'RUH', // Эр-Рияд
	QA: 'DOH', // Доха

	// Америка
	US: 'NYC', // Нью-Йорк
	CA: 'YTO', // Торонто
	MX: 'MEX', // Мехико
	BR: 'SAO', // Сан-Паулу
	AR: 'BUE', // Буэнос-Айрес
	CL: 'SCL', // Сантьяго

	// Океания
	AU: 'SYD', // Сидней
	NZ: 'AKL', // Окленд

	// Африка
	EG: 'CAI', // Каир
	ZA: 'JNB' // Йоханнесбург
};

/**
 * Дефолтный город когда геолокация полностью не определена
 */
export const DEFAULT_CITY = 'MOW'; // Стамбул

/**
 * Получить IATA код города по ISO коду страны
 */
export function getCityFromCountry(countryCode: string): string {
	const upperCode = countryCode.toUpperCase();
	return COUNTRY_TO_CITY[upperCode] || DEFAULT_CITY;
}
