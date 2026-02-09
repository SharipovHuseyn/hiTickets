<script lang="ts">
	import IconBigSuitesDesktop from '$lib/components/icons/BigSuites/desktop.svelte';
	import IconBigSuitesMobile from '$lib/components/icons/BigSuites/mobile.svelte';
	import IconBigSuitesTablet from '$lib/components/icons/BigSuites/tablet.svelte';
	import IconArrowBottom from '$lib/components/icons/IconArrowBottom.svelte';
	import IconTelegram from '$lib/components/icons/IconTelegram.svelte';
	import { SeoHead } from '$lib/components/seo';
	import { buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import { page } from '$app/stores';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';

	import Airlines from '$lib/components/Airlines.svelte';
	import CountriesButton from '$lib/components/AllCountriesButton.svelte';
	import BenefitsCard from '$lib/components/BenefitsCard.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import CountryCard from '$lib/components/CountryCard.svelte';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import InfoBlockSEO from '$lib/components/MainPageSeoBlock.svelte';
	import * as Section from '$lib/components/Section';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import {
		blogCategories,
		cardsData,
		popularDirections,
		qa,
		seoDataFlights
	} from '$lib/placeholder.data';
	import type { PageData } from './$types';

	const { data }: { data: PageData } = $props();

	let visibleQuestion = $state<string | number | null>(null);
	let popularRoutesFilter = $state<string | null>(null);
	let blogArticlesFilter = $state<string | null>(null);

	let pageData = $derived(data.pageData);

	// SEO schemas
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Авиабилеты' }
			],
			$page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || 'Авиабилеты в любую точку мира',
		description:
			data.pageData?.meta?.description ||
			'Умный сервис для покупки авиабилетов — быстро и без переплат. Авиабилеты в любую точку мира',
		robots: data.pageData?.meta?.robots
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
						link={{ url: card.link.url, title: card.link.title }}
					/>
				{/each}
			</div>
		</Section.Root>

		<!-- Популярные направления -->
		<Section.Root className="flex flex-col" aria-labelledby="title-popular-routes">
			<h2 class="mb-[15px]" id="title-popular-routes">Популярные направления</h2>
			<div class="mb-5 flex w-full gap-[11px] overflow-x-auto">
				{#each popularDirections as popular}
					<FilterCategoryButton
						onclick={() => (popularRoutesFilter = popular)}
						selected={popularRoutesFilter === popular}>{popular}</FilterCategoryButton
					>
				{/each}
			</div>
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
				{#each data.countryCards as card}
					<CountryCard
						href={`/countries/${card.isoCode}/flights`}
						name={card.name}
						imgSrc={card.image ?? `https://www.sourcesplash.com/i/random?q=${card.name}`}
						price={card.price ? card.price.toLocaleString('ru-RU') : '0'}
					/>
				{/each}
				{#each data.flightNavigation?.countries as item}
					<CountryCard
						href={`/countries/${item.iataCode}/flights`}
						name={item.name}
						imgSrc={item.name ? `https://www.sourcesplash.com/i/random?q=${item.name}` : undefined}
						price={item.minPrice ? item.minPrice.toLocaleString('ru-RU') : '0'}
					/>
				{/each}
				<CountriesButton class="grow" href="/countries" />
			</div>
		</Section.Root>

		<!-- Авиакомпании -->
		<Section.Root aria-labelledby="title-airlines">
			<Airlines
				onShowAll={() => {
					console.log('Show all airlines clicked');
					// Можно добавить навигацию к полному списку авиакомпаний
				}}
			/>
		</Section.Root>

		<!-- ЧаВо -->
		<Section.Root
			className="bg-accent-blue rounded-default overflow-hidden"
			aria-labelledby="title-faq"
		>
			<div
				class=" transition-default rounded-b-default bg-section-bg px-5 pt-5 tablet:px-7.5 tablet:pt-7.5 desktop:px-8.75 desktop:pt-8.75"
			>
				<h2 class="mb-[13px]" id="title-faq">Часто задаваемые вопросы</h2>
				<ul class="[&_li]:not-last:border-b [&_li]:not-last:border-b-gray-bg">
					{#each qa as item}
						<li>
							{@render qaItem(item.id, item.title, item.content)}
						</li>
					{/each}
				</ul>
			</div>
			<div
				class="relative flex flex-col rounded-b-default bg-accent-blue p-5 pb-6 text-white tablet:pb-7.5 desktop:justify-between desktop:px-11.25 desktop:py-10.5 desktop:pb-10.5"
			>
				<div class="w-full tablet:w-1/2 desktop:w-1/3">
					<h2 class="mb-[7px] tablet:mb-4 tablet:text-28 desktop:text-37">
						Остались вопросы?
					</h2>
					<p class="mb-5 tablet:mb-6.25">
						Просто напишите нам в Telegram-чате. Постараемся помочь как можно быстрее!
					</p>
				</div>
				<a
					href="/"
					class="flex h-11.25 w-full items-center justify-center gap-3 self-end rounded-lg bg-white px-8 py-2.5 text-black tablet:h-12.5 tablet:w-fit"
					><IconTelegram /> Перейти в Телеграм</a
				>
				<!-- background image -->
				<span class="absolute right-0 bottom-0 z-0 tablet:hidden desktop:right-1/2">
					<IconBigSuitesMobile />
				</span>
				<span
					class="absolute right-0 bottom-0 z-0 hidden tablet:block desktop:right-1/2 desktop:hidden"
				>
					<IconBigSuitesTablet />
				</span>
				<span
					class="absolute inset-0 top-1/4 bottom-0 left-1/2 z-0 hidden -translate-x-1/2 -translate-y-1/2 tablet:hidden desktop:block"
				>
					<IconBigSuitesDesktop />
				</span>
			</div>
		</Section.Root>

		<!-- Блог "Журнал Путешествий" -->
		<Section.Root aria-labelledby="title-blog">
			<h2 class="mb-[15px]" id="title-blog">Журнал путешествий</h2>
			<div class="mb-5 flex w-full gap-[11px] overflow-x-auto">
				{#each blogCategories as popular}
					<FilterCategoryButton
						onclick={() => (blogArticlesFilter = popular)}
						selected={blogArticlesFilter === popular}>{popular}</FilterCategoryButton
					>
				{/each}
			</div>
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

{#snippet qaItem(id: string | number, title: string, content: string)}
	<div class="flex flex-col gap-2.5 py-5">
		<button
			type="button"
			class={`${visibleQuestion === id ? 'text-accent-blue' : ''} flex items-center justify-between text-start text-base font-semibold transition-colors desktop:text-lg`}
			onclick={() => {
				if (visibleQuestion === id) {
					visibleQuestion = null;
				} else {
					visibleQuestion = id;
				}
			}}
			><span class="w-4/5">{title}</span>
			<span class="flex h-10 w-10 items-center justify-center"
				><IconArrowBottom
					class={`${visibleQuestion === id ? 'rotate-180' : ''} transition-all`}
				/></span
			>
		</button>
		{#if visibleQuestion === id}
			<p transition:slide={{ delay: 0, axis: 'y', duration: 300, easing: quintOut }}>
				{content}
			</p>
		{/if}
	</div>
{/snippet}
