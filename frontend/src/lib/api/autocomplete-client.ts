// frontend/src/lib/api/autocomplete-client.ts
// Travelpayouts Autocomplete API client

import { createCache } from '$lib/utils/cache.svelte';

export interface AutocompleteResult {
	iataCode: string;
	name: string;
	type: 'city' | 'airport' | 'country';
	country_name: string;
	country_code: string;
	coordinates: {
		lat: number;
		lon: number;
	};
	main_airport_name?: string | null;
	state_code?: string | null;
	cases?: Record<string, string>;
	index_strings?: string[];
	weight?: number;
	airports?: Array<{
		iataCode: string; // IATA код аэропорта
		name: string; // Название аэропорта
	}>;
}

interface RawAutocompleteResult {
	code: string;
	name: string;
	type: 'city' | 'airport' | 'country';
	country_name: string;
	country_code: string;
	coordinates: {
		lat: number;
		lon: number;
	};
	main_airport_name?: string | null;
	state_code?: string | null;
	cases?: Record<string, string>;
	index_strings?: string[];
	weight?: number;
}

export interface AutocompleteParams {
	term: string;
	locale?: string;
	types?: ('city' | 'airport' | 'country')[];
}

const API_BASE_URL = 'https://autocomplete.travelpayouts.com/places2';

// Кеш с TTL 5 минут, максимум 100 записей
const autocompleteCache = createCache<AutocompleteResult[]>({
	ttl: 5 * 60 * 1000,
	maxSize: 100
});

// Debounce для уменьшения частоты запросов
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
const DEBOUNCE_DELAY = 300; // ms

/**
 * Внутренняя функция запроса к Travelpayouts Autocomplete API
 * @param params - параметры запроса
 * @returns массив результатов автокомплита
 */
async function fetchAutocompleteInternal(
	params: AutocompleteParams
): Promise<AutocompleteResult[]> {
	const { term, locale = 'ru', types = ['city', 'airport'] } = params;

	try {
		// Формируем URL с параметрами
		const url = new URL(API_BASE_URL);
		url.searchParams.set('term', term);
		url.searchParams.set('locale', locale);

		// Добавляем types[] как отдельные параметры
		types.forEach((type) => {
			url.searchParams.append('types[]', type);
		});

		const response = await fetch(url.toString(), {
			method: 'GET',
			headers: {
				'Content-Type': 'application/json'
			}
		});

		if (!response.ok) {
			throw new Error(`Autocomplete API error: ${response.statusText}`);
		}

		const data: RawAutocompleteResult[] = await response.json();
		return (data || []).map((item) => ({
			iataCode: item.code,
			name: item.name,
			type: item.type,
			country_name: item.country_name,
			country_code: item.country_code,
			coordinates: item.coordinates,
			main_airport_name: item.main_airport_name,
			state_code: item.state_code,
			cases: item.cases,
			index_strings: item.index_strings,
			weight: item.weight
		}));
	} catch (error) {
		console.error('[AUTOCOMPLETE] Fetch error:', error);
		throw error;
	}
}

/**
 * Запрос к Travelpayouts Autocomplete API с кешем и debounce
 * @param params - параметры запроса
 * @returns массив результатов автокомплита
 */
export async function fetchAutocomplete(params: AutocompleteParams): Promise<AutocompleteResult[]> {
	const { term, locale = 'ru', types = ['city', 'airport'] } = params;

	// Минимальная длина запроса
	if (term.length < 2) {
		return [];
	}

	// Генерируем ключ кеша
	const cacheKey = `${term}:${locale}:${types.join(',')}`;

	// Получаем из кеша с автоматической загрузкой
	return (await autocompleteCache.get(cacheKey, () => fetchAutocompleteInternal(params))) || [];
}

/**
 * Запрос с debounce для уменьшения нагрузки при быстром наборе
 * @param params - параметры запроса
 * @returns Promise с результатами автокомплита
 */
export function fetchAutocompleteDebounced(
	params: AutocompleteParams
): Promise<AutocompleteResult[]> {
	return new Promise((resolve) => {
		// Отменяем предыдущий таймер
		if (debounceTimer) {
			clearTimeout(debounceTimer);
		}

		// Создаём новый таймер
		debounceTimer = setTimeout(async () => {
			const results = await fetchAutocomplete(params);
			resolve(results);
		}, DEBOUNCE_DELAY);
	});
}

/**
 * Группирует результаты по типам
 */
export function groupByType(results: AutocompleteResult[]): Record<string, AutocompleteResult[]> {
	return results.reduce(
		(acc, result) => {
			if (!acc[result.type]) {
				acc[result.type] = [];
			}
			acc[result.type].push(result);
			return acc;
		},
		{} as Record<string, AutocompleteResult[]>
	);
}

/**
 * Получить readable название типа
 */
export function getTypeLabel(type: string): string {
	const labels: Record<string, string> = {
		country: 'Страны',
		city: 'Города',
		airport: 'Аэропорты'
	};
	return labels[type] || type;
}

/**
 * Получает список аэропортов города через SvelteKit API
 * @param cityCode - IATA код города (например: MOW, NYC)
 * @returns массив аэропортов города
 */
export async function fetchCityAirports(
	cityCode: string
): Promise<Array<{ iataCode: string; name: string }>> {
	try {
		// Используем SvelteKit API вместо прямого доступа к CMS
		const url = `/api/cities/${cityCode.toUpperCase()}/airports`;

		const response = await fetch(url);

		if (!response.ok) {
			console.error(`[AUTOCOMPLETE] City airports fetch failed: ${response.status}`);
			return [];
		}

		const result: { success: boolean; data?: Array<{ iataCode: string; name: string }> } =
			await response.json();

		return result.success && result.data ? result.data : [];
	} catch (error) {
		console.error(`[AUTOCOMPLETE] Error fetching airports for ${cityCode}:`, error);
		return [];
	}
}

/**
 * Группирует результаты: города с их аэропортами
 * @param results - результаты автокомплита
 * @returns города с массивом аэропортов
 */
export async function groupCitiesWithAirports(
	results: AutocompleteResult[]
): Promise<AutocompleteResult[]> {
	// Фильтруем только города
	const cities = results.filter((r) => r.type === 'city');

	// Для каждого города загружаем список аэропортов
	const enrichedCities = await Promise.all(
		cities.map(async (city) => {
			const airports = await fetchCityAirports(city.iataCode);
			return {
				...city,
				airports
			};
		})
	);

	return enrichedCities;
}
