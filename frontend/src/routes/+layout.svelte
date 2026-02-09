<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import Footer from '$lib/components/Footer/Footer.svelte';
	import Header from '$lib/components/Header.svelte';
	import HeroSection from '$lib/components/HeroSection.svelte';
	import { JsonLd } from '$lib/components/seo';
	import { buildOrganizationSchema } from '$lib/utils/schema-builders';
	import { activeCurrency, activeLocale } from '$lib/share.svelte';
	import {
		currencyData,
		initialCurrency,
		initialLocale,
		languageData,
		localStorageKeys
	} from '$lib/utils';
	import { ModeWatcher } from 'mode-watcher';
	import { onMount } from 'svelte';
	import type { LayoutData } from './$types';
	import '../app.css';

	let { children, data }: { children: any; data: LayoutData } = $props();

	// Organization Schema для footer
	const organizationSchema = $derived(
		buildOrganizationSchema(data.siteGlobals, data.userPrefs?.locale || 'ru')
	);

	// on first load check if there any local vars set up
	// if now ls values set new ones
	onMount(() => {
		const setCookie = (name: string, value: string) => {
			const secure = location.protocol === 'https:' ? '; Secure' : '';
			document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
		};

		const lsActiveCurrencyCode = localStorage.getItem(localStorageKeys.currency);
		console.log('lsActiveCurrencyCode', lsActiveCurrencyCode);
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
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />

	<!-- Preload critical fonts -->
	<link
		rel="preload"
		href="/node_modules/@fontsource/roboto/files/roboto-cyrillic-400-normal.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
	<link
		rel="preload"
		href="/node_modules/@fontsource/roboto/files/roboto-cyrillic-500-normal.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
	<link
		rel="preload"
		href="/node_modules/@fontsource/roboto/files/roboto-cyrillic-600-normal.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>

<ModeWatcher />

<div class="relative desktop:h-[660px]">
	<!-- bg picture -->
	<div class="overflow-hidden rounded-b-default">
		<picture class="absolute inset-0 z-0 h-full w-full">
			<img
				srcset=""
				src="header-placeholder.webp"
				alt=""
				aria-hidden="true"
				fetchpriority="high"
				decoding="async"
				class="inset-0 h-full w-full object-cover"
			/>
		</picture>
	</div>
	<!-- darkness overlay -->
	<div class="pointer-events-none absolute inset-0 z-10 bg-black/80"></div>

	<!-- content -->
	<div class="relative z-20">
		<Header></Header>
		<HeroSection></HeroSection>
	</div>
</div>
{@render children?.()}
<Footer data={data.siteGlobals?.footer}></Footer>

<!-- Organization schema in body (Google recommendation) -->
<JsonLd schema={organizationSchema} placement="body" />
