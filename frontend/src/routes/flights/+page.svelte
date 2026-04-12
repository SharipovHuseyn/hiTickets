<script lang="ts">
	import IconBigSuitesDesktop from '$lib/components/icons/BigSuites/desktop.svelte';
	import IconBigSuitesMobile from '$lib/components/icons/BigSuites/mobile.svelte';
	import IconBigSuitesTablet from '$lib/components/icons/BigSuites/tablet.svelte';
	import IconArrowBottom from '$lib/components/icons/IconArrowBottom.svelte';
	import IconTelegram from '$lib/components/icons/IconTelegram.svelte';
	import { SeoHead } from '$lib/components/seo';
	import { buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import { page } from '$app/state';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';

	import Airlines from '$lib/components/Airlines.svelte';
	import CountriesButton from '$lib/components/AllCountriesButton.svelte';
	import BenefitsCard from '$lib/components/BenefitsCard.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import CountryCard from '$lib/components/CountryCard.svelte';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import ChipRow from '$lib/components/ChipRow.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import InfoBlockSEO from '$lib/components/MainPageSeoBlock.svelte';
	import * as Section from '$lib/components/Section';
	import * as Sections from '$lib/components/PremadeSections';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import {
		blogCategories,
		cardsData,
		popularDirections,
		qa,
		seoDataFlights
	} from '$lib/placeholder.data';
	import type { PageData } from './$types';
	import { onMount } from 'svelte';
	import { heroSectionState } from '$lib/states/hero-section.svelte';
	import { mediaUrlBuilder } from '$lib/utils';
	import type { Media } from '$lib/server/cms/payload-types';

	const { data }: { data: PageData } = $props();

	function isMedia(value: unknown): value is Media {
		return typeof value === 'object' && value !== null && 'prefix' in value && 'filename' in value;
	}

	let popularRoutesFilter = $state<string | null>(null);
	let blogArticlesFilter = $state<string | null>(null);

	// SEO schemas
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[{ name: 'Главная', path: '/' }, { name: 'Авиабилеты' }],
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);
	onMount(() => {
		heroSectionState.title = data.pageData?.hero.title || 'Ошибка при загрузке данных';
		heroSectionState.description = data.pageData?.hero.subtitle || 'Ошибка при загрузке данных';

		const heroImageSource = data.pageData?.hero.backgroundImage?.src;
		const heroImage = isMedia(heroImageSource) ? heroImageSource : null;

		heroSectionState.image.url =
			heroImage?.prefix && heroImage.filename
				? mediaUrlBuilder(heroImage.prefix, heroImage.filename)
				: '';
		heroSectionState.image.alt = data.pageData?.hero.backgroundImage?.alt || '';
	});
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || 'Авиабилеты в любую точку мира',
		description:
			data.pageData?.meta?.description ||
			'Умный сервис для покупки авиабилетов — быстро и без переплат. Авиабилеты в любую точку мира',
		robots: data.pageData?.meta?.robots ?? undefined
	}}
	siteGlobals={data.siteGlobals}
	locale={data.userPrefs?.locale || 'ru'}
	schemas={[{ schema: breadcrumbSchema }]}
/>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<!-- gap-[80px] -->
	<main
		class="mx-auto flex flex-col space-y-20 px-4 pt-12 tablet:space-y-13.75 tablet:px-5 desktop:px-0 desktop:pt-20"
	>
		<!-- Преимущества -->
		<Section.Root aria-labelledby="title-benefits">
			<div class="mb-[25px] flex flex-col gap-[13px] text-center">
				<h2 id="title-benefits">Авиабилеты в любую точку мира — быстро и без переплат</h2>
				<p>Умный сервис для покупки авиабилетов</p>
			</div>
			<div class="flex flex-col gap-2 desktop:flex-row">
				{#each cardsData as card}
					<BenefitsCard
						title={card.title}
						description={card.description}
						SvgIcon={card.icon}
						link={card.link.url
							? { href: card.link.url as any, title: card.link.title }
							: { href: null, title: card.link.title }}
					/>
				{/each}
			</div>
		</Section.Root>

		<!-- Популярные направления -->
		<Section.Root className="flex flex-col" aria-labelledby="title-popular-routes">
			<h2 class="mb-[15px]" id="title-popular-routes">Популярные направления</h2>
			<ChipRow class="mb-5">
				{#each popularDirections as popular}
					<FilterCategoryButton
						onclick={() => (popularRoutesFilter = popular)}
						selected={popularRoutesFilter === popular}>{popular}</FilterCategoryButton
					>
				{/each}
			</ChipRow>
			<div class="transition-default bg-section-bg p-4">Слайдер с направлениями</div>
		</Section.Root>

		<!-- Страны -->
		<Section.Root aria-labelledby="title-where-togo">
			<div class="mb-5 flex flex-col gap-[13px]">
				<h2 class="text-center" id="title-where-togo">В какую страну хотели бы полететь?</h2>
				<p class="p3 text-center">Выберите страну и узнайте стоимость авиабилетов</p>
			</div>
			<div
				class=" mb-2.5 grid grid-cols-1 gap-2.5 tablet:grid-cols-2 tablet:gap-4 desktop:grid-cols-4"
			>
				{#each data.flightNavigation?.countries as item}
					{#if item.iataCode && item.name}
						<CountryCard
							href={`/countries/${item.iataCode.toLowerCase()}/flights`}
							name={item.name}
							imgSrc={`https://www.sourcesplash.com/i/random?q=${item.name}`}
							price={'minPrice' in item && typeof item.minPrice === 'number'
								? item.minPrice.toLocaleString('ru-RU')
								: '0'}
						/>
					{/if}
				{/each}
				<CountriesButton class="grow" href="/countries" />
			</div>
		</Section.Root>

		<!-- Авиакомпании -->
		<Section.Root
			aria-labelledby="title-airlines"
			className="bg-white rounded-default p-5 tablet:p-7.5 desktop:py-11.25 desktop:px-10.5"
		>
			<Airlines
				airlines={data.flightNavigation?.airlines}
				onShowAll={() => {
					// Handle "Show All" click if needed
				}}
			/>
		</Section.Root>

		<!-- ЧаВо -->
		<Sections.Faq sectionId="faq" {qa} />

		<!-- Блог "Журнал Путешествий" -->
		<Section.Root aria-labelledby="title-blog">
			<h2 class="mb-[15px]" id="title-blog">Журнал путешествий</h2>
			<ChipRow class="mb-5">
				{#each blogCategories as popular}
					<FilterCategoryButton
						onclick={() => (blogArticlesFilter = popular)}
						selected={blogArticlesFilter === popular}>{popular}</FilterCategoryButton
					>
				{/each}
			</ChipRow>
			<div class="bg-section-bg p-4">Слайдер с новостями блога</div>
		</Section.Root>

		<!-- SEO ARTICLE -->
		<Section.Root aria-labelledby="title-block-seo">
			<InfoBlockSEO
				title={seoDataFlights.title}
				content={seoDataFlights.content}
				subTitle={seoDataFlights.subTitle}
			/>
		</Section.Root>
		<Section.Root aria-labelledby="title-flights-nav-block">
			<FlightsNavigationBlock navigationData={data.flightNavigation} />
		</Section.Root>
		<Section.Root className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/', current: false },
					{ label: 'Авиабилеты', href: '/', current: true }
				]}
			/>
		</Section.Root>
	</main>
</svelte:boundary>
