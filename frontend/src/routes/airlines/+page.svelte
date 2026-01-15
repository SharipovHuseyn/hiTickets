<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainPageSeoBlock from '$lib/components/MainPageSeoBlock.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import AirlineCard from '$lib/components/MicroCards/AirlineCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import { filterAndSearch } from '$lib/helpers';
	import {
		airlines,
		airports,
		cities,
		countries,
		routes,
		seoDataFlights
	} from '$lib/placeholder.data';
	import type { Airline } from '$lib/server/cms/payload-types';
	import type { ActionData, PageData } from './$types';
	import { setSearchFormContext, getUserGeoContext } from '$lib/contexts/search-form.svelte';

	const { data, form }: { data: PageData; form: ActionData } = $props();

	// Получаем геолокацию из root layout context
	const userGeo = getUserGeoContext();

	// Устанавливаем контекст для SearchForm
	// from: геолокация пользователя
	// to: пустое (страница списка авиакомпаний)
	setSearchFormContext({
		from: userGeo ? { name: userGeo.city, iataCode: userGeo.iataCode } : null,
		to: null
	});

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('А');
	let visibleCount = $state<number>(12);

	let filteredAirlines = $derived.by<Airline[] | undefined>(() => {
		const airlines = data.slugs.docs as Airline[];
		if (!airlines) return;
		return filterAndSearch<Airline>(airlines, selectedChar, searchValue);
	});

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError error="Ошибка загрузки данных"/>
	{/snippet}
	<MainRoot>
		<div class="flex flex-col gap-3.5">
			<PageTitle title="Все авиакомпании мира" />
			<p class="p3 text-center">
				Выберите страну через поиск или с помощью сортировки, чтобы увидеть цены на авиабилеты в
				популярные города
			</p>
		</div>
		<SectionRoot className="flex flex-col gap-6.25">
			<SearchSimple
				placeholder={'Укажите название или IATA-код авиакомпании'}
				bind:value={searchValue}
				onKeyDown={() => ((selectedChar = ''), (visibleCount = 12))}
			></SearchSimple>
			<AlphabetFilter
				bind:selectedValue={selectedChar}
				values={data.slugs.docs.map((doc) => doc.name)}
				onClick={() => ((searchValue = ''), (visibleCount = 12))}
			></AlphabetFilter>
			<MicroCardsGrid>
				{#if filteredAirlines}
					{#each filteredAirlines.slice(0, visibleCount) as airline (airline.id)}
						<AirlineCard
							href={`/airlines/${airline.slug}/flights`}
							name={airline.name}
							code={airline.iataCode}
							logo={airline?.logo}
						/>
					{/each}
				{/if}
			</MicroCardsGrid>
			{#if filteredAirlines && filteredAirlines.length > visibleCount}
				<GhostButton className="self-center" onClick={() => (visibleCount += 12)}
					>Показать еще</GhostButton
				>
			{/if}
		</SectionRoot>
		<SectionRoot>
			<MainPageSeoBlock
				title={seoDataFlights.title}
				subTitle={seoDataFlights.subTitle}
				content={seoDataFlights.content}
			></MainPageSeoBlock>
		</SectionRoot>
		<SectionRoot>
			<FlightsNavigationBlock menuData={flightNavItems}></FlightsNavigationBlock>
		</SectionRoot>
		<SectionRoot className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Авиакомпании', href: '/', current: true }
				]}
			/>
		</SectionRoot>
	</MainRoot>
</svelte:boundary>
