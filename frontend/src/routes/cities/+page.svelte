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
	import {
		airlines,
		airports,
		cities,
		countries,
		routes,
		seoDataAirports,
		airportData,
		popularCities
	} from '$lib/placeholder.data';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	let selectedChar = $state<string>('');
	let searchValue = $state<string>('');

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error}/>
	{/snippet}
	<MainRoot>
	<PageTitle title="Все города мира" />
	<SectionRoot className="flex flex-col gap-6.25">
		<SearchSimple placeholder={'Укажите город'} bind:value={searchValue}
		></SearchSimple>
		<AlphabetFilter bind:selectedValue={selectedChar}></AlphabetFilter>
		<MicroCardsGrid>
			{#each popularCities.slice(0, 12) as item}
				<CitiyCard city={item.city} country={item.country} />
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
