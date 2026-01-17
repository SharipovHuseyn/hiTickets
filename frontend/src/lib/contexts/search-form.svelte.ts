// frontend/src/lib/contexts/search-form.svelte.ts
import { getContext, setContext } from 'svelte';

/**
 * Данные о месте для SearchForm (город, аэропорт, страна)
 */
export interface LocationData {
	/** Название места (город, аэропорт, страна) */
	name: string;
	/** IATA код (3 буквы) */
	iataCode: string;
}

/**
 * Контекст для SearchForm с начальными значениями полей
 */
export interface SearchFormContext {
	/** Откуда (источник): город пользователя по геолокации */
	from: LocationData | null;
	/** Куда (назначение): зависит от текущей страницы */
	to: LocationData | null;
}

const SEARCH_FORM_CONTEXT_KEY = Symbol('searchFormContext');

/**
 * Установить контекст SearchForm (вызывается в page)
 */
export function setSearchFormContext(context: SearchFormContext): void {
	console.log('[setSearchFormContext] Setting context:', {
		from: context.from,
		to: context.to
	});
	setContext(SEARCH_FORM_CONTEXT_KEY, context);
}

/**
 * Получить контекст SearchForm (вызывается в компоненте SearchForm)
 */
export function getSearchFormContext(): SearchFormContext | null {
	return getContext<SearchFormContext>(SEARCH_FORM_CONTEXT_KEY) || null;
}

/**
 * Получить геолокацию пользователя из root layout context
 * Эта функция используется на страницах для получения userGeo из layout
 */
export function getUserGeoContext(): { iataCode: string; city: string } | null {
	const userGeo = getContext<{ iataCode: string; city: string } | null>('userGeo') || null;
	console.log('[getUserGeoContext] Retrieved from context:', userGeo);
	return userGeo;
}
