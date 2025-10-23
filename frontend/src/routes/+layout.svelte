<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer/Footer.svelte';
	import { ModeWatcher } from 'mode-watcher';
	import HeroSection from '$lib/components/HeroSection.svelte';
	import { onMount } from 'svelte';
	import { initialCurrency, localStorageKeys } from '$lib/utils';
	import { activeCurrency } from '$lib/share.svelte';
	import type { Currency } from '$lib/types';

	let { children } = $props();

	// on first load check if there any local vars set up
	// if now ls values set new ones
	onMount(() => {
		const lsActiveCurrency = localStorage.getItem(localStorageKeys.currency);
		activeCurrency.value = lsActiveCurrency ? (JSON.parse(lsActiveCurrency) as Currency) : null;
		if (!activeCurrency)
			localStorage.setItem(localStorageKeys.currency, JSON.stringify(initialCurrency));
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
