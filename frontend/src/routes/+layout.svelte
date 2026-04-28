<script lang="ts">
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import Footer from '$lib/components/Footer/Footer.svelte';
	import Header from '$lib/components/Header.svelte';
	import HeroSection from '$lib/components/HeroSection.svelte';
	import HotelsHeroSection from '$lib/components/HotelsHeroSection/HotelsHeroSection.svelte';
	import { JsonLd } from '$lib/components/seo';
	import { heroSectionState } from '$lib/states/hero-section.svelte';
	import { searchFormState } from '$lib/states/search-form.svelte';
	import { buildOrganizationSchema } from '$lib/utils/schema-builders';
	import { ModeWatcher } from 'mode-watcher';
	import { onMount } from 'svelte';
	import '../app.css';
	import type { LayoutData } from './$types';
	import { initializeLayout } from './layout.svelte';
	import { browser, dev } from '$app/environment';
	import { Agentation } from 'sv-agentation';
	// import { PUBLIC_WORKSPACE_ROOT_PATH } from '$env/static/public';

	let { children, data }: { children: any; data: LayoutData } = $props();

	// const PUBLIC_WORKSPACE_ROOT = PUBLIC_WORKSPACE_ROOT_PATH || '';
	const isHotelsPage = $derived(page.url.pathname === '/hotels');
	const isHotelsSubPage = $derived(page.url.pathname.startsWith('/hotels/'));
	const heroImageUrl = $derived(isHotelsPage ? '/hotels-hero-bg.png' : heroSectionState.image.url);
	const heroImageAlt = $derived(
		isHotelsPage ? 'Отели — найдётся жильё для каждого' : heroSectionState.image.alt
	);

	// Organization Schema для footer
	const organizationSchema = $derived(
		buildOrganizationSchema(data.siteGlobals, data.userPrefs?.locale || 'ru')
	);

	onMount(() => initializeLayout(data));
	if (data.flightNavigation?.routes) {
		heroSectionState.popularRoutes = data.flightNavigation.routes;
	} else {
		console.error(
			'[+layout] No flight navigation data available to set popular routes',
			data.flightNavigation?.routes
		);
	}
	if (data.siteGlobals?.searchSettings) {
		searchFormState.checkOnAviasales =
			data.siteGlobals.searchSettings.checkAviasalesAvailability ?? false;
	} else {
		console.error(
			'No search settings data available to set hero section search settings',
			data.siteGlobals?.searchSettings
		);
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<!-- {#if browser && dev}
	<Agentation {PUBLIC_WORKSPACE_ROOT} />
{/if} -->

<ModeWatcher />

{#if isHotelsSubPage}
	<div class="bg-accent-blue [&_header]:border-b-0">
		<Header></Header>
	</div>
{:else}
	<div class="relative desktop:h-[660px]">
		<!-- bg picture -->
		<div class="overflow-hidden rounded-b-default">
			<picture class="absolute inset-0 z-0 h-full w-full">
				<img
					srcset=""
					src={heroImageUrl}
					alt={heroImageAlt}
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
			{#if isHotelsPage}
				<HotelsHeroSection />
			{:else}
				<HeroSection title={heroSectionState.title} subtitle={heroSectionState.description}
				></HeroSection>
			{/if}
		</div>
	</div>
{/if}
{@render children?.()}
<Footer data={data.siteGlobals?.footer}></Footer>

<!-- Organization schema in body (Google recommendation) -->
<JsonLd schema={organizationSchema} placement="body" />
