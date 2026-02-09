<script lang="ts">
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { buildBreadcrumbSchema, buildItemListSchema } from '$lib/utils/schema-builders';
	import { page } from '$app/stores';
	import type { PageData } from './$types';
	import MicroCardRoot from '$lib/components/MicroCards/MicroCardRoot.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';

	const { data }: { data: PageData } = $props();

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('А');
	let visibleCount = $state<number>(12);

	// Фильтруем маршруты по первой букве destination и поисковому запросу
	const filteredRoutes = $derived.by(() => {
		return data.popularRoutes.filter((route) => {
			const name = route.destination.name;
			const firstLetter = name.charAt(0).toUpperCase();

			// Фильтр по выбранной букве
			if (selectedChar && firstLetter !== selectedChar) {
				return false;
			}

			// Фильтр по поисковому запросу
			if (searchValue && !name.toLowerCase().includes(searchValue.toLowerCase())) {
				return false;
			}

			return true;
		});
	});

	// Форматирование цены
	function formatPrice(price: number, currency: string): string {
		return new Intl.NumberFormat('ru-RU', {
			style: 'currency',
			currency,
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(price);
	}

	// SEO schemas
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Авиабилеты', path: '/flights' },
				{ name: 'Маршруты' }
			],
			$page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	const itemListSchema = $derived(
		buildItemListSchema(
			data.popularRoutes.map((route) => ({
				name: `${route.destination.name} - ${route.origin.name}`,
				slug: `${route.origin.iataCode.toLowerCase()}-${route.destination.iataCode.toLowerCase()}`
			})),
			'Популярные маршруты',
			'/cities',
			$page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);
</script>

<SeoHead
	meta={{
		title: 'Маршруты полетов — популярные направления',
		description: 'Выберите направление полета через поиск или с помощью сортировки, чтобы увидеть цены на авиабилеты'
	}}
	siteGlobals={data.siteGlobals}
	locale={data.userPrefs?.locale || 'ru'}
	schemas={[
		{ schema: breadcrumbSchema },
		{ schema: itemListSchema }
	]}
/>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError error={error instanceof Error ? error.message : String(error)} />
	{/snippet}
	<MainRoot>
		<Section.Root className="flex flex-col gap-8">
			<Section.TitleGroup
				title="Вот куда можно улететь"
				subtitle="Выберите страну через поиск или с помощью сортировки, чтобы увидеть цены на авиабилеты в популярные города"
				fontSize="large"
			/>
			<SearchSimple
				placeholder="Укажите город"
				bind:value={searchValue}
				onKeyDown={() => ((selectedChar = ''), (visibleCount = 12))}
			></SearchSimple>
			<AlphabetFilter
				bind:selectedValue={selectedChar}
				values={data.popularRoutes.map((route) => route.destination.name)}
				onClick={() => ((searchValue = ''), (visibleCount = 12))}
			></AlphabetFilter>
			{#if filteredRoutes.length === 0}
				<p class="text-gray-500">Нет доступных маршрутов</p>
			{:else}
				<MicroCardsGrid className="desktop:grid-cols-3">
					{#each filteredRoutes.slice(0, visibleCount) as route (route.destination.iataCode)}
						<MicroCardRoot
							className="py-5 px-6.25 flex flex-col items-start justify-center"
							href={`/cities/${route.origin.iataCode.toLowerCase()}-${route.destination.iataCode.toLowerCase()}/flights`}
						>
							<span class="text-left text-lg font-medium text-black tablet:text-22">
								{route.destination.name} - {route.origin.name}
							</span>
							<span class="text-base text-accent-blue tablet:text-lg">
								{formatPrice(route.price, route.currency)}
							</span>
						</MicroCardRoot>
					{/each}
				</MicroCardsGrid>
			{/if}
			{#if filteredRoutes && filteredRoutes.length > visibleCount}
				<GhostButton className="self-center" onClick={() => (visibleCount += 12)}
					>Показать еще</GhostButton
				>
			{/if}
		</Section.Root>

		<Section.Root>
			<FlightsNavigationBlock navigationData={data.flightNavigation} />
		</Section.Root>

		<Section.Root className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/', current: false },
					{ label: 'Авиабилеты', href: '/flights', current: false },
					{ label: 'Популярные маршруты', href: '/flights/routes', current: true }
				]}
			/>
		</Section.Root>
	</MainRoot>
</svelte:boundary>
