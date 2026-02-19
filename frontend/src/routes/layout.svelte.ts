import { activeCurrency, activeLocale } from '$lib/share.svelte';
import { heroSectionState } from '$lib/states/hero-section.svelte';
import {
	currencyData,
	initialCurrency,
	initialLocale,
	languageData,
	localStorageKeys
} from '$lib/utils';
import type { LayoutData } from './$types';

/**
 * OnMount в корневом layout - выполняется на клиенте при первой загрузке
 */
export function initializeLayout(data: LayoutData) {
	const setCookie = (name: string, value: string) => {
		const secure = location.protocol === 'https:' ? '; Secure' : '';
		document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
	};

	const lsActiveCurrencyCode = localStorage.getItem(localStorageKeys.currency);
	if (lsActiveCurrencyCode) {
		activeCurrency.value = currencyData.find((i) => lsActiveCurrencyCode === i.code);
	} else {
		activeCurrency.value = initialCurrency;
		localStorage.setItem(localStorageKeys.currency, activeCurrency.value.code);
	}

	const lsActiveLocaleCode = localStorage.getItem(localStorageKeys.locale);
	if (lsActiveLocaleCode) {
		activeLocale.value = languageData.find((i) => i.code === lsActiveLocaleCode) || initialLocale;
	} else {
		activeLocale.value = initialLocale;
		localStorage.setItem(localStorageKeys.locale, activeLocale.value.code);
	}

	setCookie('currency', activeCurrency.value?.code || initialCurrency.code);
	setCookie('locale', activeLocale.value?.code || initialLocale.code);
}
