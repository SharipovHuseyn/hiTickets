<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import Footer from '$lib/components/Footer/Footer.svelte';
	import Header from '$lib/components/Header.svelte';
	import HeroSection from '$lib/components/HeroSection.svelte';
	import { activeCurrency } from '$lib/share.svelte';
	import { currencyData, initialCurrency, localStorageKeys } from '$lib/utils';
	import { ModeWatcher } from 'mode-watcher';
	import { onMount, setContext } from 'svelte';
	import type { LayoutData } from './$types';
	import '../app.css';

	let { children, data }: { children: any; data: LayoutData } = $props();
	
	// Устанавливаем контекст геолокации для всего приложения
	// Этот контекст доступен всем дочерним компонентам
	setContext('userGeo', data.userGeo);
	
	// on first load check if there any local vars set up
	// if now ls values set new ones
	onMount(() => {
		const lsActiveCurrencyCode = localStorage.getItem(localStorageKeys.currency);
		console.log('lsActiveCurrencyCode', lsActiveCurrencyCode);
		if (lsActiveCurrencyCode) {
			const foundCurr = currencyData.find((obj, i) => obj.code === lsActiveCurrencyCode);
			activeCurrency.value = currencyData.find((i) => lsActiveCurrencyCode === i.code);
		} else {
			activeCurrency.value = initialCurrency;
			localStorage.setItem(localStorageKeys.currency, activeCurrency.value.code);
		}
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

<div class="desktop:h-[660px] rounded-b-default relative h-[752px] overflow-hidden">
	<!-- bg picture -->
	<picture class="absolute inset-0 z-0 h-full w-full">
		<img
			srcset=""
			src="header-placeholder.webp"
			alt=""
			aria-hidden="true"
			fetchpriority="high"
			decoding="async"
			class="absolute inset-0 h-full w-full object-cover"
		/>
	</picture>

	<!-- darkness overlay -->
	<div class="pointer-events-none absolute inset-0 z-10 bg-black/80"></div>

	<!-- content -->
	<div class="relative z-20">
		<Header></Header>
		<HeroSection></HeroSection>
	</div>
</div>
{@render children?.()}
<Footer></Footer>
