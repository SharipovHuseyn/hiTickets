<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import CountryCard from '$lib/components/MicroCards/CountryCard.svelte';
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
		countryAlphabetical
	} from '$lib/placeholder.data';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	let selectedChar = $state<string>('А');
	let searchValue = $state<string>('');
	let visibleCount = $state<number>(12);

	// Фильтрация стран по букве и поисковому запросу
	let filteredCountries = $derived.by(() => {
		let countries = countryAlphabetical;

		// Фильтр по первой букве
		if (selectedChar) {
			countries = countries.filter(
				(country) => country[0].toUpperCase() === selectedChar.toUpperCase()
			);
		}

		// Поиск по совпадению без учета регистра
		if (searchValue) {
			countries = countries.filter((country) =>
				country.toLowerCase().includes(searchValue.toLowerCase())
			);
		}

		return { values: countries, count: countries.length };
	});

	// Сброс пагинации при изменении фильтров
	$effect(() => {
		selectedChar;
		searchValue;
		visibleCount = 12;
	});

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error}/>
	{/snippet}
	<MainRoot>
	<PageTitle title="Все страны мира" />
	<SectionRoot className="flex flex-col gap-6.25">
		<SearchSimple
			placeholder={'Укажите страну'}
			bind:value={searchValue}
			onKeyDown={() => (selectedChar = '')}
		></SearchSimple>
		<AlphabetFilter bind:selectedValue={selectedChar} onClick={() => (visibleCount = 12)}
		></AlphabetFilter>
		<MicroCardsGrid>
			{#each filteredCountries.values.slice(0, visibleCount) as country}
				<CountryCard countryName={country} />
			{/each}
		</MicroCardsGrid>
		<GhostButton className="self-center" onClick={() => ((visibleCount += 12), (selectedChar = ''))}
			>Показать еще</GhostButton
		>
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
				{ label: 'Страны', href: '/', current: true }
			]}
		/>
	</SectionRoot>
	</MainRoot>
</svelte:boundary>
