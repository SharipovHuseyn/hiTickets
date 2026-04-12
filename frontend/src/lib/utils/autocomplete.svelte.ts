// frontend/src/lib/utils/autocomplete.svelte.ts
// Svelte 5 runes wrapper для автокомплита с кешированием и debounce

import { browser } from '$app/environment';
import {
	fetchAutocomplete,
	groupCitiesWithAirports,
	type AutocompleteParams,
	type AutocompleteResult
} from '$lib/api/autocomplete-client';
import { createCache } from './cache.svelte';

interface AutocompleteOptions {
	locale?: string;
	types?: ('city' | 'airport' | 'country')[];
	debounceMs?: number;
	cacheTTL?: number;
	minLength?: number;
	groupByCity?: boolean; // Группировать города с аэропортами
}

interface AutocompleteState {
	results: AutocompleteResult[];
	loading: boolean;
	error: string | null;
	searched: boolean;
	search: (term: string) => Promise<void>;
	clear: () => void;
	selectedIndex: number;
	setSelectedIndex: (index: number) => void;
}

/**
 * Создает реактивный autocomplete с кешированием и debounce
 */
export function createAutocomplete(options: AutocompleteOptions = {}): AutocompleteState {
	const {
		locale = 'ru',
		types = ['city', 'airport'],
		debounceMs = 300,
		cacheTTL = 5 * 60 * 1000, // 5 минут
		minLength = 2,
		groupByCity = false // По умолчанию не группируем
	} = options;

	// Состояние
	let results = $state<AutocompleteResult[]>([]);
	let loading = $state(false);
	let error = $state<string | null>(null);
	let searched = $state(false);
	let selectedIndex = $state(-1);

	// Кеш результатов
	const cache = createCache<AutocompleteResult[]>({
		ttl: cacheTTL,
		maxSize: 100
	});

	// Debounce таймер и AbortController
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;
	let abortController: AbortController | null = null;

	/**
	 * Генерирует ключ кеша
	 */
	function getCacheKey(term: string): string {
		return `autocomplete:${locale}:${types.join(',')}:${term.toLowerCase()}`;
	}

	/**
	 * Поиск с debounce и кешированием
	 */
	async function search(term: string): Promise<void> {
		// Очищаем предыдущий таймер
		if (debounceTimer) {
			clearTimeout(debounceTimer);
		}

		// Отменяем предыдущий запрос
		if (abortController) {
			abortController.abort();
		}

		// Сбрасываем selected index
		selectedIndex = -1;

		// Проверка минимальной длины
		if (!term || term.length < minLength) {
			results = [];
			loading = false;
			error = null;
			searched = false;
			return;
		}

		// Проверяем кеш
		const cacheKey = getCacheKey(term);
		const cached = cache.getSync(cacheKey);
		if (cached) {
			console.log(`[autocomplete] cache hit for "${term}"`);
			results = cached;
			loading = false;
			error = null;
			searched = true;
			return;
		}

		// Устанавливаем loading
		loading = true;
		error = null;
		console.log(`[autocomplete] searching "${term}" (debounce ${debounceMs}ms)`);

		// Debounce
		debounceTimer = setTimeout(async () => {
			if (!browser) return;

			try {
				abortController = new AbortController();

				const params: AutocompleteParams = {
					term,
					locale,
					types
				};

				console.log(`[autocomplete] fetching from Travelpayouts for "${term}"`, params);
				let data = await fetchAutocomplete(params);
				console.log(`[autocomplete] got ${data.length} results for "${term}"`);

				// Группируем города с аэропортами если включено
				if (groupByCity && data.length > 0) {
					data = await groupCitiesWithAirports(data);
				}

				// Сохраняем в кеш
				cache.set(cacheKey, data);

				results = data;
				error = null;
				searched = true;
			} catch (err) {
				if (err instanceof Error && err.name === 'AbortError') {
					// Запрос отменен, игнорируем
					console.log(`[autocomplete] request aborted for "${term}"`);
					return;
				}
				console.error('[autocomplete] Search error:', err);
				error = err instanceof Error ? err.message : 'Ошибка поиска';
				results = [];
				searched = true;
			} finally {
				loading = false;
				abortController = null;
			}
		}, debounceMs);
	}

	/**
	 * Очистить результаты
	 */
	function clear(): void {
		results = [];
		loading = false;
		error = null;
		searched = false;
		selectedIndex = -1;

		if (debounceTimer) {
			clearTimeout(debounceTimer);
			debounceTimer = null;
		}

		if (abortController) {
			abortController.abort();
			abortController = null;
		}
	}

	/**
	 * Установить выбранный индекс
	 */
	function setSelectedIndex(index: number): void {
		selectedIndex = index;
	}

	return {
		get results() {
			return results;
		},
		get loading() {
			return loading;
		},
		get error() {
			return error;
		},
		get searched() {
			return searched;
		},
		get selectedIndex() {
			return selectedIndex;
		},
		search,
		clear,
		setSelectedIndex
	};
}
