<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import AirportCard from '$lib/components/MicroCards/AirportCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { buildBreadcrumbSchema, buildItemListSchema } from '$lib/utils/schema-builders';
	import { filterAndSearch } from '$lib/helpers';
	import { seoDataAirports } from '$lib/placeholder.data';
	import { page } from '$app/state';
	import type { Airport } from '$lib/server/cms/payload-types';
	import type { PageData } from './$types';

	const { data }: { data: PageData } = $props();

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('А');
	let visibleCount = $state<number>(12);

	// SEO schemas
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Авиабилеты', path: '/flights' },
				{ name: 'Аэропорты' }
			],
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	const itemListSchema = $derived(
		buildItemListSchema(
			data.slugs.docs.map((airport) => ({
				name: airport.name,
				slug: airport.slug
			})),
			'Аэропорты мира',
			'/airports',
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	let filteredAirports = $derived.by<Airport[] | undefined>(() => {
		const airports = data.slugs.docs as Airport[];
		if (!airports) return;
		return filterAndSearch<Airport>(airports, selectedChar, searchValue);
	});
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || 'Все аэропорты мира',
		description:
			data.pageData?.meta?.description ||
			'Выберите аэропорт через поиск или с помощью сортировки, чтобы посмотреть онлайн табло и цены на авиабилеты',
		robots: data.pageData?.meta?.robots ?? undefined
	}}
	siteGlobals={data.siteGlobals}
	locale={data.userPrefs?.locale || 'ru'}
	schemas={[{ schema: breadcrumbSchema }, { schema: itemListSchema }]}
/>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<MainRoot>
		<Section.TitleGroup title="Все аэропорты мира" fontSize="large" />
		<Section.Root className="flex flex-col gap-6.25">
			<SearchSimple
				placeholder={'Укажите название или IATA-код аэропорта'}
				bind:value={searchValue}
				onKeyDown={() => ((selectedChar = ''), (visibleCount = 12))}
			></SearchSimple>
			<AlphabetFilter
				bind:selectedValue={selectedChar}
				values={data.slugs.docs.map((doc) => doc.name)}
				onClick={() => ((searchValue = ''), (visibleCount = 12))}
			></AlphabetFilter>
			<MicroCardsGrid>
				{#if filteredAirports}
					{#each filteredAirports.slice(0, visibleCount) as airport (airport.id)}
						<AirportCard
							href={`/airports/${airport.slug}/flights`}
							airportCity={typeof airport.city === 'string'
								? airport.city
								: airport.city?.name || ''}
							airportName={airport.name}
						/>
					{/each}
				{/if}
			</MicroCardsGrid>
			{#if filteredAirports && filteredAirports.length > visibleCount}
				<GhostButton className="self-center" onClick={() => (visibleCount += 12)}
					>Показать еще</GhostButton
				>
			{/if}
		</Section.Root>
		<Section.Root>
			<PictureSeoBlock
				title={seoDataAirports.title}
				content={seoDataAirports.content}
				imgUrl={seoDataAirports.imgUrl}
				imgAlt={seoDataAirports.imgAlt}
			></PictureSeoBlock>
		</Section.Root>
		<Section.Root>
			<FlightsNavigationBlock navigationData={data.flightNavigation} />
		</Section.Root>
		<Section.Root className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Аэропорты', href: '/', current: true }
				]}
			/>
		</Section.Root>
	</MainRoot>
</svelte:boundary>
