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
	import { filterAndSearch } from '$lib/helpers';
	import {
		airlines,
		airports,
		cities,
		countries,
		routes,
		seoDataAirports
	} from '$lib/placeholder.data';
	import type { Country } from '$lib/server/cms/payload-types';
	import type { PageData } from './$types';
	import { setSearchFormContext, getUserGeoContext } from '$lib/contexts/search-form.svelte';

	const { data }: { data: PageData } = $props();

	// Получаем геолокацию из root layout context
	const userGeo = getUserGeoContext();

	// Устанавливаем контекст для SearchForm
	// from: геолокация пользователя
	// to: пустое (страница списка стран)
	setSearchFormContext({
		from: userGeo ? { name: userGeo.city, iataCode: userGeo.iataCode } : null,
		to: null
	});

	let selectedChar = $state<string>('А');
	let searchValue = $state<string>('');
	let visibleCount = $state<number>(12);

	let filteredCountries = $derived.by<Country[] | undefined>(() => {
		const countries = data.slugs.docs as Country[];
		if (!countries) return;
		return filterAndSearch<Country>(countries, selectedChar, searchValue);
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
			onKeyDown={() => ((selectedChar = ''), (visibleCount = 12))}
		></SearchSimple>
		<AlphabetFilter
			bind:selectedValue={selectedChar}
			values={data.slugs.docs.map((doc) => doc.name)}
			onClick={() => ((searchValue = ''), (visibleCount = 12))}
		></AlphabetFilter>
		<MicroCardsGrid>
			{#if filteredCountries}
				{#each filteredCountries.slice(0, visibleCount) as country (country.id)}
					<CountryCard
						href={`/countries/${country.slug}/flights`}
						countryName={country.name}
					/>
				{/each}
			{/if}
		</MicroCardsGrid>
		{#if filteredCountries && filteredCountries.length > visibleCount}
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
				{ label: 'Страны', href: '/', current: true }
			]}
		/>
	</SectionRoot>
	</MainRoot>
</svelte:boundary>
