import { browser } from '$app/environment';
import type { YandexMapsNamespace } from '$lib/types/yandex-maps';

interface LoadYandexMapsOptions {
	apiKey: string;
	lang?: string;
	timeoutMs?: number;
}

const YANDEX_MAPS_SCRIPT_MATCH = 'script[src*="api-maps.yandex.ru/2.1/"]';

let yandexMapsPromise: Promise<YandexMapsNamespace> | null = null;

function getYandexMapsGlobal(): YandexMapsNamespace | undefined {
	return (window as Window & { ymaps?: YandexMapsNamespace }).ymaps;
}

export function loadYandexMaps({
	apiKey,
	lang = 'ru_RU',
	timeoutMs = 15000
}: LoadYandexMapsOptions): Promise<YandexMapsNamespace> {
	if (!browser) {
		return Promise.reject(new Error('Yandex Maps can only load in the browser'));
	}

	if (!apiKey) {
		return Promise.reject(new Error('Yandex Maps API key is missing'));
	}

	const alreadyLoaded = getYandexMapsGlobal();
	if (alreadyLoaded) {
		return new Promise((resolve) => {
			alreadyLoaded.ready(() => resolve(alreadyLoaded));
		});
	}

	if (yandexMapsPromise) {
		return yandexMapsPromise;
	}

	yandexMapsPromise = new Promise((resolve, reject) => {
		const scriptUrl = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(apiKey)}&lang=${encodeURIComponent(lang)}`;
		const existingScript = document.querySelector(YANDEX_MAPS_SCRIPT_MATCH) as HTMLScriptElement | null;
		const script = existingScript ?? document.createElement('script');

		const cleanup = () => {
			script.removeEventListener('load', onLoad);
			script.removeEventListener('error', onError);
			window.clearTimeout(timeoutId);
		};

		const fail = (error: Error) => {
			cleanup();
			yandexMapsPromise = null;
			reject(error);
		};

		const onLoad = () => {
			const maps = getYandexMapsGlobal();
			if (!maps) {
				fail(new Error('Yandex Maps API loaded but ymaps global is unavailable'));
				return;
			}

			maps.ready(() => {
				cleanup();
				resolve(maps);
			});
		};

		const onError = () => {
			fail(new Error('Failed to load Yandex Maps API script'));
		};

		const timeoutId = window.setTimeout(() => {
			fail(new Error('Yandex Maps API did not finish loading in time'));
		}, timeoutMs);

		script.addEventListener('load', onLoad);
		script.addEventListener('error', onError);

		if (!existingScript) {
			script.src = scriptUrl;
			script.async = true;
			script.type = 'text/javascript';
			document.head.appendChild(script);
		} else if (getYandexMapsGlobal()) {
			onLoad();
		}
	});

	return yandexMapsPromise;
}
