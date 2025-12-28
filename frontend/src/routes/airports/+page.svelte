<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import AirportCard from '$lib/components/MicroCards/AirportCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import { filterAndSearch } from '$lib/helpers';
	import {
		airlines,
		airports,
		cities,
		countries,
		routes,
		seoDataAirports,
		airportData
	} from '$lib/placeholder.data';
	import type { PageProps } from './$types';
	import type { Airline } from '$lib/server/cms/payload-types';

	const { data }: PageProps = $props();

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('А');
	let visibleCount = $state<number>(12);

	const flightNavItems = [countries, cities, airlines, airports, routes];

	let filteredAirports = $derived.by<Airline[] | undefined>(() => {
		const airlines = data.slugs.docs as Airline[];

		if (!airlines) return;

		return filterAndSearch<Airline>(airlines, selectedChar, searchValue);
	});
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<MainRoot>
		<PageTitle title="Все аэропорты мира" />
		<SectionRoot className="flex flex-col gap-6.25">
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
				{#each airportData as airport}
					<AirportCard airportCity={airport.city} airportName={airport.name} />
				{/each}
			</MicroCardsGrid>
			<GhostButton className="self-center">Показать еще</GhostButton>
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
