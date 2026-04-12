<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainPageSeoBlock from '$lib/components/MainPageSeoBlock.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import AirlineCard from '$lib/components/MicroCards/AirlineCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { filterAndSearch } from '$lib/helpers';
	import { mediaUrlBuilder } from '$lib/utils';
	import { buildBreadcrumbSchema, buildItemListSchema } from '$lib/utils/schema-builders';
	import { page } from '$app/state';
	import type { Airline, Media } from '$lib/server/cms/payload-types';
	import type { ActionData, PageData } from './$types';

	const { data, form }: { data: PageData; form: ActionData } = $props();

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('А');
	let visibleCount = $state<number>(12);

	function isMedia(value: unknown): value is Media {
		return typeof value === 'object' && value !== null && 'prefix' in value && 'filename' in value;
	}

	// SEO schemas
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Авиабилеты', path: '/flights' },
				{ name: 'Авиакомпании' }
			],
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	const itemListSchema = $derived(
		buildItemListSchema(
			data.slugs.docs.map((airline) => ({
				name: airline.name,
				slug: airline.slug
			})),
			'Авиакомпании мира',
			'/airlines',
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	let filteredAirlines = $derived.by<Airline[] | undefined>(() => {
		const airlines = data.slugs.docs as Airline[];
		if (!airlines) return;
		return filterAndSearch<Airline>(airlines, selectedChar, searchValue);
	});

	const seoImageSource = data.pageData?.seoBlock?.Image?.src;
	const seoImage = isMedia(seoImageSource) ? seoImageSource : null;

	const seoBlock = {
		title: data.pageData?.seoBlock?.title ?? 'Ошибка при загрузке данных',
		subTitle: 'От надёжных партнёров и авиакомпаний',
		content:
			typeof data.pageData?.seoBlock?.text === 'string'
				? data.pageData.seoBlock.text
				: 'Ошибка при загрузке данных',
		imgUrl:
			seoImage?.prefix && seoImage.filename
				? mediaUrlBuilder(seoImage.prefix, seoImage.filename)
				: 'https://www.sourcesplash.com/i/random?q=airline',
		imgAlt: data.pageData?.seoBlock?.Image?.alt ?? 'Авиакомпании мира'
	};
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || 'Все авиакомпании мира',
		description:
			data.pageData?.meta?.description ||
			'Выберите авиакомпанию через поиск или с помощью сортировки, чтобы увидеть цены на авиабилеты в популярные города',
		robots: data.pageData?.meta?.robots ?? undefined
	}}
	siteGlobals={data.siteGlobals}
	locale={data.userPrefs?.locale || 'ru'}
	schemas={[{ schema: breadcrumbSchema }, { schema: itemListSchema }]}
/>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError error="Ошибка загрузки данных" />
	{/snippet}
	<MainRoot>
		<div class="flex flex-col gap-3.5">
			<Section.TitleGroup title="Все авиакомпании мира" fontSize="large" />
			<p class="p3 text-center">
				Выберите страну через поиск или с помощью сортировки, чтобы увидеть цены на авиабилеты в
				популярные города
			</p>
		</div>
		<Section.Root className="flex flex-col gap-6.25">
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
						/>
					{/each}
				{/if}
			</MicroCardsGrid>
			{#if filteredAirlines && filteredAirlines.length > visibleCount}
				<GhostButton className="self-center" onClick={() => (visibleCount += 12)}
					>Показать еще</GhostButton
				>
			{/if}
		</Section.Root>
		<Section.Root>
			<MainPageSeoBlock
				title={seoBlock.title}
				subTitle={seoBlock.subTitle}
				content={seoBlock.content}
			></MainPageSeoBlock>
		</Section.Root>
		<Section.Root>
			<FlightsNavigationBlock navigationData={data.flightNavigation}></FlightsNavigationBlock>
		</Section.Root>
		<Section.Root className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Авиакомпании', href: '/', current: true }
				]}
			/>
		</Section.Root>
	</MainRoot>
</svelte:boundary>
