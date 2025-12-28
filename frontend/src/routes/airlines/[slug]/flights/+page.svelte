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
	import {
		airlines,
		airlinesData,
		airports,
		cities,
		countries,
		routes,
		seoDataFlights
	} from '$lib/placeholder.data';

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('');

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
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
			></SearchSimple>
			<AlphabetFilter bind:selectedValue={selectedChar}></AlphabetFilter>
			<GhostButton className="self-center">Показать еще</GhostButton>
		</SectionRoot>
		<SectionRoot>
			<MicroCardsGrid>
				{#each airlinesData as airline}
					<AirlineCard href="" name={airline.name} code={airline.code} logo={airline.logo} />
				{/each}
			</MicroCardsGrid>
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
