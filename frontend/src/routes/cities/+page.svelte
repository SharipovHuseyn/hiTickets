<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import AirportCard from '$lib/components/MicroCards/AirportCard.svelte';
	import CitiyCard from '$lib/components/MicroCards/CitiyCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import { filterAndSearch } from '$lib/helpers';
	import {
		airlines,
		airports,
		cities,
		countries,
		routes,
		seoDataAirports
	} from '$lib/placeholder.data';
	import type { City } from '$lib/server/cms/payload-types';
	import type { PageData } from './$types';

	const { data }: { data: PageData } = $props();

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('А');
	let visibleCount = $state<number>(12);

	let filteredCities = $derived.by<City[] | undefined>(() => {
		const cities = data.slugs.docs as City[];
		if (!cities) return;
		return filterAndSearch<City>(cities, selectedChar, searchValue);
	});

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error}/>
	{/snippet}
	<MainRoot>
	<PageTitle title="Все города мира" />
	<SectionRoot className="flex flex-col gap-6.25">
		<SearchSimple
			placeholder={'Укажите город'}
			bind:value={searchValue}
			onKeyDown={() => ((selectedChar = ''), (visibleCount = 12))}
		></SearchSimple>
		<AlphabetFilter
			bind:selectedValue={selectedChar}
			values={data.slugs.docs.map((doc) => doc.name)}
			onClick={() => ((searchValue = ''), (visibleCount = 12))}
		></AlphabetFilter>
		<MicroCardsGrid>
			{#if filteredCities}
				{#each filteredCities.slice(0, visibleCount) as city (city.id)}
					<CitiyCard
						href={`/cities/${city.slug}/flights`}
						city={city.name}
						country={city.country}
					/>
				{/each}
			{/if}
		</MicroCardsGrid>
		{#if filteredCities && filteredCities.length > visibleCount}
			<GhostButton className="self-center" onClick={() => (visibleCount += 12)}
				>Показать еще</GhostButton
			>
		{/if}
	</SectionRoot>
	<SectionRoot>
		<PictureSeoBlock
			title={seoDataAirports.title}
			content={seoDataAirports.content}
			imgUrl={seoDataAirports.imgUrl}
			imgAlt={seoDataAirports.imgAlt}
		></PictureSeoBlock>
	</SectionRoot>
	<SectionRoot>
		<FlightsNavigationBlock menuData={flightNavItems} />
	</SectionRoot>
	<SectionRoot className="mb-6.75">
		<Breadcrumbs
			items={[
				{ label: 'Главная', href: '/flights', current: false },
				{ label: 'Аэропорты', href: '/', current: true }
			]}
		/>
	</SectionRoot>
	</MainRoot>
</svelte:boundary>
